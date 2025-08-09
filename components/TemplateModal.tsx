import React, { useState, useEffect, useRef, useId } from 'react';
import Modal from './Modal';
import { MessageTemplate } from '../types';

interface TemplateModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (template: MessageTemplate) => void;
    template: MessageTemplate | null;
    addToast: (message: string, type?: 'success' | 'error' | 'info') => void;
    availableVariables: { name: string, value: string }[];
    existingCategories: string[];
}

function TemplateModal({ isOpen, onClose, onSave, template, availableVariables, existingCategories = [] }: TemplateModalProps) {
    const [formData, setFormData] = useState<Omit<MessageTemplate, 'id'>>({
        name: '',
        content: '',
        category: '',
    });
    const contentTextareaRef = useRef<HTMLTextAreaElement>(null);
    const nameId = useId();
    const categoryId = useId();
    const contentId = useId();
    const categoryListId = useId();

    useEffect(() => {
        if (isOpen) {
            if (template) {
                setFormData({
                    name: template.name,
                    content: template.content,
                    category: template.category,
                });
            } else {
                setFormData({
                    name: '',
                    content: '',
                    category: 'General',
                });
            }
        }
    }, [template, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleInsertVariable = (variable: string) => {
        const textarea = contentTextareaRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const text = textarea.value;
        const newText = text.substring(0, start) + variable + text.substring(end);

        setFormData(prev => ({ ...prev, content: newText }));

        setTimeout(() => {
            if (contentTextareaRef.current) {
                contentTextareaRef.current.focus();
                const newCursorPosition = start + variable.length;
                contentTextareaRef.current.setSelectionRange(newCursorPosition, newCursorPosition);
            }
        }, 0);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({
            id: template?.id || '',
            ...formData,
        });
    };

    const inputClasses = "mt-1 block w-full rounded-md border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm dark:bg-slate-700 dark:border-slate-600 dark:text-white";

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={template ? 'Edit Message Template' : 'Create Message Template'}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label htmlFor={nameId} className="block text-sm font-medium text-slate-700 dark:text-slate-300">Template Name</label>
                    <input type="text" name="name" id={nameId} value={formData.name} onChange={handleChange} required className={inputClasses} placeholder="e.g., Shipping Confirmation" />
                </div>
                <div>
                    <label htmlFor={categoryId} className="block text-sm font-medium text-slate-700 dark:text-slate-300">Category</label>
                    <input type="text" list={categoryListId} name="category" id={categoryId} value={formData.category} onChange={handleChange} required className={inputClasses} placeholder="e.g., Order Status" />
                     <datalist id={categoryListId}>
                        {existingCategories.map(cat => <option key={cat} value={cat} />)}
                    </datalist>
                </div>
                <div>
                    <label htmlFor={contentId} className="block text-sm font-medium text-slate-700 dark:text-slate-300">Template Content</label>
                    <textarea ref={contentTextareaRef} name="content" id={contentId} value={formData.content} onChange={handleChange} required rows={5} className={inputClasses} placeholder="Hello [CustomerName], your order [OrderID]..." />
                     <div className="mt-2">
                        <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Click to insert variable:</label>
                        <div className="flex flex-wrap gap-2 mt-1">
                            {availableVariables.length > 0 ? availableVariables.map((variable) => (
                                <button
                                    key={variable.name}
                                    type="button"
                                    onClick={() => handleInsertVariable(variable.value)}
                                    className="px-2 py-1 text-xs font-medium bg-slate-200 text-slate-700 rounded-full hover:bg-slate-300 dark:bg-slate-600 dark:text-slate-200 dark:hover:bg-slate-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 dark:focus:ring-offset-slate-800"
                                >
                                    {variable.name}
                                </button>
                            )) : <p className="text-xs text-slate-400 italic">No variables available. Add them via the Webhooks page.</p> }
                        </div>
                     </div>
                </div>
                <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-700 mt-6">
                     <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 border border-transparent rounded-md hover:bg-slate-200 dark:bg-slate-600 dark:text-slate-200 dark:hover:bg-slate-500">
                        Cancel
                    </button>
                    <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-md shadow-sm hover:bg-indigo-700">
                        Save Template
                    </button>
                </div>
            </form>
        </Modal>
    );
}

export default TemplateModal;