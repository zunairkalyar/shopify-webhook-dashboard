import React from 'react';
import { allPossibleWebhookVariables } from '../services/mockData';

interface WebhookVariableSelectorProps {
    selectedVariables: string[];
    onSelectionChange: (newSelection: string[]) => void;
}

const WebhookVariableSelector: React.FC<WebhookVariableSelectorProps> = ({ selectedVariables, onSelectionChange }) => {

    const handleVariableSelection = (variableValue: string) => {
        const newVars = selectedVariables.includes(variableValue)
            ? selectedVariables.filter(v => v !== variableValue)
            : [...selectedVariables, variableValue];
        onSelectionChange(newVars);
    };

    return (
        <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Data to Use in Messages</label>
            <p className="text-xs text-slate-500 dark:text-slate-400">Select the data fields you want to make available as variables in message templates.</p>
            <div className="mt-2 grid grid-cols-2 gap-2 p-3 border border-slate-300 dark:border-slate-600 rounded-md max-h-32 overflow-y-auto">
                {allPossibleWebhookVariables.map(variable => (
                    <label key={variable.value} className="flex items-center space-x-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={selectedVariables.includes(variable.value)}
                            onChange={() => handleVariableSelection(variable.value)}
                            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-500 dark:bg-slate-600 dark:checked:bg-indigo-500"
                        />
                        <span>{variable.name}</span>
                    </label>
                ))}
            </div>
        </div>
    );
};

export default WebhookVariableSelector;
