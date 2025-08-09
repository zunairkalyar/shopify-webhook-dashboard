import React from 'react';

export const NavLink: React.FC<{
    icon: React.ReactNode, 
    label: string, 
    isActive: boolean,
    onClick: () => void,
    children?: React.ReactNode,
    isSubmenu?: boolean
}> = ({ icon, label, isActive, onClick, children, isSubmenu = false}) => {
    const activeClass = 'bg-green-100 text-green-600 dark:bg-green-900/50 dark:text-green-400';
    const inactiveClass = 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white';
    
    return (
        <a
            href="#"
            onClick={(e) => { e.preventDefault(); onClick(); }}
            className={`flex items-center p-2 rounded-lg text-sm font-medium transition-colors duration-200 ${ isSubmenu ? 'pl-8' : '' } ${ isActive ? activeClass : inactiveClass }`}
        >
            {icon}
            <span className="ml-3 flex-1 whitespace-nowrap">{label}</span>
            {children}
        </a>
    );
};

export default NavLink;
