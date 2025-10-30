import React from 'react';
import { PdfPreviewState } from '../../types';
import { PDF_COLOR_THEMES, FRAME_STYLES } from '../../constants';

interface PdfSidebarProps {
    pdfPreviewState: PdfPreviewState;
    setPdfPreviewState: (state: PdfPreviewState | ((prevState: PdfPreviewState) => PdfPreviewState)) => void;
    isGenerating: boolean;
    onGeneratePdf: () => void;
    onBack: () => void;
}

const PdfSidebar: React.FC<PdfSidebarProps> = ({ pdfPreviewState, setPdfPreviewState, isGenerating, onGeneratePdf, onBack }) => {
    const { activeTheme, activeFrameId, frameThickness } = pdfPreviewState;
    const activeFrame = FRAME_STYLES.find(f => f.id === activeFrameId) || FRAME_STYLES[0];

    return (
        <div className="w-full lg:w-[320px] flex-shrink-0 bg-slate-100 dark:bg-slate-800/50 p-4 border-t lg:border-l lg:border-t-0 dark:border-slate-700 space-y-6">
            <div>
                <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Color Theme</h3>
                <select
                    value={activeTheme.name}
                    onChange={(e) => {
                        const newTheme = PDF_COLOR_THEMES.find(t => t.name === e.target.value);
                        if (newTheme) setPdfPreviewState(prev => ({...prev, activeTheme: newTheme}));
                    }}
                    className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm rounded-md dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                >
                    {PDF_COLOR_THEMES.map(theme => (
                        <option key={theme.name} value={theme.name}>{theme.name}</option>
                    ))}
                </select>
            </div>
            <div>
                <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Image Frame</h3>
                <div className="grid grid-cols-4 gap-2">
                    {FRAME_STYLES.map(frame => (
                        <button
                            key={frame.id}
                            onClick={() => setPdfPreviewState(prev => ({ ...prev, activeFrameId: frame.id }))}
                            className={`h-14 w-full rounded-md flex items-center justify-center border-2 transition-colors ${activeFrame.id === frame.id ? 'border-sky-500' : 'border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500'}`}
                            title={frame.name}
                        >
                            <div className={`h-10 w-10 bg-slate-300 dark:bg-slate-600 ${frame.className}`}></div>
                        </button>
                    ))}
                </div>
            </div>

            {activeFrame.id !== 'none' && (
            <div>
                <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Frame Thickness</h3>
                <div className="flex items-center space-x-4">
                <input
                    type="range"
                    min="1"
                    max="8"
                    step="1"
                    value={frameThickness}
                    onChange={(e) => setPdfPreviewState(prev => ({ ...prev, frameThickness: Number(e.target.value) }))}
                    className="w-full h-2 bg-slate-200 dark:bg-slate-600 rounded-lg appearance-none cursor-pointer"
                />
                <span className="text-sm font-medium text-slate-600 dark:text-slate-300 w-8 text-center">{frameThickness}</span>
                </div>
            </div>
            )}
             <div className="pt-4 space-y-4">
                 <button
                    onClick={onGeneratePdf}
                    disabled={isGenerating}
                    className="w-full bg-red-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-red-700 transition-colors shadow-lg flex items-center justify-center space-x-2 disabled:bg-red-400 disabled:cursor-not-allowed"
                >
                     <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2-2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" /></svg>
                     <span>{isGenerating ? 'Generating...' : 'Generate PDF'}</span>
                </button>
                 <button
                    onClick={onBack}
                    className="w-full bg-slate-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-slate-700 transition-colors"
                >
                    Back to Form
                </button>
            </div>
        </div>
    );
};

export default PdfSidebar;
