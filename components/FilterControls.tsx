import React, { useId } from 'react';
import { OrderStatus, MessageStatus } from '../types';

interface FilterControlsProps {
    onFilterChange: (filters: { status: string; date: string; messageStatus: string }) => void;
    filters: { status: string; date: string; messageStatus: string };
}

const FilterControls: React.FC<FilterControlsProps> = ({ onFilterChange, filters }) => {
    
    const handleInputChange = (field: keyof typeof filters, value: string) => {
        onFilterChange({ ...filters, [field]: value });
    };

    const handleReset = () => {
        onFilterChange({ status: '', date: '', messageStatus: '' });
    };

    const statusId = useId();
    const messageStatusId = useId();
    const dateId = useId();

    const commonSelectClasses = "w-full p-2 border border-slate-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 dark:bg-slate-700 dark:border-slate-600 dark:text-white";
    const commonInputClasses = "w-full p-2 border border-slate-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 dark:bg-slate-700 dark:border-slate-600 dark:text-white";
    
    return (
        <div className="p-4 mb-4 bg-white rounded-lg shadow-md dark:bg-slate-800">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div>
                    <label htmlFor={statusId} className="block text-sm font-medium text-slate-700 dark:text-slate-300">Order Status</label>
                    <select id={statusId} value={filters.status} onChange={e => handleInputChange('status', e.target.value)} className={commonSelectClasses}>
                        <option value="">All</option>
                        {Object.values(OrderStatus).map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                </div>
                <div>
                    <label htmlFor={messageStatusId} className="block text-sm font-medium text-slate-700 dark:text-slate-300">Message Status</label>
                    <select id={messageStatusId} value={filters.messageStatus} onChange={e => handleInputChange('messageStatus', e.target.value)} className={commonSelectClasses}>
                        <option value="">All</option>
                        {Object.values(MessageStatus).map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                </div>
                <div>
                    <label htmlFor={dateId} className="block text-sm font-medium text-slate-700 dark:text-slate-300">Date</label>
                    <input type="date" id={dateId} value={filters.date} onChange={e => handleInputChange('date', e.target.value)} className={commonInputClasses} />
                </div>
                <div className="flex items-end">
                    <button type="button" onClick={handleReset} className="w-full px-4 py-2 font-medium text-slate-700 bg-slate-200 rounded-md hover:bg-slate-300 dark:bg-slate-600 dark:text-slate-200 dark:hover:bg-slate-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-500">
                        Reset
                    </button>
                </div>
            </div>
        </div>
    );
};

export default FilterControls;