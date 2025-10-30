import React, { useState, useMemo } from 'react';
import { Section, FieldType, Photo, Field, ChartData, SlideStyle } from '../types';
import ChatWithAI from './ChatWithAI';

interface SlideEditorProps {
  slide: { id: string; title: string; data: Section };
  theme: { primary: string; secondary: string; text: string; accent: string; textOnPrimary: string; pptx?: { isGradient?: boolean } };
  frame: { id: string, name: string, className: string };
  frameThickness: number;
  isTitleSlide: boolean;
  aiImage?: string;
  aiChart?: { data: string, config: ChartData };
  uploadedPhotos: Photo[];
  activePhotoIndex: number;
  editedImages: Record<string, string>;
  onActivePhotoIndexChange: (index: number) => void;
  isGeneratingImage: boolean;
  onGenerateImage: (slideId: string, prompt: string, options?: { photoToEditId?: string; source?: string; style?: string; aspectRatio?: '16:9' | '1:1' | '9:16' | '4:3' | '3:4'; }) => void;
  onChartUpdate: (config: ChartData) => void;
  slideStyle?: SlideStyle;
  onStyleSlide: (style: { backgroundColor?: string; pattern?: string; backgroundImagePrompt?: string }) => void;
  onStyleText: (style: { target: 'title' | 'body'; fontFamily?: string; fontSize?: string; color?: string; textAlign?: 'left' | 'center' | 'right' | 'justify', fontWeight?: string; }) => void;
}

const renderFieldContent = (field: Field, section: Section) => {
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

const getPatternStyle = (pattern?: string): React.CSSProperties => {
    switch (pattern) {
        case 'stripes':
            return { backgroundImage: 'linear-gradient(45deg, rgba(0,0,0,0.05) 25%, transparent 25%, transparent 50%, rgba(0,0,0,0.05) 50%, rgba(0,0,0,0.05) 75%, transparent 75%, transparent)', backgroundSize: '20px 20px' };
        case 'dots':
            return { backgroundImage: 'radial-gradient(rgba(0,0,0,0.05) 20%, transparent 20%)', backgroundSize: '15px 15px' };
        case 'checkered':
            return { backgroundImage: 'linear-gradient(45deg, rgba(0,0,0,0.05) 25%, transparent 25%), linear-gradient(-45deg, rgba(0,0,0,0.05) 25%, transparent 25%)', backgroundSize: '20px 20px' };
        default:
            return {};
    }
}

const SlideEditor: React.FC<SlideEditorProps> = ({ 
    slide, theme, frame, frameThickness, isTitleSlide, aiImage, aiChart,
    uploadedPhotos, activePhotoIndex, editedImages, onActivePhotoIndexChange,
    isGeneratingImage, onGenerateImage, onChartUpdate,
    slideStyle, onStyleSlide, onStyleText
}) => {
  const [content, setContent] = useState(slide.data);

  const hasUploadedPhotos = uploadedPhotos && uploadedPhotos.length > 0;
  
  const allImagesForSlide = useMemo(() => {
    const images: {type: 'photo' | 'ai' | 'chart', dataUrl: string, photo?: Photo}[] = [];
    if(hasUploadedPhotos) {
        uploadedPhotos.forEach(p => images.push({type: 'photo', dataUrl: editedImages[p.id] || p.dataUrl, photo: p}));
    }
    if (aiChart) images.push({type: 'chart', dataUrl: aiChart.data });
    else if (aiImage) images.push({type: 'ai', dataUrl: aiImage });
    
    return images;
  }, [uploadedPhotos, editedImages, aiImage, aiChart, hasUploadedPhotos]);

  const activeImage = allImagesForSlide[activePhotoIndex];
  const imageToDisplay = activeImage?.dataUrl;
 
  if (!content) return null;

  const handleNextPhoto = () => {
      onActivePhotoIndexChange((activePhotoIndex + 1) % allImagesForSlide.length);
  };

  const handlePrevPhoto = () => {
      onActivePhotoIndexChange((activePhotoIndex - 1 + allImagesForSlide.length) % allImagesForSlide.length);
  };

  const isGradientTheme = theme.pptx?.isGradient;
  
  const thicknessInPx = frameThickness * 4;
  const frameStyle: React.CSSProperties = {};
  if (frame.id !== 'none') {
      frameStyle.padding = `${thicknessInPx}px`;
      if (frame.id === 'polaroid') {
          frameStyle.paddingBottom = `${thicknessInPx * 4}px`;
      }
  }

  const slideContainerStyle: React.CSSProperties = {};
    if (slideStyle?.background) {
        if (slideStyle.background.imageUrl) {
            slideContainerStyle.backgroundImage = `url(${slideStyle.background.imageUrl})`;
            slideContainerStyle.backgroundSize = 'cover';
            slideContainerStyle.backgroundPosition = 'center';
        } else if (slideStyle.background.color) {
            slideContainerStyle.backgroundColor = slideStyle.background.color;
        }
        Object.assign(slideContainerStyle, getPatternStyle(slideStyle.background.pattern));
    }
    const hasCustomBackground = slideStyle?.background?.imageUrl || slideStyle?.background?.color;
    const slideContainerClasses = `flex-grow flex flex-col md:flex-row p-4 ${!hasCustomBackground ? (isGradientTheme ? theme.primary : theme.secondary) : ''} ${isGradientTheme ? theme.textOnPrimary : theme.text}`;

  return (
    <div className="h-full flex flex-col">
      <h2 className="text-xl font-bold mb-4 text-slate-800 dark:text-slate-100" style={isTitleSlide ? slideStyle?.titleStyle : {}}>{slide.title}</h2>
      <div className="flex-grow md:aspect-video bg-white dark:bg-slate-700 rounded-lg shadow-inner overflow-hidden flex flex-col">
        {isTitleSlide ? (
             <div className={`flex-grow flex flex-col justify-center items-center p-8 ${!hasCustomBackground ? theme.primary : ''} ${theme.textOnPrimary}`} style={slideContainerStyle}>
                <h1 className="text-4xl font-bold text-center" style={slideStyle?.titleStyle}>{content.title}</h1>
                <p className="text-2xl mt-4 opacity-80 text-center" style={slideStyle?.bodyStyle}>
                  {
                  (() => {
                    const churchNameField = content.fields.find(f => f.label.toLowerCase().includes('church name'));
                    const value = churchNameField?.value;
                    return Array.isArray(value) ? '' : String(value || '');
                  })()
                  }
                </p>
             </div>
        ) : (
             <div className={slideContainerClasses} style={slideContainerStyle}>
                <div className="w-full md:w-1/2 flex flex-col pb-4 md:pb-0 md:pr-4">
                    <h3 className={`text-2xl font-bold mb-4 ${theme.accent}`} style={slideStyle?.titleStyle}>{content.title}</h3>
                    <ul className="list-disc list-inside space-y-2 overflow-y-auto" style={slideStyle?.bodyStyle}>
                        {content.fields.filter(f => f.type !== FieldType.PHOTOS).map(f => (
                            <li key={f.id} className="text-sm">
                                <span className="font-semibold">{f.label}:</span> {renderFieldContent(f, content)}
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="w-full md:w-1/2 flex items-center justify-center bg-black/20 rounded-md relative group min-h-[200px] sm:min-h-[250px]">
                    {isGeneratingImage && !slideStyle?.background?.imageUrl ? (
                        <div className="text-center p-4">
                            <div className="text-white animate-pulse">Generating...</div>
                        </div>
                    ) : imageToDisplay ? (
                        <>
                            <div className={`relative ${frame.className}`} style={frameStyle}>
                                <img 
                                    src={imageToDisplay} 
                                    alt="Slide visual" 
                                    className="block max-w-full max-h-full object-contain"
                                    style={{ borderRadius: frame.className.includes('rounded') ? '0.375rem' : '0' }}
                                />
                            </div>
                            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-opacity flex items-center justify-center">
                                {activeImage?.type === 'ai' && (
                                     <button
                                        onClick={() => onGenerateImage(slide.id, `A different professional visual for a report section titled "${slide.title}"`, { source: 'generate-with-ai-button' })}
                                        className="opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 text-slate-800 font-semibold py-2 px-4 rounded-lg flex items-center space-x-2 shadow-lg"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 110 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" /></svg>
                                        <span>Regenerate</span>
                                    </button>
                                )}
                            </div>
                             {allImagesForSlide.length > 1 && (
                                <>
                                    <button onClick={handlePrevPhoto} className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/50 hover:bg-white/80 rounded-full p-2 text-slate-800 opacity-0 group-hover:opacity-100 transition-opacity">
                                        &#x25C0;
                                    </button>
                                    <button onClick={handleNextPhoto} className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/50 hover:bg-white/80 rounded-full p-2 text-slate-800 opacity-0 group-hover:opacity-100 transition-opacity">
                                        &#x25B6;
                                    </button>
                                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/50 text-white text-xs rounded-full px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        {activePhotoIndex + 1} / {allImagesForSlide.length}
                                    </div>
                                </>
                            )}
                        </>
                    ) : (
                        <div className="text-center p-4">
                            <p className="text-sm text-slate-400 dark:text-slate-400 mb-4">Upload photos in the form or generate a visual for this slide</p>
                            <button
                                onClick={() => onGenerateImage(slide.id, `A professional visual for a report section titled "${slide.title}"`, { source: 'generate-with-ai-button' })}
                                className="bg-sky-500 hover:bg-sky-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                            >
                                ✨ Generate with AI
                            </button>
                        </div>
                    )}
                </div>
             </div>
        )}
      </div>
      <div className="mt-4">
         <ChatWithAI 
            slideContent={content} 
            onContentChange={setContent} 
            onGenerateImage={(prompt, options) => onGenerateImage(slide.id, prompt, options)}
            onChartUpdate={onChartUpdate}
            aiImage={aiImage}
            aiChart={aiChart}
            activePhoto={activeImage?.type === 'photo' ? activeImage.photo : null}
            onStyleSlide={onStyleSlide}
            onStyleText={onStyleText}
            visualsCount={allImagesForSlide.length}
         />
      </div>
    </div>
  );
};

export default SlideEditor;