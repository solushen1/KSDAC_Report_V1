

import { Template, FieldType, Photo, Section, Slide, Field, ChartData, SlideStyle } from '../types';
import { FRAME_STYLES } from '../constants';
import { applyFrameAndGetBase64, getImageDimensions } from './imageService';

declare var PptxGenJS: any;

const getFieldValueAsText = (field: Field, section: Section): string => {
    const financialHeaders = ['Item', 'Approved Budget (GHS)', 'Actual Expenditure (GHS)', 'Balance (GHS)', 'Notes'];
    const pmFinancialHeaders = ['Item', 'Collected', 'Used', 'Balance', 'Notes'];
    const apmFinancialHeaders = ['Item', 'Collected', 'Used', 'Balance', 'Notes'];

    const isFinancial = section.isTable && JSON.stringify(section.columns) === JSON.stringify(financialHeaders);
    const isPmFinancial = section.isTable && JSON.stringify(section.columns) === JSON.stringify(pmFinancialHeaders);
    const isApmFinancial = section.isTable && JSON.stringify(section.columns) === JSON.stringify(apmFinancialHeaders);

    if ((isFinancial || isPmFinancial || isApmFinancial) && section.columns) {
        const notesParts = field.notes?.split(',') || [];
        let valueDisplay = `${section.columns[1]}: ${field.value}`;
        notesParts.forEach((part, index) => {
            if (section.columns && section.columns[index + 2]) {
                valueDisplay += `, ${section.columns[index + 2]}: ${part.trim()}`;
            }
        });
        return valueDisplay;
    }
    
    return field.notes ? `${field.value} (${field.notes})` : String(field.value);
};

const addImagesToSlide = async (targetSlide: any, imagesForSlide: string[], frame: any, frameThickness: number) => {
    if (imagesForSlide.length === 0) return;

    const framedImages = await Promise.all(
        imagesForSlide.map(imgUrl => applyFrameAndGetBase64(imgUrl, frame, frameThickness))
    );

    const imgArea = { x: 5.2, y: 0.5, w: 4.3, h: 4.5 };
    const margin = 0.1;

    const addImageWithAspectRatio = async (
        data: string,
        box: { x: number; y: number; w: number; h: number }
    ) => {
        try {
            const { width: origW, height: origH } = await getImageDimensions(data);
            const aspectRatio = origW / origH;

            let newW = box.w;
            let newH = newW / aspectRatio;

            if (newH > box.h) {
                newH = box.h;
                newW = newH * aspectRatio;
            }

            const newX = box.x + (box.w - newW) / 2;
            const newY = box.y + (box.h - newH) / 2;

            targetSlide.addImage({
                data,
                x: newX,
                y: newY,
                w: newW,
                h: newH,
            });
        } catch (error) {
            console.error("Error adding image with aspect ratio. Falling back.", error);
            targetSlide.addImage({
                data,
                ...box,
                sizing: { type: 'contain', w: box.w, h: box.h }
            });
        }
    };

    if (framedImages.length === 1) {
        await addImageWithAspectRatio(framedImages[0], imgArea);
    } else if (framedImages.length === 2) {
        const imgH = (imgArea.h - margin) / 2;
        await addImageWithAspectRatio(framedImages[0], { x: imgArea.x, y: imgArea.y, w: imgArea.w, h: imgH });
        await addImageWithAspectRatio(framedImages[1], { x: imgArea.x, y: imgArea.y + imgH + margin, w: imgArea.w, h: imgH });
    } else if (framedImages.length === 3) {
        const imgH = (imgArea.h - (2 * margin)) / 3;
        await addImageWithAspectRatio(framedImages[0], { x: imgArea.x, y: imgArea.y, w: imgArea.w, h: imgH });
        await addImageWithAspectRatio(framedImages[1], { x: imgArea.x, y: imgArea.y + imgH + margin, w: imgArea.w, h: imgH });
        await addImageWithAspectRatio(framedImages[2], { x: imgArea.x, y: imgArea.y + 2 * (imgH + margin), w: imgArea.w, h: imgH });
    } else { // 4 or more, use a 2x2 grid
        const imgW = (imgArea.w - margin) / 2;
        const imgH = (imgArea.h - margin) / 2;
        const positions = [
            { x: imgArea.x, y: imgArea.y },
            { x: imgArea.x + imgW + margin, y: imgArea.y },
            { x: imgArea.x, y: imgArea.y + imgH + margin },
            { x: imgArea.x + imgW + margin, y: imgArea.y + imgH + margin }
        ];
        // Use a for loop to handle await correctly in sequence
        for (let i = 0; i < Math.min(framedImages.length, 4); i++) {
            await addImageWithAspectRatio(framedImages[i], { x: positions[i].x, y: positions[i].y, w: imgW, h: imgH });
        }
    }
};

const createGradientImage = (gradientColors: string[], gradientAngle: number, width: number, height: number): string => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    // Create a linear gradient. The angle 135deg corresponds to a gradient from top-left to bottom-right.
    const grad = ctx.createLinearGradient(0, 0, width, height);

    const step = 1 / (gradientColors.length - 1);
    gradientColors.forEach((color, index) => {
        // Add '#' to hex color for canvas API
        grad.addColorStop(index * step, `#${color}`);
    });

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    return canvas.toDataURL('image/png');
};


export const generatePowerPoint = async (
    templateData: Template, 
    slides: Slide[], 
    aiImages: Record<string, string>,
    aiCharts: Record<string, { data: string, config: ChartData }>,
    editedImages: Record<string, string>, 
    theme: any,
    slideSettings: Record<string, { frameId: string; frameThickness: number }>,
    slideStyles: Record<string, SlideStyle>
) => {
    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_16x9';

    const themePptx = theme.pptx;

    let gradientImage: string | null = null;
    if (themePptx.isGradient && themePptx.gradientColors) {
        gradientImage = createGradientImage(themePptx.gradientColors, themePptx.gradientAngle || 135, 1280, 720);
    }
    
    const allAiVisuals: Record<string, string> = { ...aiImages };
    for (const slideId in aiCharts) {
        allAiVisuals[slideId] = aiCharts[slideId].data;
    }

    // Using a for..of loop to allow for async/await inside
    for (const slide of slides) {
        const section = slide.data;
        const isTitleSlide = section.id === templateData.sections[0].id && !slide.id.includes('-part-');

        const settings = slideSettings[slide.id] || { frameId: 'none', frameThickness: 2 };
        const frame = FRAME_STYLES.find(f => f.id === settings.frameId) || FRAME_STYLES[0];
        const frameThickness = settings.frameThickness;
        
        const customStyle = slideStyles[slide.id];

        let pptxSlide = pptx.addSlide();
        
        // Background
        if (customStyle?.background?.imageUrl) {
            const base64Data = customStyle.background.imageUrl.split(',')[1];
            pptxSlide.background = { data: base64Data };
        } else if (customStyle?.background?.color) {
            pptxSlide.background = { color: customStyle.background.color.replace('#', '') };
        } else if (gradientImage) {
            pptxSlide.background = { data: gradientImage };
        } else {
            pptxSlide.background = { color: isTitleSlide ? themePptx.primary : themePptx.secondary };
        }
        
        const titleTextColor = customStyle?.titleStyle?.color?.toString().replace('#', '') || themePptx.textOnPrimary;
        const contentTextColor = customStyle?.bodyStyle?.color?.toString().replace('#', '') || (isTitleSlide ? themePptx.textOnPrimary : (theme.pptx.isGradient ? themePptx.textOnPrimary : themePptx.text));

        if (isTitleSlide) {
            pptxSlide.addText(templateData.name, {
                x: 0.5, y: 1.5, w: '90%', h: 1, 
                fontSize: 36, 
                bold: true, 
                color: titleTextColor,
                align: 'center'
            });
            const churchNameField = section.fields.find(f => f.label.toLowerCase().includes('church name'));
            if (churchNameField) {
                pptxSlide.addText(String(churchNameField.value), {
                    x: 0.5, y: 2.5, w: '90%', h: 1,
                    fontSize: 24,
                    color: titleTextColor,
                    align: 'center'
                });
            }
        } else {
            // Title
            const titleOptions: any = { 
                x: 0.5, y: 0.25, w: 4.5, h: 0.5, 
                fontSize: 24, bold: true, color: themePptx.accent 
            };
            if (customStyle?.titleStyle) {
                if (customStyle.titleStyle.color) titleOptions.color = customStyle.titleStyle.color.toString().replace('#', '');
                if (customStyle.titleStyle.fontSize) titleOptions.fontSize = parseInt(String(customStyle.titleStyle.fontSize).replace(/px|rem|em/g, ''), 10);
                if (customStyle.titleStyle.textAlign) titleOptions.align = customStyle.titleStyle.textAlign;
                if (customStyle.titleStyle.fontWeight) titleOptions.bold = customStyle.titleStyle.fontWeight === 'bold';
                if (customStyle.titleStyle.fontFamily) titleOptions.fontFace = customStyle.titleStyle.fontFamily;
            }
            pptxSlide.addText(slide.title, titleOptions);


            // Collect all images for the slide
            const imagesForSlide: string[] = [];
            if (allAiVisuals[slide.id]) {
                imagesForSlide.push(allAiVisuals[slide.id]);
            }
            const photoFields = section.fields.filter(f => f.type === FieldType.PHOTOS);
            for (const photoField of photoFields) {
                const photos = (photoField.value as Photo[]) || [];
                photos.forEach(photo => {
                    imagesForSlide.push(editedImages[photo.id] || photo.dataUrl);
                });
            }
            
            await addImagesToSlide(pptxSlide, imagesForSlide, frame, frameThickness);
            
            // Content
            let yPos = 1.25; // Ample spacing
            const SLIDE_HEIGHT_LIMIT = 5.25; // Usable height in inches before footer
            const contentFields = section.fields.filter(f => f.type !== FieldType.PHOTOS);

            for (const field of contentFields) {
                const valueText = getFieldValueAsText(field, section);
                const fullText = `${field.label}: ${valueText}`;
                
                // Estimate height of the text block
                const FONT_SIZE = 14;
                const CHARS_PER_LINE = 55; // Approximate characters per line for a 4.5" width box at 14pt
                const LINE_HEIGHT = 0.22; // Approximate height in inches for a line of 14pt text

                const linesInText = fullText.split('\n').reduce((acc, line) => acc + Math.ceil(line.length / CHARS_PER_LINE || 1), 0);
                const estimatedHeight = linesInText * LINE_HEIGHT;

                // Check for overflow and create a new slide if necessary
                if (yPos + estimatedHeight > SLIDE_HEIGHT_LIMIT && contentFields.indexOf(field) > 0) {
                    pptxSlide = pptx.addSlide();
                    
                     // Re-apply background to new slide
                    if (customStyle?.background?.imageUrl) {
                        const base64Data = customStyle.background.imageUrl.split(',')[1];
                        pptxSlide.background = { data: base64Data };
                    } else if (customStyle?.background?.color) {
                        pptxSlide.background = { color: customStyle.background.color.replace('#', '') };
                    } else if (gradientImage) {
                        pptxSlide.background = { data: gradientImage };
                    } else {
                        pptxSlide.background = { color: themePptx.secondary };
                    }
                    
                    // Add a continued title
                    pptxSlide.addText(`${slide.title} (Continued)`, titleOptions);

                    // Re-add the images to the new slide
                    await addImagesToSlide(pptxSlide, imagesForSlide, frame, frameThickness);

                    // Reset yPos for the new slide's content
                    yPos = 1.25;
                }

                const textObjects = [
                    { text: `${field.label}: `, options: { bold: true } },
                    { text: valueText, options: { bold: false } }
                ];

                const bodyTextOptions: any = {
                    x: 0.5, y: yPos, w: 4.5, h: estimatedHeight,
                    fontSize: FONT_SIZE, color: contentTextColor,
                    bullet: true,
                    valign: 'top'
                };
                 if (customStyle?.bodyStyle) {
                    if (customStyle.bodyStyle.color) bodyTextOptions.color = customStyle.bodyStyle.color.toString().replace('#', '');
                    if (customStyle.bodyStyle.fontSize) bodyTextOptions.fontSize = parseInt(String(customStyle.bodyStyle.fontSize).replace(/px|rem|em/g, ''), 10);
                    if (customStyle.bodyStyle.textAlign) bodyTextOptions.align = customStyle.bodyStyle.textAlign;
                    if (customStyle.bodyStyle.fontWeight) bodyTextOptions.bold = customStyle.bodyStyle.fontWeight === 'bold';
                    if (customStyle.bodyStyle.fontFamily) bodyTextOptions.fontFace = customStyle.bodyStyle.fontFamily;
                }
                
                // Add the text to the current slide
                pptxSlide.addText(textObjects, bodyTextOptions);

                yPos += estimatedHeight + 0.35; // Increment yPos with ample spacing between bullet points
            }
        }
    }

    await pptx.writeFile({ fileName: `${templateData.name}.pptx` });
};