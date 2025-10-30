import React from 'react';
import { Section, FieldType, Field } from '../types';
import FieldComponent from './FieldComponent';
import { PlusIcon, TrashIcon, CloneIcon } from './icons/EditorIcons';

interface SectionProps {
  section: Section;
  isEditing: boolean;
  isOpen: boolean;
  onToggle: () => void;
  onUpdateField: (sectionId: string, fieldId: string, value: any) => void;
  onUpdateFieldLabel: (sectionId: string, fieldId: string, label: string) => void;
  onUpdateFieldNotes: (sectionId: string, fieldId: string, notes: string) => void;
  onUpdateSectionTitle: (sectionId: string, title: string) => void;
  onAddField: (sectionId: string, fieldType: FieldType) => void;
  onRemoveField: (sectionId: string, fieldId: string) => void;
  onCloneSection: (sectionId: string) => void;
  onRemoveSection: (sectionId: string) => void;
}

const ChevronIcon: React.FC<{ isOpen: boolean }> = ({ isOpen }) => (
    <svg className={`w-5 h-5 text-slate-500 transform transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
);


const SectionComponent: React.FC<SectionProps> = ({ 
    section, isEditing, isOpen, onToggle, onUpdateField, onUpdateFieldLabel, onUpdateFieldNotes, onUpdateSectionTitle, onAddField, onRemoveField, onCloneSection, onRemoveSection 
}) => {
    
    const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        onUpdateSectionTitle(section.id, e.target.value);
    }

    const renderTableContent = (fields: Field[], headers: string[], sectionId: string) => {
        const financialHeaders = ['Item', 'Approved Budget (GHS)', 'Actual Expenditure (GHS)', 'Balance (GHS)', 'Notes'];
        const pmFinancialHeaders = ['Item', 'Collected', 'Used', 'Balance', 'Notes'];
        const apmFinancialHeaders = ['Item', 'Collected', 'Used', 'Balance', 'Notes'];

        const isFinancial = JSON.stringify(headers) === JSON.stringify(financialHeaders);
        const isPmFinancial = JSON.stringify(headers) === JSON.stringify(pmFinancialHeaders);
        const isApmFinancial = JSON.stringify(headers) === JSON.stringify(apmFinancialHeaders);
        
        const isAnyFinancial = isFinancial || isPmFinancial || isApmFinancial;
        
        const mainFields = fields.filter(f => f.type !== FieldType.PHOTOS);

        return (
            <>
                <div className="space-y-6">
                    {mainFields.map(field => {
                        const photoField = fields.find(f => f.id === `${field.id}-photos`);
                        return (
                            <div key={field.id} className="p-4 border dark:border-slate-700 rounded-lg bg-white dark:bg-slate-700/30 shadow-sm relative group">
                                {isEditing ? (
                                    <input 
                                        type="text" 
                                        value={field.label} 
                                        onChange={(e) => onUpdateFieldLabel(sectionId, field.id, e.target.value)}
                                        className="w-full p-2 border dark:border-slate-600 rounded bg-slate-50 dark:bg-slate-600 font-semibold mb-4 text-slate-800 dark:text-slate-100"
                                    />
                                ) : (
                                    <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-4">{field.label}</h4>
                                )}
                                
                                <div className="space-y-4">
                                    {isAnyFinancial ? (
                                        <>
                                            <FieldComponent 
                                                field={{...field, label: headers[1]}} 
                                                onUpdate={(id, val) => onUpdateField(sectionId, id, val)} 
                                                isEditing={isEditing} 
                                                onRemove={() => {}} 
                                                onUpdateLabel={() => {}}
                                            />
                                            {(field.notes || '').split(',').map((note, index) => {
                                                if (index < headers.length - 2) {
                                                    const virtualField: Field = {
                                                        id: `${field.id}-note-${index}`,
                                                        label: headers[index + 2],
                                                        type: headers[index + 2].toLowerCase() === 'notes' ? FieldType.TEXTAREA : FieldType.TEXT,
                                                        value: note,
                                                    };
                                                    return (
                                                        <FieldComponent 
                                                            key={index}
                                                            field={virtualField}
                                                            isEditing={isEditing}
                                                            onUpdate={(_id, val) => {
                                                                const newNotes = (field.notes || '').split(',');
                                                                while (newNotes.length <= index) { newNotes.push(''); }
                                                                newNotes[index] = val as string;
                                                                onUpdateFieldNotes(sectionId, field.id, newNotes.join(','));
                                                            }}
                                                            onRemove={() => {}} 
                                                            onUpdateLabel={() => {}}
                                                        />
                                                    );
                                                }
                                                return null;
                                            })}
                                        </>
                                    ) : (
                                        <>
                                            <FieldComponent 
                                                field={{...field, label: headers[1]}} 
                                                onUpdate={(id, val) => onUpdateField(sectionId, id, val)} 
                                                isEditing={isEditing} 
                                                onRemove={() => {}}
                                                onUpdateLabel={() => {}}
                                            />
                                            {headers.length > 2 && (
                                                <FieldComponent 
                                                    field={{
                                                        id: `${field.id}-notes`,
                                                        label: headers[2],
                                                        type: FieldType.TEXTAREA,
                                                        value: field.notes || '',
                                                    }}
                                                    onUpdate={(_id, val) => onUpdateFieldNotes(sectionId, field.id, val as string)}
                                                    isEditing={isEditing} 
                                                    onRemove={() => {}}
                                                    onUpdateLabel={() => {}}
                                                />
                                            )}
                                        </>
                                    )}
                                </div>
                                {photoField && (
                                    <div className="mt-4">
                                        <FieldComponent 
                                            field={photoField} 
                                            onUpdate={(id, val) => onUpdateField(sectionId, id, val)} 
                                            isEditing={isEditing} 
                                            onRemove={() => {}}
                                            onUpdateLabel={() => {}}
                                        />
                                    </div>
                                )}
                                 {isEditing && (
                                    <button onClick={() => onRemoveField(sectionId, field.id)} className="absolute top-2 right-2 text-red-500 hover:text-red-700 p-1 rounded-full hover:bg-red-100 dark:hover:bg-red-900/50">
                                        <TrashIcon />
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>
                 {isEditing && (
                    <div className="mt-4 flex justify-start">
                        <button
                            onClick={() => onAddField(sectionId, isAnyFinancial ? FieldType.NUMBER : FieldType.TEXT)}
                            className="flex items-center space-x-2 bg-slate-200 text-slate-800 hover:bg-slate-300 dark:bg-slate-600 dark:text-slate-200 dark:hover:bg-slate-500 font-semibold py-2 px-4 rounded-lg transition-colors text-sm"
                            >
                            <PlusIcon />
                            <span>Add Item</span>
                        </button>
                    </div>
                )}
            </>
        );
    }
    
    const renderSimpleContent = (fields: Field[], sectionId: string) => {
        const fieldsWithPhotos = [];
        const processedFieldIds = new Set();

        for (const field of fields) {
            if (processedFieldIds.has(field.id)) continue;

            if (field.type !== FieldType.PHOTOS) {
                const photoField = fields.find(f => f.id === `${field.id}-photos`);
                fieldsWithPhotos.push(
                    <div key={field.id} className="space-y-4">
                        <FieldComponent
                            field={field}
                            isEditing={isEditing}
                            onUpdate={(fieldId, value) => onUpdateField(sectionId, fieldId, value)}
                            onUpdateLabel={(fieldId, label) => onUpdateFieldLabel(sectionId, fieldId, label)}
                            onRemove={() => onRemoveField(sectionId, field.id)}
                        />
                        {photoField && (
                             <div className="pl-4 border-l-2 border-slate-200 dark:border-slate-700">
                                <FieldComponent
                                    field={photoField}
                                    isEditing={isEditing}
                                    onUpdate={(fieldId, value) => onUpdateField(sectionId, fieldId, value)}
                                    onUpdateLabel={() => {}}
                                    onRemove={() => {}}
                                />
                             </div>
                        )}
                    </div>
                );
                processedFieldIds.add(field.id);
                if (photoField) {
                    processedFieldIds.add(photoField.id);
                }
            } else {
                 fieldsWithPhotos.push(
                    <FieldComponent
                        key={field.id}
                        field={field}
                        isEditing={isEditing}
                        onUpdate={(fieldId, value) => onUpdateField(sectionId, fieldId, value)}
                        onUpdateLabel={(fieldId, label) => onUpdateFieldLabel(sectionId, fieldId, label)}
                        onRemove={() => onRemoveField(sectionId, field.id)}
                    />
                 );
                 processedFieldIds.add(field.id);
            }
        }

        return (
             <>
                <div className="space-y-6">
                    {fieldsWithPhotos}
                </div>
                {isEditing && (
                    <div className="border-t dark:border-slate-700 mt-4 pt-3 flex items-center space-x-2">
                        <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Add Field:</span>
                         <button onClick={() => onAddField(sectionId, FieldType.TEXT)} className="text-xs bg-gray-200 hover:bg-gray-300 dark:bg-slate-600 dark:hover:bg-slate-500 text-gray-800 dark:text-gray-200 font-semibold py-1 px-2 rounded">Text</button>
                         <button onClick={() => onAddField(sectionId, FieldType.TEXTAREA)} className="text-xs bg-gray-200 hover:bg-gray-300 dark:bg-slate-600 dark:hover:bg-slate-500 text-gray-800 dark:text-gray-200 font-semibold py-1 px-2 rounded">Text Area</button>
                         <button onClick={() => onAddField(sectionId, FieldType.NUMBER)} className="text-xs bg-gray-200 hover:bg-gray-300 dark:bg-slate-600 dark:hover:bg-slate-500 text-gray-800 dark:text-gray-200 font-semibold py-1 px-2 rounded">Number</button>
                         <button onClick={() => onAddField(sectionId, FieldType.PHOTOS)} className="text-xs bg-gray-200 hover:bg-gray-300 dark:bg-slate-600 dark:hover:bg-slate-500 text-gray-800 dark:text-gray-200 font-semibold py-1 px-2 rounded">Photos</button>
                    </div>
                )}
            </>
        );
    }

    const renderContent = () => {
        const hasSubheaders = section.fields.some(f => f.type === FieldType.SUBHEADER);

        if (hasSubheaders) {
            const chunks: { subheaderField: Field, fields: Field[] }[] = [];
            let currentChunk: { subheaderField: Field | null, fields: Field[] } = { subheaderField: null, fields: [] };
        
            section.fields.forEach(field => {
                if (field.type === FieldType.SUBHEADER) {
                    if (currentChunk.subheaderField) {
                        chunks.push(currentChunk as { subheaderField: Field, fields: Field[] });
                    }
                    currentChunk = { subheaderField: field, fields: [] };
                } else if (currentChunk.subheaderField) { // Only add fields that belong to a subheader
                    currentChunk.fields.push(field);
                }
            });
            if (currentChunk.subheaderField) {
                chunks.push(currentChunk as { subheaderField: Field, fields: Field[] });
            }
        
            return (
                <div className="space-y-8">
                    {chunks.map(chunk => {
                        const subheader = chunk.subheaderField;
                        const content = subheader.isTable
                            ? renderTableContent(chunk.fields, subheader.columns || [], section.id)
                            : renderSimpleContent(chunk.fields, section.id);
                        
                        return (
                            <div key={subheader.id}>
                                <h4 className="text-md font-bold text-slate-700 dark:text-slate-300 border-b-2 border-slate-200 dark:border-slate-600 pb-2 mb-4">{subheader.label}</h4>
                                {content}
                            </div>
                        );
                    })}
                </div>
            );
        }

        if (section.isTable) {
            return renderTableContent(section.fields, section.columns || [], section.id);
        }
        
        return renderSimpleContent(section.fields, section.id);
    }
    
    return (
        <div className="border dark:border-slate-700 rounded-lg bg-slate-50/50 dark:bg-slate-800/50">
            <div 
                className="p-4 flex justify-between items-center cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                onClick={onToggle}
            >
                {isEditing ? (
                     <div className="flex items-center flex-grow mr-4">
                        <input 
                            type="text" 
                            value={section.title} 
                            onChange={handleTitleChange} 
                            onClick={(e) => e.stopPropagation()}
                            className="text-lg font-semibold text-slate-700 dark:text-slate-200 border-b-2 border-transparent focus:outline-none focus:border-sky-500 flex-grow bg-transparent" 
                        />
                        <div className="flex space-x-1 ml-4 flex-shrink-0">
                            <button onClick={(e) => { e.stopPropagation(); onCloneSection(section.id); }} className="p-1 text-sky-500 hover:bg-sky-100 dark:hover:bg-sky-900/50 rounded-full" title="Clone Section">
                                <CloneIcon />
                            </button>
                            <button onClick={(e) => { e.stopPropagation(); onRemoveSection(section.id); }} className="p-1 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-full" title="Remove Section">
                                <TrashIcon />
                            </button>
                        </div>
                     </div>
                ) : (
                    <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mr-4">{section.title}</h3>
                )}
                <ChevronIcon isOpen={isOpen} />
            </div>
            
            {isOpen && (
                <div className="p-4 border-t border-slate-200 dark:border-slate-700">
                    {renderContent()}
                </div>
            )}
        </div>
    );
};

export default SectionComponent;