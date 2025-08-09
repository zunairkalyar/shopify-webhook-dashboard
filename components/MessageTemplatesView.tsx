
import React from 'react';
import { MessageTemplate } from '../types';
import TemplateRow from './TemplateRow';
import { IconEnvelope } from './Icons';

interface MessageTemplatesViewProps {
  templates: MessageTemplate[];
  onCreate: () => void;
  onEdit: (template: MessageTemplate) => void;
  onDelete: (templateId: string) => void;
}

const MessageTemplatesView: React.FC<MessageTemplatesViewProps> = ({ templates, onCreate, onEdit, onDelete }) => {
  return (
    <div className="bg-white dark:bg-slate-800 shadow-md rounded-lg">
        <div className="p-4 sm:p-6 border-b border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Message Templates</h2>
                <button 
                    onClick={onCreate}
                    className="px-4 py-2 text-sm font-semibold text-white bg-green-500 rounded-md hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 dark:focus:ring-offset-slate-800"
                >
                    Create Template
                </button>
            </div>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Manage reusable message templates for your automated communications.
            </p>
        </div>
        <div className="overflow-x-auto">
            <table className="min-w-full text-sm text-left text-slate-500 dark:text-slate-400">
                <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700 dark:text-slate-300">
                    <tr>
                        <th scope="col" className="px-6 py-3">Template Name</th>
                        <th scope="col" className="px-6 py-3">Category</th>
                        <th scope="col" className="px-6 py-3">Content Snippet</th>
                        <th scope="col" className="px-6 py-3 text-center">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {templates.length > 0 ? (
                        templates.map((template) => (
                            <TemplateRow 
                                key={template.id} 
                                template={template} 
                                onEdit={onEdit}
                                onDelete={onDelete}
                            />
                        ))
                    ) : (
                        <tr>
                            <td colSpan={4} className="px-6 py-16 text-center text-slate-500 dark:text-slate-400">
                                <div className="flex flex-col items-center justify-center">
                                    <IconEnvelope className="w-12 h-12 text-slate-400" />
                                    <h3 className="mt-2 text-lg font-medium text-slate-800 dark:text-slate-300">No Templates Found</h3>
                                    <p className="mt-1 text-sm">Get started by creating your first message template.</p>
                                    <button 
                                        onClick={onCreate}
                                        className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-green-500 rounded-md hover:bg-green-600"
                                    >
                                        Create Template
                                    </button>
                                </div>
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    </div>
  );
};

export default MessageTemplatesView;
