import React from 'react';
import { MessageStatus } from '../types';

interface MessageHistoryItem {
    template: string;
    status: MessageStatus;
    timestamp: string;
    error?: string;
}

interface EditMessageHistoryProps {
    history: MessageHistoryItem[];
}

const getStatusBadgeClass = (status: MessageStatus) => {
    switch(status) {
        case MessageStatus.Sent:
            return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
        case MessageStatus.Failed:
            return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
        default:
            return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
    }
};

const EditMessageHistory: React.FC<EditMessageHistoryProps> = ({ history }) => {
    return (
        <div>
            <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Message History</h4>
            <div className="max-h-32 overflow-y-auto space-y-2 p-2 bg-slate-50 dark:bg-slate-700/50 rounded-md">
                {history.length > 0 ? history.map((item, index) => (
                    <div key={index} className="text-xs p-2 rounded bg-white dark:bg-slate-600 shadow-sm">
                        <div className="flex justify-between items-center">
                            <span className="font-semibold text-slate-800 dark:text-white">{item.template}</span>
                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(item.status)}`}>{item.status}</span>
                        </div>
                        <div className="text-slate-500 dark:text-slate-400">{new Date(item.timestamp).toLocaleString()}</div>
                        {item.error && <div className="text-red-500">Error: {item.error}</div>}
                    </div>
                )) : <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-4">No message history.</p>}
            </div>
        </div>
    );
};

export default EditMessageHistory;
