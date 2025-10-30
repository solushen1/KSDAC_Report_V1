import React, { useState, useCallback, useEffect } from 'react';
import TemplateForm from './components/TemplateForm';
import PresentationPreview from './components/PresentationPreview';
import PdfPreview from './components/PdfPreview';
import { Template, ChartData, RecentReport, SlideStyle, PdfPreviewState } from './types';
import { COLOR_THEMES, PDF_COLOR_THEMES, FRAME_STYLES } from './constants';
import { TEMPLATES } from './templates';
import { Header } from './components/Header';
import { useTemplateData } from './hooks/useTemplateData';
import TemplateSelector from './components/TemplateSelector';
import SaveLoadManager from './components/SaveLoadManager';
import { exportToZip, importFromZip } from './services/zipService';
import { addRecentReport, getRecentReport, getRecentReports } from './utils/storage';
import { useHistoryState } from './hooks/useHistoryState';
import { UndoRedoControls } from './components/UndoRedoControls';
import Homepage from './components/Homepage';
import LoadingOverlay from './components/LoadingOverlay';

declare var saveAs: any;

export interface PreviewState {
  aiGeneratedImages: Record<string, string>;
  aiGeneratedCharts: Record<string, { data: string; config: ChartData }>;
  editedImages: Record<string, string>;
  activeTheme: any;
  slideSettings: Record<string, { frameId: string; frameThickness: number }>;
  slideStyles: Record<string, SlideStyle>;
}

export default function App() {
  const [view, setView] = useState<'homepage' | 'form' | 'preview' | 'pdf-preview'>('homepage');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(TEMPLATES[0].id);
  const [recentReports, setRecentReports] = useState<RecentReport[]>([]);
  const [loadingState, setLoadingState] = useState({ isLoading: false, message: '' });

  const { 
    templateData, 
    updateField, 
    updateFieldLabel,
    updateFieldNotes,
    updateSectionTitle, 
    addField, 
    removeField, 
    addSection, 
    cloneSection,
    removeSection, 
    setTemplateData,
    resetTemplateData,
    undoTemplateChange,
    redoTemplateChange,
    canUndoTemplateChange,
    canRedoTemplateChange,
  } = useTemplateData(selectedTemplateId);

  const {
    state: previewState,
    setState: setPreviewState,
    undo: undoPreviewChange,
    redo: redoPreviewChange,
    canUndo: canUndoPreview,
    canRedo: canRedoPreview,
    resetHistory: resetPreviewHistory,
  } = useHistoryState<PreviewState>({
    aiGeneratedImages: {},
    aiGeneratedCharts: {},
    editedImages: {},
    activeTheme: COLOR_THEMES[0],
    slideSettings: {},
    slideStyles: {},
  });

  const {
    state: pdfPreviewState,
    setState: setPdfPreviewState,
    undo: undoPdfPreviewChange,
    redo: redoPdfPreviewChange,
    canUndo: canUndoPdfPreview,
    canRedo: canRedoPdfPreview,
    resetHistory: resetPdfPreviewHistory,
  } = useHistoryState<PdfPreviewState>({
    activeTheme: PDF_COLOR_THEMES[0],
    activeFrameId: FRAME_STYLES[0].id,
    frameThickness: 2,
  });


  useEffect(() => {
    const fetchRecentReports = async () => {
      try {
        const reports = await getRecentReports();
        setRecentReports(reports);
      } catch (error) {
        console.error("Failed to load recent reports:", error);
      }
    };
    fetchRecentReports();
  }, []);

  const handleTemplateChange = useCallback((id: string) => {
    setSelectedTemplateId(id);
    resetTemplateData(id);
    resetPreviewHistory({
      aiGeneratedImages: {},
      aiGeneratedCharts: {},
      editedImages: {},
      activeTheme: COLOR_THEMES[0],
      slideSettings: {},
      slideStyles: {},
    });
    resetPdfPreviewHistory({
        activeTheme: PDF_COLOR_THEMES[0],
        activeFrameId: FRAME_STYLES[0].id,
        frameThickness: 2,
    });
  }, [resetTemplateData, resetPreviewHistory, resetPdfPreviewHistory]);

  const startApp = () => {
    setView('form');
    resetTemplateData(selectedTemplateId);
  };

  const handleGoHome = useCallback(() => {
    setView('homepage');
  }, []);
  
  const handlePreview = () => {
    setView('preview');
  };

  const handlePdfPreview = () => {
    setView('pdf-preview');
  };

  const handleBackToForm = () => {
    setView('form');
  };

  const triggerDownload = async (blob: Blob, fileName: string) => {
    if ('showSaveFilePicker' in window && self === top) {
        try {
            const handle = await (window as any).showSaveFilePicker({
                suggestedName: fileName,
                types: [{
                    description: 'ZIP Files',
                    accept: { 'application/zip': ['.zip'] },
                }],
            });
            const writable = await handle.createWritable();
            await writable.write(blob);
            await writable.close();
        } catch (err: any) {
            if (err.name !== 'AbortError') {
                console.error('Error saving file:', err);
                saveAs(blob, fileName);
            }
        }
    } else {
        saveAs(blob, fileName);
    }
  };
  
  const handleExport = useCallback(async () => {
    if (!templateData) return;
    setLoadingState({ isLoading: true, message: 'Exporting your report...' });
    try {
      const { aiGeneratedImages, aiGeneratedCharts, editedImages } = previewState;
      const allAiVisuals = { ...aiGeneratedImages };
      for(const slideId in aiGeneratedCharts) {
          allAiVisuals[slideId] = aiGeneratedCharts[slideId].data;
      }
      const { zipBlob, defaultFileName } = await exportToZip(templateData, allAiVisuals, editedImages);

      // Save to recent reports in IndexedDB
      const reportRecord = {
          id: `report-${Date.now()}`,
          name: defaultFileName,
          timestamp: Date.now(),
          blob: zipBlob
      };
      await addRecentReport(reportRecord);

      // Update state to reflect new saved report
      const updatedRecents = await getRecentReports();
      setRecentReports(updatedRecents);
      
      // Trigger download for the user
      await triggerDownload(zipBlob, defaultFileName);
    } catch (error) {
      console.error("Export failed:", error);
      alert("Failed to export the report. Please try again.");
    } finally {
      setLoadingState({ isLoading: false, message: '' });
    }
  }, [templateData, previewState]);

  const handleImport = useCallback(async (file: File) => {
    try {
      const { templateData: importedData, aiImages, editedImages: importedEditedImages } = await importFromZip(file);
      const matchingTemplate = TEMPLATES.find(t => t.id === importedData.id);
      if(!matchingTemplate) {
        alert("This report file is for a different template type and cannot be loaded.");
        return;
      }
      setSelectedTemplateId(importedData.id);
      setTemplateData(importedData);
      
      const importedCharts: Record<string, { data: string, config: ChartData }> = {};
      const importedImages: Record<string, string> = {};
      
      for(const slideId in aiImages) {
        importedImages[slideId] = aiImages[slideId];
      }
      
      resetPreviewHistory({
          aiGeneratedImages: importedImages,
          aiGeneratedCharts: importedCharts,
          editedImages: importedEditedImages,
          activeTheme: COLOR_THEMES[0],
          slideSettings: {},
          slideStyles: {},
      });

      alert("Report loaded successfully! You can now view the presentation preview.");
      setView('form');

    } catch (error) {
      console.error("Import failed:", error);
      alert("Failed to import the report. The file may be invalid or corrupted.");
    }
  }, [setTemplateData, resetPreviewHistory]);

  const handleLoadRecent = useCallback(async (reportId: string) => {
      try {
          const reportRecord = await getRecentReport(reportId);
          if (reportRecord) {
              const reportFile = new File([reportRecord.blob], reportRecord.name, { type: reportRecord.blob.type });
              await handleImport(reportFile);
          } else {
              throw new Error("Report not found in database.");
          }
      } catch(error) {
          console.error("Failed to load recent report:", error);
          alert("Could not load the selected report. It might have been cleared from your browser's storage.");
      }
  }, [handleImport]);

  if (view === 'homepage') {
    return <Homepage onStart={startApp} />;
  }

  if (!templateData) {
    return (
        <div className="flex items-center justify-center h-screen bg-slate-100 dark:bg-slate-900">
            <div className="text-xl text-slate-700 dark:text-slate-300">Loading template...</div>
        </div>
    );
  }

  return (
    <div className="bg-slate-50 dark:bg-slate-900 min-h-screen font-sans">
      <LoadingOverlay isLoading={loadingState.isLoading} message={loadingState.message} />
      <Header onGoHome={handleGoHome} />
      <main className="p-4 sm:p-6 lg:p-8">
        {view === 'form' && (
          <>
             <TemplateSelector 
                selectedTemplateId={selectedTemplateId} 
                onTemplateChange={handleTemplateChange}
              />
             <SaveLoadManager
                onExport={handleExport}
                onImport={handleImport}
                recentReports={recentReports}
                onLoadRecent={handleLoadRecent}
            />
            <TemplateForm
              template={templateData}
              onUpdateField={updateField}
              onUpdateFieldLabel={updateFieldLabel}
              onUpdateFieldNotes={updateFieldNotes}
              onUpdateSectionTitle={updateSectionTitle}
              onAddField={addField}
              onRemoveField={removeField}
              onAddSection={addSection}
              onCloneSection={cloneSection}
              onRemoveSection={removeSection}
            />
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl mx-auto">
              <button
                onClick={handlePreview}
                className="bg-sky-600 text-white font-bold py-3 px-8 rounded-lg hover:bg-sky-700 transition-colors duration-300 shadow-lg"
              >
                Generate Presentation Preview
              </button>
              <button
                onClick={handlePdfPreview}
                className="bg-teal-600 text-white font-bold py-3 px-8 rounded-lg hover:bg-teal-700 transition-colors duration-300 shadow-lg"
              >
                Generate PDF Preview
              </button>
            </div>
            <UndoRedoControls
              onUndo={undoTemplateChange}
              onRedo={redoTemplateChange}
              canUndo={canUndoTemplateChange}
              canRedo={canRedoTemplateChange}
            />
          </>
        )}
        {view === 'preview' && (
          <>
            <PresentationPreview
              templateData={templateData}
              onBack={handleBackToForm}
              previewState={previewState}
              setPreviewState={setPreviewState}
              setLoadingState={setLoadingState}
            />
            <UndoRedoControls
              onUndo={undoPreviewChange}
              onRedo={redoPreviewChange}
              canUndo={canUndoPreview}
              canRedo={canRedoPreview}
            />
          </>
        )}
        {view === 'pdf-preview' && (
          <>
            <PdfPreview
              templateData={templateData}
              onBack={handleBackToForm}
              previewState={previewState}
              pdfPreviewState={pdfPreviewState}
              setPdfPreviewState={setPdfPreviewState}
              setLoadingState={setLoadingState}
            />
            <UndoRedoControls
              onUndo={undoPdfPreviewChange}
              onRedo={redoPdfPreviewChange}
              canUndo={canUndoPdfPreview}
              canRedo={canRedoPdfPreview}
            />
          </>
        )}
      </main>
    </div>
  );
}
