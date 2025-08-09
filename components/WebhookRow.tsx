import React, { useState } from 'react';
import { Webhook, WebhookStatus } from '../types';
import { IconPencil, IconTrash, IconBolt, IconClipboard, IconCheck } from './Icons';

interface WebhookRowProps {
  webhook: Webhook;
  index: number;
  onEdit: (webhook: Webhook) => void;
  onDelete: (id: string) => void;
  onTest: (webhook: Webhook) => void;
}

const WebhookRow: React.FC<WebhookRowProps> = ({ webhook, index, onEdit, onDelete, onTest }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = (textToCopy: string) => {
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
    
  return (
    <tr className="bg-white border-b dark:bg-slate-800 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600">
      <td className="px-6 py-4 font-medium text-slate-900 dark:text-white">{index}</td>
      <td className="px-6 py-4 font-medium text-slate-900 dark:text-white">{webhook.name}</td>
      <td className="px-6 py-4 truncate max-w-xs">{webhook.url}</td>
      <td className="px-6 py-4 truncate max-w-xs">{webhook.message}</td>
      <td className="px-6 py-4">
        <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${webhook.status === WebhookStatus.Active 
          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' 
          : 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300'}`
        }>
          {webhook.status}
        </span>
      </td>
      <td className="px-6 py-4">
        <div className="flex items-center justify-center gap-2">
            <button
                onClick={() => handleCopy(webhook.url)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white rounded-md transition-colors ${copied ? 'bg-green-500' : 'bg-slate-500 hover:bg-slate-600'}`}
                title="Copy Webhook URL"
            >
                {copied ? <IconCheck className="w-3 h-3" /> : <IconClipboard className="w-3 h-3" />}
                <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
             <button onClick={() => onTest(webhook)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-yellow-500 rounded-md hover:bg-yellow-600" title="Test Webhook">
                <IconBolt className="w-3 h-3"/>
                <span>Test</span>
            </button>
            <button onClick={() => onEdit(webhook)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-500 rounded-md hover:bg-indigo-600" title="Edit Webhook">
                <IconPencil className="w-3 h-3"/>
                <span>Edit</span>
            </button>
            <button onClick={() => onDelete(webhook.id)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-red-500 rounded-md hover:bg-red-600" title="Delete Webhook">
                <IconTrash className="w-3 h-3"/>
                <span>Delete</span>
            </button>
        </div>
      </td>
    </tr>
  );
};

export default WebhookRow;
