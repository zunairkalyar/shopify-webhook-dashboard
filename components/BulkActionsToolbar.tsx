import React from 'react';
import { IconArrowPath, IconXMark } from './Icons';

interface BulkActionsToolbarProps {
    selectedCount: number;
    onClear: () => void;
    onBulkResend: () => void;
}

const BulkActionsToolbar: React.FC<BulkActionsToolbarProps> = ({ selectedCount, onClear, onBulkResend }) => {
    if (selectedCount === 0) {
        return null;
    }

    return (
        <div 
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-full max-w-md"
            role="toolbar"
            aria-label="Bulk actions"
        >
            <div className="flex items-center justify-between gap-4 p-3 bg-white dark:bg-slate-800 rounded-lg shadow-2xl ring-1 ring-black/5 dark:ring-white/10">
                <div className="flex items-center gap-3">
                     <button 
                        onClick={onClear} 
                        className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700"
                        aria-label="Clear selection"
                    >
                       <IconXMark className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                    </button>
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">{selectedCount}</span> selected
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button 
                        onClick={onBulkResend}
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-green-500 rounded-md hover:bg-green-600"
                    >
                        <IconArrowPath className="w-4 h-4" />
                        Resend
                    </button>
                </div>
            </div>
        </div>
    );
};

export default BulkActionsToolbar;