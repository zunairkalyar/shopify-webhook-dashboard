
import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color?: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, color = 'text-indigo-500' }) => {
  return (
    <div className="p-4 bg-white rounded-lg shadow-md dark:bg-slate-800">
      <div className="flex items-center">
        <div className={`p-3 bg-indigo-100 dark:bg-slate-700 rounded-full ${color}`}>
          {icon}
        </div>
        <div className="ml-4">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
        </div>
      </div>
    </div>
  );
};

export default StatCard;
