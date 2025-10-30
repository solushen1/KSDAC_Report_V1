import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Template, Section, Slide, Field, FieldType, Photo, ChartData, SlideStyle } from '../types';
import Sidebar from './Sidebar';
import SlideEditor from './SlideEditor';
import { generatePowerPoint } from '../services/powerpointService';
import { FRAME_STYLES } from '../constants';
import { generateImageWithGemini, editImageWithGemini } from '../services/geminiService';
import { generateChartAsBase64 } from '../services/chartService';
import { PreviewState } from '../App';
import SlideThumbnailList from './SlideThumbnailList';

interface PresentationPreviewProps {
  templateData: Template;
  onBack: () => void;
  previewState: PreviewState;
  setPreviewState: (state: PreviewState | ((prevState: PreviewState) => PreviewState)) => void;
  setLoadingState: (state: { isLoading: boolean; message: string; }) => void;
}

const MAX_PHOTOS_PER_SLIDE = 4;

const PresentationPreview: React.FC<PresentationPreviewProps> = ({ 
    templateData, onBack, previewState, setPreviewState, setLoadingState
}) => {
  const { 
    aiGeneratedImages, aiGeneratedCharts, editedImages, 
    activeTheme, slideSettings, slideStyles 
  } = previewState;
  
  const [activeStyle, setActiveStyle] = useState('Photorealistic');
  const [activePhotoIndices, setActivePhotoIndices] = useState<Record<string, number>>({});
  const [isGenerating, setIsGenerating] = useState<Record<string, boolean>>({});
  const [isGeneratingPPT, setIsGeneratingPPT] = useState(false);

  const slides = useMemo<Slide[]>(() => {
    const generatedSlides: Slide[] = [];

    templateData.sections.forEach(section => {
        const activityUnits: Field[][] = [];
        const mainFields = section.fields.filter(f => f.type !== FieldType.PHOTOS);
        
        mainFields.forEach(mainField => {
            const unit = [mainField];
            const photoField = section.fields.find(f => f.id === `${mainField.id}-photos`);
            if (photoField) {
                unit.push(photoField);
            }
            activityUnits.push(unit);
        });

        section.fields.forEach(field => {
            if (field.type === FieldType.PHOTOS && !field.id.endsWith('-photos')) {
                activityUnits.push([field]);
            }
        });

        if (activityUnits.length === 0 && section.id !== templateData.sections[0].id) {
            return;
        }
        
        if (section.id === templateData.sections[0].id) {
            const titleSectionData = JSON.parse(JSON.stringify(section));
            if (templateData.id === 'branch-church-report') {
                const generalInfoSection = templateData.sections.find(s => s.id === 'bc-s1-general-info');
                if (generalInfoSection) {
                    const branchChurchNameFromForm = generalInfoSection.fields.find(f => f.id === 'bc-f1-church-name');
                    if (branchChurchNameFromForm) {
                        const titleSlideChurchNameField = titleSectionData.fields.find((f: Field) => f.id === 'bc-f0-branch-church-name-header');
                        if (titleSlideChurchNameField) {
                            titleSlideChurchNameField.value = branchChurchNameFromForm.value;
                        }
                    }
                }
            }
            generatedSlides.push({ id: section.id, title: section.title, data: titleSectionData });
            return;
        }

        let currentSlideUnits: Field[][] = [];
        let currentPhotoCount = 0;

        const finalizeSlide = () => {
            if (currentSlideUnits.length > 0) {
                const fieldsForSlide = currentSlideUnits.flat();
                const existingParts = generatedSlides.filter(s => s.id.startsWith(section.id)).length;
                const isMultiPart = existingParts > 0 || activityUnits.length > currentSlideUnits.length;
                
                const partNumber = existingParts + 1;
                const slideId = isMultiPart ? `${section.id}-part-${partNumber}` : section.id;
                const slideTitle = isMultiPart ? `${section.title} (Part ${partNumber})` : section.title;
                
                generatedSlides.push({
                    id: slideId,
                    title: slideTitle,
                    data: { ...section, fields: fieldsForSlide },
                });
            }
        };

        activityUnits.forEach(unit => {
            const photoFieldInUnit = unit.find(f => f.type === FieldType.PHOTOS);
            const photosInUnit = photoFieldInUnit ? (photoFieldInUnit.value as Photo[]).length : 0;

            if (currentSlideUnits.length > 0 && (currentPhotoCount + photosInUnit > MAX_PHOTOS_PER_SLIDE)) {
                finalizeSlide();
                currentSlideUnits = [unit];
                currentPhotoCount = photosInUnit;
            } else {
                currentSlideUnits.push(unit);
                currentPhotoCount += photosInUnit;
            }
        });

        finalizeSlide();
    });

    return generatedSlides;
}, [templateData]);

  const [selectedSlideId, setSelectedSlideId] = useState<string>(slides.length > 0 ? slides[0].id : '');

  useEffect(() => {
    setPreviewState(prev => {
        const newSettings = { ...prev.slideSettings };
        let changed = false;
        slides.forEach(slide => {
            if (!newSettings[slide.id]) {
                newSettings[slide.id] = { frameId: 'none', frameThickness: 2 };
                changed = true;
            }
        });
        return changed ? { ...prev, slideSettings: newSettings } : prev;
    });
}, [slides, setPreviewState]);


  useEffect(() => {
    if (slides.length > 0 && !slides.find(s => s.id === selectedSlideId)) {
        setSelectedSlideId(slides[0].id);
    }
  }, [slides, selectedSlideId]);

  const selectedSlide = useMemo(() => {
    return slides.find(s => s.id === selectedSlideId);
  }, [selectedSlideId, slides]);

  const handleChartUpdate = useCallback(async (slideId: string, config: ChartData) => {
      setIsGenerating(prev => ({...prev, [slideId]: true}));
      try {
          const chartImageBase64 = await generateChartAsBase64(config);
          if (chartImageBase64) {
              setPreviewState(prev => {
                  const newAiImages = { ...prev.aiGeneratedImages };
                  delete newAiImages[slideId];
                  return { 
                    ...prev,
                    aiGeneratedCharts: { ...prev.aiGeneratedCharts, [slideId]: { data: chartImageBase64, config } },
                    aiGeneratedImages: newAiImages,
                  }
              });
          }
      } catch (error) {
          console.error("Error updating chart:", error);
      } finally {
          setIsGenerating(prev => ({...prev, [slideId]: false}));
      }
  }, [setPreviewState]);
  
  const handleGenerateImage = useCallback(async (
    slideId: string, 
    prompt: string, 
    options: { 
        photoToEditId?: string; 
        source?: string; 
        style?: string; 
        aspectRatio?: '16:9' | '1:1' | '9:16' | '4:3' | '3:4'; 
    } = {}
  ) => {
      const slide = slides.find(s => s.id === slideId);
      if (!slide) return;
      
      const { photoToEditId, source, style, aspectRatio: chatAspectRatio } = options;

      setIsGenerating(prev => ({...prev, [slideId]: true}));
      let imageUrl = '';
      const isEdit = prompt.startsWith('EDIT::');
      const editPrompt = isEdit ? prompt.substring(6) : prompt;

      let imageToEditDataUrl: string | undefined = undefined;

      if (isEdit) {
          if (photoToEditId) {
              const allPhotoFields = slide.data.fields.filter(f => f.type === FieldType.PHOTOS);
              let photo: Photo | undefined;
              for (const field of allPhotoFields) {
                  photo = (field.value as Photo[]).find(p => p.id === photoToEditId);
                  if (photo) break;
              }
              if (photo) {
                imageToEditDataUrl = editedImages[photo.id] || photo.dataUrl;
              }
          } else {
              imageToEditDataUrl = aiGeneratedImages[slideId];
          }

          if (imageToEditDataUrl) {
              imageUrl = await editImageWithGemini(imageToEditDataUrl, editPrompt);
          } else {
              console.warn("Edit requested but no image found for slide/photo:", slideId, photoToEditId);
              setIsGenerating(prev => ({...prev, [slideId]: false}));
              return;
          }
      } else {
        const section = slide.data;
        const finalAspectRatio = chatAspectRatio || (source === 'generate-with-ai-button' ? '3:4' : (section.isTable ? '3:4' : '16:9'));
        const finalStyle = style || activeStyle;
        imageUrl = await generateImageWithGemini(prompt, finalStyle, finalAspectRatio);
      }
      
      if (isEdit && photoToEditId) {
          setPreviewState(prev => ({ ...prev, editedImages: { ...prev.editedImages, [photoToEditId]: imageUrl } }));
      } else {
           setPreviewState(prev => {
              const newCharts = { ...prev.aiGeneratedCharts };
              delete newCharts[slideId];
              return { 
                  ...prev,
                  aiGeneratedImages: { ...prev.aiGeneratedImages, [slideId]: imageUrl },
                  aiGeneratedCharts: newCharts,
              };
          });
      }

      setIsGenerating(prev => ({...prev, [slideId]: false}));
  }, [activeStyle, slides, aiGeneratedImages, editedImages, setPreviewState]);

  const handleStyleSlide = useCallback(async (slideId: string, style: { backgroundColor?: string; pattern?: string; backgroundImagePrompt?: string }) => {
    if (style.backgroundImagePrompt) {
      setIsGenerating(prev => ({ ...prev, [slideId]: true }));
      try {
        const imageUrl = await generateImageWithGemini(style.backgroundImagePrompt, 'background texture', '16:9');
        setPreviewState(prev => ({
          ...prev,
          slideStyles: {
            ...prev.slideStyles,
            [slideId]: {
              ...prev.slideStyles[slideId],
              background: { imageUrl }
            }
          }
        }));
      } finally {
        setIsGenerating(prev => ({ ...prev, [slideId]: false }));
      }
    } else {
       setPreviewState(prev => ({
        ...prev,
        slideStyles: {
          ...prev.slideStyles,
          [slideId]: {
            ...prev.slideStyles[slideId],
            background: {
              color: style.backgroundColor,
              pattern: style.pattern,
            }
          }
        }
      }));
    }
  }, [setPreviewState]);

  const handleStyleText = useCallback((slideId: string, style: { target: 'title' | 'body'; fontFamily?: string; fontSize?: string; color?: string; textAlign?: 'left' | 'center' | 'right' | 'justify'; fontWeight?: string; }) => {
    const { target, ...textStyles } = style;
    const styleKey = target === 'title' ? 'titleStyle' : 'bodyStyle';

    const validStyles = Object.fromEntries(Object.entries(textStyles).filter(([_, v]) => v !== undefined));

    setPreviewState(prev => ({
      ...prev,
      slideStyles: {
        ...prev.slideStyles,
        [slideId]: {
          ...prev.slideStyles[slideId],
          [styleKey]: {
            ...(prev.slideStyles[slideId]?.[styleKey] || {}),
            ...validStyles,
          }
        }
      }
    }));
  }, [setPreviewState]);

  const handleGeneratePPT = async () => {
    setIsGeneratingPPT(true);
    setLoadingState({ isLoading: true, message: 'Generating PowerPoint...' });
    try {
        await generatePowerPoint(templateData, slides, aiGeneratedImages, aiGeneratedCharts, editedImages, activeTheme, slideSettings, slideStyles);
    } catch (error) {
        console.error("Failed to generate PowerPoint presentation:", error);
        alert("Sorry, there was an error generating the PowerPoint file. Please try again.");
    } finally {
        setIsGeneratingPPT(false);
        setLoadingState({ isLoading: false, message: '' });
    }
  };
  
  const uploadedPhotos = useMemo(() => {
    if (!selectedSlide) return [];
    const allPhotos: Photo[] = [];
    const photoFields = selectedSlide.data.fields.filter(f => f.type === FieldType.PHOTOS);
    for(const field of photoFields) {
        const photosInField = (field.value as Photo[]) || [];
        allPhotos.push(...photosInField);
    }
    return allPhotos;
  }, [selectedSlide]);

  const activePhotoIndex = activePhotoIndices[selectedSlideId] ?? 0;

  const handleActivePhotoIndexChange = (index: number) => {
      setActivePhotoIndices(prev => ({ ...prev, [selectedSlideId]: index }));
  };
  
  const handleThemeChange = (theme: any) => {
    setPreviewState(prev => ({...prev, activeTheme: theme }));
  }

  const handleFrameChange = (frameId: string) => {
    if (!selectedSlideId) return;
    setPreviewState(prev => ({
        ...prev,
        slideSettings: {
            ...prev.slideSettings,
            [selectedSlideId]: { ...(prev.slideSettings[selectedSlideId] || { frameId: 'none', frameThickness: 2 }), frameId }
        }
    }));
  };

  const handleThicknessChange = (thickness: number) => {
      if (!selectedSlideId) return;
      setPreviewState(prev => ({
          ...prev,
          slideSettings: {
              ...prev.slideSettings,
              [selectedSlideId]: { ...(prev.slideSettings[selectedSlideId] || { frameId: 'none', frameThickness: 2 }), frameThickness: thickness }
          }
      }));
  };

  const handleApplyFrameToAll = () => {
      const sourceFrameId = slideSettings[selectedSlideId]?.frameId;
      if (sourceFrameId === undefined) return;
      setPreviewState(prev => {
          const newSettings = { ...prev.slideSettings };
          slides.forEach(slide => {
              newSettings[slide.id] = { ...(newSettings[slide.id] || { frameId: 'none', frameThickness: 2 }), frameId: sourceFrameId };
          });
          return {...prev, slideSettings: newSettings};
      });
  };

  const currentSlideSettings = slideSettings[selectedSlideId] || { frameId: 'none', frameThickness: 2 };
  const currentFrame = FRAME_STYLES.find(f => f.id === currentSlideSettings.frameId) || FRAME_STYLES[0];


  return (
    <div className="flex flex-col lg:flex-row lg:h-[calc(100vh-120px)] bg-white dark:bg-slate-800 rounded-xl shadow-2xl lg:overflow-hidden relative pb-24 lg:pb-0">
      <SlideThumbnailList 
        slides={slides}
        selectedSlideId={selectedSlideId}
        onSelectSlide={setSelectedSlideId}
      />

      {/* Main Slide Editor */}
      <div className="flex-1 p-4 sm:p-6 lg:overflow-y-auto min-w-0 order-first lg:order-none">
        {selectedSlide && (
          <SlideEditor 
            key={selectedSlide.id}
            slide={selectedSlide} 
            theme={activeTheme}
            frame={currentFrame}
            frameThickness={currentSlideSettings.frameThickness}
            isTitleSlide={selectedSlide.data.id === templateData.sections[0].id && !selectedSlide.id.includes('-part-')}
            aiImage={aiGeneratedImages[selectedSlide.id]}
            aiChart={aiGeneratedCharts[selectedSlide.id]}
            uploadedPhotos={uploadedPhotos}
            activePhotoIndex={activePhotoIndex}
            editedImages={editedImages}
            onActivePhotoIndexChange={handleActivePhotoIndexChange}
            isGeneratingImage={isGenerating[selectedSlide.id]}
            onGenerateImage={handleGenerateImage}
            onChartUpdate={(config) => handleChartUpdate(selectedSlide.id, config)}
            slideStyle={slideStyles[selectedSlide.id]}
            onStyleSlide={(style) => handleStyleSlide(selectedSlide.id, style)}
            onStyleText={(style) => handleStyleText(selectedSlide.id, style)}
            />
        )}
      </div>

      {/* Sidebar for Customization */}
      <div className="w-full lg:w-[320px] flex-shrink-0 bg-slate-50 dark:bg-black/20 p-4 lg:overflow-y-auto border-t lg:border-l lg:border-t-0 dark:border-slate-700">
        <Sidebar
          activeTheme={activeTheme}
          setActiveTheme={handleThemeChange}
          activeStyle={activeStyle}
          setActiveStyle={setActiveStyle}
          activeFrame={currentFrame}
          setActiveFrame={(frame) => handleFrameChange(frame.id)}
          frameThickness={currentSlideSettings.frameThickness}
          setFrameThickness={handleThicknessChange}
          onApplyFrameToAll={handleApplyFrameToAll}
        />
         <div className="mt-8 space-y-4 hidden lg:block">
             <button
                onClick={handleGeneratePPT}
                disabled={isGeneratingPPT}
                className="w-full bg-green-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-green-700 transition-colors shadow-lg flex items-center justify-center space-x-2 disabled:bg-green-400 disabled:cursor-not-allowed"
            >
                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                 <span>{isGeneratingPPT ? 'Generating...' : 'Generate PowerPoint'}</span>
            </button>
             <button
                onClick={onBack}
                className="w-full bg-slate-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-slate-700 transition-colors"
            >
                Back to Form
            </button>
        </div>
      </div>
      
      {/* Mobile & Tablet Action Buttons */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm p-3 border-t border-slate-200 dark:border-slate-700 z-10 shadow-[0_-2px_5px_rgba(0,0,0,0.05)]">
        <div className="flex items-center space-x-3">
            <button
                onClick={onBack}
                className="w-full bg-slate-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-slate-700 transition-colors text-sm"
            >
                Back
            </button>
            <button
                onClick={handleGeneratePPT}
                disabled={isGeneratingPPT}
                className="w-full bg-green-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-green-700 transition-colors shadow-lg flex items-center justify-center space-x-2 disabled:bg-green-400 disabled:cursor-not-allowed text-sm"
            >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                <span>{isGeneratingPPT ? 'Generating...' : 'Generate'}</span>
            </button>
        </div>
      </div>
    </div>
  );
};

export default PresentationPreview;
