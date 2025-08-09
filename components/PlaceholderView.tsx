import React from 'react';

interface PlaceholderViewProps {
    title: string;
}

const PlaceholderView: React.FC<PlaceholderViewProps> = ({ title }) => {
  return (
    <div className="p-4 bg-white rounded-lg shadow-md dark:bg-slate-800 text-center">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{title}</h2>
        <p className="mt-4 text-slate-600 dark:text-slate-400">
            This feature is coming soon!
        </p>
        <div className="mt-8 text-slate-500 dark:text-slate-400">
            <p>The interface for managing "{title}" will be available in a future update.</p>
        </div>
    </div>
  );
};

export default PlaceholderView;
