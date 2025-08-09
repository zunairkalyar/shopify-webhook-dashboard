
import React from 'react';
import { MessageTemplate } from '../types';
import { IconPencil, IconTrash } from './Icons';

interface TemplateRowProps {
  template: MessageTemplate;
  onEdit: (template: MessageTemplate) => void;
  onDelete: (id: string) => void;
}

const TemplateRow: React.FC<TemplateRowProps> = ({ template, onEdit, onDelete }) => {
  return (
    <tr className="bg-white border-b dark:bg-slate-800 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600">
      <td className="px-6 py-4 font-medium text-slate-900 dark:text-white">{template.name}</td>
      <td className="px-6 py-4">{template.category}</td>
      <td className="px-6 py-4 truncate max-w-md italic text-slate-500 dark:text-slate-400">"{template.content}"</td>
      <td className="px-6 py-4">
        <div className="flex items-center justify-center gap-4">
            <button onClick={() => onEdit(template)} className="flex items-center gap-1.5 text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300" title="Edit Template">
                <IconPencil className="w-4 h-4"/>
                <span>Edit</span>
            </button>
            <button onClick={() => onDelete(template.id)} className="flex items-center gap-1.5 text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300" title="Delete Template">
                <IconTrash className="w-4 h-4"/>
                <span>Delete</span>
            </button>
        </div>
      </td>
    </tr>
  );
};

export default TemplateRow;
