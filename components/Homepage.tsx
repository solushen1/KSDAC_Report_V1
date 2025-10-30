import React, { useState } from 'react';
import { HelpIcon } from './icons/EditorIcons';

interface HomepageProps {
  onStart: () => void;
}

const Homepage: React.FC<HomepageProps> = ({ onStart }) => {
  const [isHelpVisible, setIsHelpVisible] = useState(false);

  const helpContent = [
    'After clicking "Get Started", scroll to top of the next screen and click the template drop down menu to select your department.',
    'The forms are already pre-filled to assist you. Click on each input field under each section to fill in your data.',
    'Click "Edit Template" to:; rename any header or field; delete or clone section; add new fields',
    'After filling your data, click the PDF/PPT preview to prepare files for export.',
    'Inside PDF preview, choose your desired color theme and image frame to prepare files for export. Once satisfied then click Generate PDF.',
    'Inside PPT preview, choose your desired colored theme, image frame and AI Visual Styles and Branding for each slide.',
    'Click "Generate with AI" to generate a graphic for each slide. The generated graphic will reflect the theme on the content of the slide.',
    'Click "Regenerate" to get a different image, but with the same theme.',
    'In the "Chat With AI" option, select this option to:; generate an image in the background slide; further edit the generated image e.g. instruct the AI to add a sunset or remove a text or change the color of the font or create a 2D or 3D chart/graph. (you can instruct the AI to further modify or enhance the graph); When satisfied, click "Generate Power Point".',
    'Your saved reports will be saved to your device in a zip form. Do not move the saved reports within your saved folder. If you do, the recent save will say the file has been moved. Open the load button to load the zip file manually from your device.',
    'More advance options coming soon.'
  ];
  
  return (
    <div className="relative bg-slate-900 h-screen text-white overflow-hidden">
        <button
            onClick={() => setIsHelpVisible(true)}
            className="absolute top-4 right-4 z-20 p-2 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Help"
            title="Help"
        >
            <HelpIcon />
        </button>

        {isHelpVisible && (
            <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={() => setIsHelpVisible(false)}>
                <div className="bg-white dark:bg-slate-800 rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto text-slate-800 dark:text-slate-200" onClick={e => e.stopPropagation()}>
                    <div className="p-6 border-b dark:border-slate-700 flex justify-between items-center sticky top-0 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
                        <h2 className="text-xl font-bold">How to Use the App</h2>
                        <button onClick={() => setIsHelpVisible(false)} className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white text-2xl font-light">&times;</button>
                    </div>
                    <div className="p-6">
                         <ol className="list-decimal list-inside space-y-4 text-slate-600 dark:text-slate-300">
                            {helpContent.map((item, index) => {
                                const parts = item.split(';');
                                const mainText = parts[0];
                                const subItems = parts.slice(1);

                                const renderWithBold = (text: string) => {
                                    return text.split(/(".*?")/g).map((part, i) => 
                                        part.startsWith('"') ? <strong key={i} className="text-sky-600 dark:text-sky-400 font-semibold">{part}</strong> : part
                                    );
                                };

                                return (
                                <li key={index}>
                                    {renderWithBold(mainText)}
                                    {subItems.length > 0 && (
                                    <ul className="list-disc list-inside ml-6 mt-2 space-y-1">
                                        {subItems.map((subItem, subIndex) => (
                                        <li key={subIndex}>{renderWithBold(subItem.trim())}</li>
                                        ))}
                                    </ul>
                                    )}
                                </li>
                                );
                            })}
                        </ol>
                        <p className="italic mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
                            This app is in its Beta version (testing phase).
                        </p>
                    </div>
                </div>
            </div>
        )}

      <div className="relative z-10 flex flex-col items-center justify-center h-full text-center px-4">
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight mb-4 text-shadow-lg">
          KSDAC Quarterly Reports
        </h1>
        <p className="max-w-2xl text-lg md:text-xl text-slate-300 dark:text-slate-300 mb-8">
          Effortlessly create, customize, and generate professional PowerPoint presentations and neat PDF documents for your Quarterly Report.
        </p>
        <button
          onClick={onStart}
          className="bg-sky-500 hover:bg-sky-600 text-white font-bold py-3 px-8 rounded-full text-lg transition duration-300 ease-in-out transform hover:scale-105"
        >
          Get Started
        </button>
      </div>
    </div>
  );
};

export default Homepage;