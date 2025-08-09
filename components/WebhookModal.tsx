import React, { useState, useEffect, useRef, useId } from 'react';
import Modal from './Modal';
import { Webhook, WebhookStatus } from '../types';
import { generateWebhookTemplate } from '../services/geminiService';
import SkeletonLoader from './SkeletonLoader';
import WebhookVariableSelector from './WebhookVariableSelector';
import { allPossibleWebhookVariables } from '../services/mockData';

interface WebhookModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (webhook: Webhook) => void;
    webhook: Webhook | null;
    addToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}


function WebhookModal({ isOpen, onClose, onSave, webhook, addToast }: WebhookModalProps) {
    const [formData, setFormData] = useState<Omit<Webhook, 'id'>>({
        name: '',
        url: '',
        message: '',
        status: WebhookStatus.Active,
        availableVariables: [],
    });
    const [isGenerating, setIsGenerating] = useState(false);
    const messageTextareaRef = useRef<HTMLTextAreaElement>(null);
    
    const nameId = useId();
    const urlId = useId();
    const messageId = useId();
    const statusId = useId();

    useEffect(() => {
        if (isOpen) {
            if (webhook) {
                setFormData({
                    name: webhook.name,
                    url: webhook.url,
                    message: webhook.message,
                    status: webhook.status,
                    availableVariables: webhook.availableVariables || [],
                });
            } else {
                setFormData({ name: '', url: '', message: '', status: WebhookStatus.Active, availableVariables: [] });
            }
        }
    }, [webhook, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleGenerateAiTemplate = async () => {
        if (!formData.name) {
            addToast("Please provide a webhook name first.", 'error');
            return;
        }
        setIsGenerating(true);
        try {
            const template = await generateWebhookTemplate(formData.name);
            setFormData(prev => ({ ...prev, message: template }));
        } catch (error) {
            addToast("Failed to generate AI template.", 'error');
            console.error(error);
        } finally {
            setIsGenerating(false);
        }
    };

    const handleInsertVariable = (variable: string) => {
        const textarea = messageTextareaRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const text = textarea.value;
        const newText = text.substring(0, start) + variable + text.substring(end);

        setFormData(prev => ({ ...prev, message: newText }));

        setTimeout(() => {
            if (messageTextareaRef.current) {
                messageTextareaRef.current.focus();
                const newCursorPosition = start + variable.length;
                messageTextareaRef.current.setSelectionRange(newCursorPosition, newCursorPosition);
            }
        }, 0);
    };


    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({ id: webhook?.id || '', ...formData });
    };

    const inputClasses = "mt-1 block w-full rounded-md border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm dark:bg-slate-700 dark:border-slate-600 dark:text-white";
    
    const variablesForPills = allPossibleWebhookVariables.filter(v => (formData.availableVariables || []).includes(v.value));

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={webhook ? 'Edit Webhook' : 'Create Webhook'}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label htmlFor={nameId} className="block text-sm font-medium text-slate-700 dark:text-slate-300">Webhook Name</label>
                    <input type="text" name="name" id={nameId} value={formData.name} onChange={handleChange} required className={inputClasses} placeholder="e.g., Order Fulfillment" />
                </div>
                <div>
                    <label htmlFor={urlId} className="block text-sm font-medium text-slate-700 dark:text-slate-300">Webhook URL</label>
                    <input type="url" name="url" id={urlId} value={formData.url} onChange={handleChange} required className={inputClasses} placeholder="https://api.example.com/hook" />
                </div>
                
                <WebhookVariableSelector 
                    selectedVariables={formData.availableVariables}
                    onSelectionChange={(newVars) => setFormData(prev => ({ ...prev, availableVariables: newVars }))}
                />

                <div>
                    <div className="flex justify-between items-center">
                      <label htmlFor={messageId} className="block text-sm font-medium text-slate-700 dark:text-slate-300">Message Template</label>
                      <button type="button" onClick={handleGenerateAiTemplate} disabled={isGenerating || !formData.name} className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline disabled:opacity-50 disabled:cursor-not-allowed">
                        {isGenerating ? 'Generating...' : '✨ Generate with AI'}
                      </button>
                    </div>
                     {isGenerating ? <div className="mt-1"><SkeletonLoader className="h-[88px] w-full" /></div>
                     : (
                        <textarea ref={messageTextareaRef} name="message" id={messageId} value={formData.message} onChange={handleChange} required rows={4} className={inputClasses} placeholder="Hello [CustomerName], your order [OrderID]..." />
                     )}
                     <div className="mt-2">
                        <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Click to insert selected variable:</label>
                        <div className="flex flex-wrap gap-2 mt-1">
                            {variablesForPills.length > 0 ? variablesForPills.map((variable) => (
                                <button key={variable.name} type="button" onClick={() => handleInsertVariable(variable.value)} className="px-2 py-1 text-xs font-medium bg-slate-200 text-slate-700 rounded-full hover:bg-slate-300 dark:bg-slate-600 dark:text-slate-200 dark:hover:bg-slate-500">
                                    {variable.name}
                                </button>
                            )) : <p className="text-xs text-slate-400 italic">No variables selected above.</p>}
                        </div>
                     </div>
                </div>

                <div>
                    <label htmlFor={statusId} className="block text-sm font-medium text-slate-700 dark:text-slate-300">Status</label>
                    <select name="status" id={statusId} value={formData.status} onChange={handleChange} className={inputClasses}>
                        <option value={WebhookStatus.Active}>Active</option>
                        <option value={WebhookStatus.Inactive}>Inactive</option>
                    </select>
                </div>
                <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-700 mt-6">
                     <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 border border-transparent rounded-md hover:bg-slate-200 dark:bg-slate-600 dark:text-slate-200 dark:hover:bg-slate-500">
                        Cancel
                    </button>
                    <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-md shadow-sm hover:bg-indigo-700">
                        Save Webhook
                    </button>
                </div>
            </form>
        </Modal>
    );
}

export default WebhookModal;