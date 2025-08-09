import React, { useState, useMemo } from 'react';
import { LogEntry } from '../types';
import Modal from './Modal';
import JsonViewer from './JsonViewer';
import { IconInfoCircle, IconBolt } from './Icons';
import { analyzeLogs } from '../services/geminiService';
import SkeletonLoader from './SkeletonLoader';

interface LogsModalProps {
    isOpen: boolean;
    onClose: () => void;
    logs: LogEntry[];
    addToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

type LogLevelFilter = 'all' | 'info' | 'warn' | 'error';

const getLevelColor = (level: LogEntry['level']) => {
    switch (level) {
        case 'error': return 'border-red-500 bg-red-50 dark:bg-red-900/20';
        case 'warn': return 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20';
        case 'info':
        default: return 'border-blue-500 bg-blue-50 dark:bg-blue-900/20';
    }
};

const LogItem: React.FC<{ log: LogEntry }> = ({ log }) => {
    const [isExpanded, setIsExpanded] = useState(false);

    return (
        <div className={`p-3 border-l-4 ${getLevelColor(log.level)} mb-2 rounded-r-md`}>
            <div className="flex items-center justify-between">
                <div className="flex-1 text-sm">
                    <span className="font-semibold text-slate-500 dark:text-slate-400">{new Date(log.timestamp).toLocaleString()}:</span>
                    <span className={`ml-2 text-slate-800 dark:text-slate-200`}>{log.message}</span>
                </div>
                {log.details && (
                    <button onClick={() => setIsExpanded(!isExpanded)} className="ml-2 text-xs text-indigo-500 dark:text-indigo-400 hover:underline flex-shrink-0">
                        {isExpanded ? 'Hide Details' : 'View Details'}
                    </button>
                )}
            </div>
            {isExpanded && log.details && (
                 <div className="mt-2 p-2 text-xs bg-slate-100 dark:bg-slate-900/50 rounded overflow-auto">
                    <JsonViewer data={log.details} />
                </div>
            )}
        </div>
    );
};


const LogsModal: React.FC<LogsModalProps> = ({ isOpen, onClose, logs, addToast }) => {
    const [filter, setFilter] = useState<LogLevelFilter>('all');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysisResult, setAnalysisResult] = useState('');

    const filteredLogs = useMemo(() => {
        if (filter === 'all') {
            return logs;
        }
        return logs.filter(log => log.level === filter);
    }, [logs, filter]);

    const handleAnalyze = async () => {
        setIsAnalyzing(true);
        setAnalysisResult('');
        try {
            const result = await analyzeLogs(filteredLogs);
            setAnalysisResult(result);
        } catch(e) {
            addToast('AI analysis failed. Please try again later.', 'error');
        } finally {
            setIsAnalyzing(false);
        }
    }

    const getFilterButtonClass = (buttonFilter: LogLevelFilter) => {
        const base = "px-3 py-1 text-sm font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-slate-800";
        if (filter === buttonFilter) {
            return `${base} bg-indigo-600 text-white focus:ring-indigo-500`;
        }
        return `${base} bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-600 dark:text-slate-200 dark:hover:bg-slate-500 focus:ring-slate-400`;
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Error & Event Logs">
            <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700 pb-3">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Filter:</span>
                        <button onClick={() => setFilter('all')} className={getFilterButtonClass('all')}>All</button>
                        <button onClick={() => setFilter('info')} className={getFilterButtonClass('info')}>Info</button>
                        <button onClick={() => setFilter('warn')} className={getFilterButtonClass('warn')}>Warn</button>
                        <button onClick={() => setFilter('error')} className={getFilterButtonClass('error')}>Error</button>
                    </div>
                    <button onClick={handleAnalyze} disabled={isAnalyzing || filteredLogs.length === 0} className="inline-flex items-center gap-2 px-3 py-1 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed">
                       <IconBolt className="w-4 h-4"/> {isAnalyzing ? 'Analyzing...' : 'Analyze with AI'}
                    </button>
                </div>
                {isAnalyzing && <div className="p-4"><SkeletonLoader className="h-24" /></div>}
                {analysisResult && (
                    <div className="p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg">
                        <h4 className="font-bold text-indigo-800 dark:text-indigo-200 mb-2">AI Analysis</h4>
                        <div className="prose prose-sm dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: analysisResult.replace(/\n/g, '<br />') }} />
                    </div>
                )}
                <div className="h-96 overflow-y-auto pr-2">
                    {filteredLogs.length > 0 ? filteredLogs.map(log => (
                        <LogItem key={log.id} log={log} />
                    )) : (
                        <div className="flex flex-col items-center justify-center h-full text-slate-500 dark:text-slate-400">
                           <IconInfoCircle className="w-16 h-16 text-slate-400" />
                           <h3 className="mt-4 text-lg font-medium text-slate-800 dark:text-slate-300">No Logs to Display</h3>
                           <p className="mt-1 text-sm text-center">There are no log entries matching your current filter. <br /> Try selecting a different log level.</p>
                        </div>
                    )}
                </div>
            </div>
        </Modal>
    );
};

export default LogsModal;