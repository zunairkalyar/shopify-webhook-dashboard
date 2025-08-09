import React, { useState, useEffect, useId } from 'react';
import { Order, MessageTemplate } from '../types';
import { generateMessage, suggestReply } from '../services/geminiService';
import Modal from './Modal';
import SkeletonLoader from './SkeletonLoader';
import { IconBolt } from './Icons';
import EditMessageHistory from './EditMessageHistory';

interface EditMessageModalProps {
    order: Order | null;
    onClose: () => void;
    onSendMessage: (orderId: string, message: string) => void;
    addToast: (message: string, type?: 'success' | 'error' | 'info') => void;
    templates: MessageTemplate[];
}

const EditMessageModal: React.FC<EditMessageModalProps> = ({ order, onClose, onSendMessage, addToast, templates }) => {
    const [messageContent, setMessageContent] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [isSuggesting, setIsSuggesting] = useState(false);
    const [selectedTemplate, setSelectedTemplate] = useState('');
    const [aiMessage, setAiMessage] = useState('');

    const templateSelectId = useId();
    const messageContentId = useId();

    const replacePlaceholders = (content: string, orderData: Order): string => {
        return content
            .replace(/\[CustomerName\]/g, orderData.customer.name)
            .replace(/\[OrderID\]/g, orderData.id)
            .replace(/\[TrackingNumber\]/g, orderData.trackingNumber || 'N/A')
            .replace(/\[TrackingURL\]/g, orderData.trackingNumber ? `https://www.tcsexpress.com/track/${orderData.trackingNumber}` : 'N/A')
            .replace(/\[OrderTotal\]/g, 'N/A')
            .replace(/\[ShopName\]/g, 'Order Alert')
            .replace(/\[ProductName\]/g, 'your items');
    };

    const handleApplyTemplate = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const templateId = e.target.value;
        setSelectedTemplate(templateId);
        if (templateId && order) {
            const template = templates.find(t => t.id === templateId);
            if (template) {
                setMessageContent(replacePlaceholders(template.content, order));
            }
        }
    };

    useEffect(() => {
        if (order) {
            const template = `Hello ${order.customer.name}, your order ${order.id} has been ${order.status.toLowerCase()}. Thank you for shopping with us!`;
            setMessageContent(template);
            setSelectedTemplate('');
            setAiMessage('');
        } else {
            setMessageContent('');
        }
    }, [order]);

    const handleGenerateAiMessage = async () => {
        if (!order) return;
        setIsGenerating(true);
        setSelectedTemplate('');
        setAiMessage('');
        try {
            const friendlyMessage = await generateMessage(order.customer.name, order.id, order.status);
            const fullMessage = `Hello ${order.customer.name}, ${friendlyMessage}`;
            setMessageContent(fullMessage);
            setAiMessage('AI-generated message has been populated.');
        } catch (error) {
            console.error("Failed to generate message with AI:", error);
            addToast("AI message generation failed.", 'error');
            setMessageContent("Sorry, couldn't generate a message at this time. Please try again.");
        } finally {
            setIsGenerating(false);
        }
    };

    const handleSuggestReply = async () => {
        if (!order) return;
        setIsSuggesting(true);
        setSelectedTemplate('');
        setAiMessage('');
        try {
            const suggested = await suggestReply(order);
            const fullMessage = `Hi ${order.customer.name}, ${suggested}`;
            setMessageContent(fullMessage);
            setAiMessage('AI-suggested reply has been populated.');
        } catch(e) {
            addToast("AI reply suggestion failed.", 'error');
        } finally {
            setIsSuggesting(false);
        }
    }

    const handleSendMessage = () => {
        if (!order) return;
        onSendMessage(order.id, messageContent);
        onClose();
    };

    if (!order) {
        return null;
    }

    return (
        <Modal isOpen={!!order} onClose={onClose} title={`Message for Order #${order.id}`}>
            <div className="space-y-4">
                <EditMessageHistory history={order.messageHistory} />
                
                <div>
                    <label htmlFor={templateSelectId} className="block text-sm font-medium text-slate-700 dark:text-slate-300">Apply a Template</label>
                    <select
                        id={templateSelectId}
                        value={selectedTemplate}
                        onChange={handleApplyTemplate}
                        className="mt-1 block w-full rounded-md border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                    >
                        <option value="">-- Select a template --</option>
                        {templates.map(template => (
                            <option key={template.id} value={template.id}>{template.name}</option>
                        ))}
                    </select>
                </div>

                 <div>
                    <label htmlFor={messageContentId} className="block text-sm font-medium text-slate-700 dark:text-slate-300">New Message</label>
                    {(isGenerating || isSuggesting) ? (
                        <div className="mt-1">
                            <SkeletonLoader className="h-[104px] w-full" />
                        </div>
                    ) : (
                        <textarea
                            id={messageContentId}
                            rows={5}
                            className="mt-1 block w-full rounded-md border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                            value={messageContent}
                            onChange={(e) => setMessageContent(e.target.value)}
                        />
                    )}
                    <div role="status" aria-live="polite" className="sr-only">{aiMessage}</div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                    <button
                        type="button"
                        onClick={handleGenerateAiMessage}
                        disabled={isGenerating || isSuggesting}
                        className="inline-flex items-center justify-center w-full px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-md shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400 disabled:cursor-not-allowed"
                    >
                        <IconBolt className="w-4 h-4 mr-2"/>
                        {isGenerating ? 'Generating...' : 'Generate with AI'}
                    </button>
                    <button
                        type="button"
                        onClick={handleSuggestReply}
                        disabled={isGenerating || isSuggesting}
                        className="inline-flex items-center justify-center w-full px-4 py-2 text-sm font-medium text-indigo-700 bg-indigo-100 border border-transparent rounded-md shadow-sm hover:bg-indigo-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-100/50 disabled:text-indigo-400 disabled:cursor-not-allowed dark:bg-indigo-500/20 dark:text-indigo-300 dark:hover:bg-indigo-500/30"
                    >
                       <IconBolt className="w-4 h-4 mr-2"/>
                        {isSuggesting ? 'Thinking...' : 'Suggest Reply with AI'}
                    </button>
                </div>
            </div>
            <div className="flex justify-end gap-2 pt-4 mt-4 border-t border-slate-200 dark:border-slate-700">
                <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 border border-transparent rounded-md hover:bg-slate-200 dark:bg-slate-600 dark:text-slate-200 dark:hover:bg-slate-500">
                    Cancel
                </button>
                <button
                    type="button"
                    onClick={handleSendMessage}
                    className="inline-flex justify-center px-4 py-2 text-sm font-medium text-white bg-green-600 border border-transparent rounded-md shadow-sm hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                >
                    Send Message
                </button>
            </div>
        </Modal>
    );
};

export default EditMessageModal;