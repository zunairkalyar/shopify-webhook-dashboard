import React, { useState } from 'react';
import { IconChevronDown, IconChevronRight } from './Icons';

function JsonValue({ value }) {
    if (typeof value === 'string') {
        return <span className="text-green-600 dark:text-green-400">"{value}"</span>;
    }
    if (typeof value === 'number') {
        return <span className="text-blue-600 dark:text-blue-400">{value}</span>;
    }
    if (typeof value === 'boolean') {
        return <span className="text-purple-600 dark:text-purple-400">{String(value)}</span>;
    }
    if (value === null) {
        return <span className="text-slate-500">null</span>;
    }
    return null;
}

function JsonObject({ data }) {
    const [isOpen, setIsOpen] = useState(true);
    const keys = Object.keys(data);

    return (
        <div>
            <button onClick={() => setIsOpen(!isOpen)} className="flex items-center text-left w-full">
                {isOpen ? <IconChevronDown className="w-3 h-3 mr-1 flex-shrink-0" /> : <IconChevronRight className="w-3 h-3 mr-1 flex-shrink-0" />}
                <span className="text-slate-400">{isOpen ? '{' : '{...}'}</span>
            </button>
            {isOpen && (
                <div className="pl-4 border-l border-slate-200 dark:border-slate-700 ml-1.5">
                    {keys.map((key, index) => (
                        <div key={key}>
                            <span className="text-slate-800 dark:text-slate-200 font-semibold">"{key}"</span>
                            <span className="mx-1">:</span>
                            <JsonViewer data={data[key]} />
                            {index < keys.length - 1 && <span>,</span>}
                        </div>
                    ))}
                    <span className="text-slate-400">{'}'}</span>
                </div>
            )}
        </div>
    );
}

function JsonArray({ data }) {
    const [isOpen, setIsOpen] = useState(true);

    return (
        <div>
            <button onClick={() => setIsOpen(!isOpen)} className="flex items-center text-left w-full">
                {isOpen ? <IconChevronDown className="w-3 h-3 mr-1 flex-shrink-0" /> : <IconChevronRight className="w-3 h-3 mr-1 flex-shrink-0" />}
                <span className="text-slate-400">{isOpen ? '[' : `[...] (${data.length} items)`}</span>
            </button>
            {isOpen && (
                <div className="pl-4 border-l border-slate-200 dark:border-slate-700 ml-1.5">
                    {data.map((item, index) => (
                        <div key={index} className="flex">
                            <JsonViewer data={item} />
                            {index < data.length - 1 && <span>,</span>}
                        </div>
                    ))}
                    <span className="text-slate-400">{']'}</span>
                </div>
            )}
        </div>
    );
}

function JsonViewer({ data }) {
    if (data === null || typeof data !== 'object') {
        return <JsonValue value={data} />;
    }
    if (Array.isArray(data)) {
        return <JsonArray data={data} />;
    }
    return <JsonObject data={data} />;
}

export default JsonViewer;
