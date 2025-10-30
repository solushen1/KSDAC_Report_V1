import React from 'react';
import { BRANDING_OPTIONS, AI_VISUAL_STYLES, COLOR_THEMES, FRAME_STYLES } from '../constants';

interface SidebarProps {
  activeTheme: any;
  setActiveTheme: (theme: any) => void;
  activeStyle: string;
  setActiveStyle: (style: string) => void;
  activeFrame: any;
  setActiveFrame: (frame: any) => void;
  frameThickness: number;
  setFrameThickness: (thickness: number) => void;
  onApplyFrameToAll: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
    activeTheme, setActiveTheme, 
    activeStyle, setActiveStyle,
    activeFrame, setActiveFrame,
    frameThickness, setFrameThickness,
    onApplyFrameToAll
}) => {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Color Theme</h3>
        <select
            value={activeTheme.name}
            onChange={(e) => {
                const newTheme = COLOR_THEMES.find(t => t.name === e.target.value);
                if (newTheme) {
                    setActiveTheme(newTheme);
                }
            }}
            className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm rounded-md dark:bg-slate-800 dark:border-slate-600 dark:text-white"
        >
            {COLOR_THEMES.map(theme => (
                <option key={theme.name} value={theme.name}>
                    {theme.name}
                </option>
            ))}
        </select>
      </div>

      <div>
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Image Frame</h3>
          {activeFrame.id !== 'none' && (
              <button
                  onClick={onApplyFrameToAll}
                  className="text-xs font-semibold text-sky-600 hover:text-sky-800 dark:text-sky-400 dark:hover:text-sky-300 transition-colors"
                  title="Apply this frame style to all slides"
              >
                  Apply to All Slides
              </button>
          )}
        </div>
        <div className="grid grid-cols-4 gap-2">
            {FRAME_STYLES.map(frame => (
                <button
                    key={frame.id}
                    onClick={() => setActiveFrame(frame)}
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
              onChange={(e) => setFrameThickness(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 dark:bg-slate-600 rounded-lg appearance-none cursor-pointer"
            />
            <span className="text-sm font-medium text-slate-600 dark:text-slate-300 w-8 text-center">{frameThickness}</span>
          </div>
        </div>
      )}

      <div>
        <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">AI Visual Style</h3>
        <select
          value={activeStyle}
          onChange={(e) => setActiveStyle(e.target.value)}
          className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm rounded-md dark:bg-slate-800 dark:border-slate-600 dark:text-white"
        >
          {Object.entries(AI_VISUAL_STYLES).map(([category, styles]) => (
            <optgroup label={category} key={category}>
              {styles.map(style => (
                <option key={style.name} value={style.name}>
                  {style.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 px-1">
          {
            Object.values(AI_VISUAL_STYLES).flat().find(s => s.name === activeStyle)?.description
          }
        </p>
      </div>
      
      <div>
        <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Branding</h3>
        <select className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm rounded-md dark:bg-slate-800 dark:border-slate-600 dark:text-white">
            {Object.entries(BRANDING_OPTIONS).map(([category, items]) => (
                <optgroup label={category} key={category}>
                    {items.map(item => <option key={item}>{item}</option>)}
                </optgroup>
            ))}
        </select>
      </div>
    </div>
  );
};

export default Sidebar;