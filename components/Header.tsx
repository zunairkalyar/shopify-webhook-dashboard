import React, { useState, useEffect, useRef } from 'react';
import { IconMenu, IconSearch, IconSun, IconMoon, IconUserCircle, IconClipboard, IconLogout } from './Icons';
import { getStatus, WA_API_BASE } from '../services/waClient';
import { startSse } from '../services/sseClient';

interface HeaderProps {
    onToggleSidebar: () => void;
    onToggleTheme: () => void;
    theme: 'light' | 'dark';
    onViewLogs: () => void;
    onSearch: (term: string) => void;
    searchTerm: string;
}

function UserProfilePopover({ onSignOut }: { onSignOut: () => void }) {
    return (
        <div className="absolute top-12 right-0 w-60 bg-white dark:bg-slate-700 rounded-md shadow-lg border dark:border-slate-600 animate-fade-in-down">
            <div className="p-4 border-b dark:border-slate-600">
                <p className="font-semibold text-slate-800 dark:text-white">Hassan Kalyar</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">zundirkalyar10@gmail.com</p>
            </div>
            <div className="p-2">
                <button
                    onClick={onSignOut}
                    className="w-full flex items-center gap-2 p-2 text-sm rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-600"
                >
                    <IconLogout />
                    <span>Sign Out</span>
                </button>
            </div>
        </div>
    );
}


function Header({ onToggleSidebar, onToggleTheme, theme, onViewLogs, onSearch, searchTerm }: HeaderProps) {
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const profileRef = useRef<HTMLDivElement>(null);
    const [waStatus, setWaStatus] = useState<'open' | 'connecting' | 'close' | 'init' | string>('init');

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
                setIsProfileOpen(false);
            }
        };

        if (isProfileOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isProfileOpen]);

    // Live WA status via SSE with polling fallback
    useEffect(() => {
        const { stop } = startSse(WA_API_BASE, {
            onWaStatus: (p) => setWaStatus(p.status)
        });
        let t: any;
        const poll = async () => {
            try {
                const s = await getStatus();
                setWaStatus(s.status);
            } catch {}
            t = setTimeout(poll, 15000);
        };
        // start slow fallback poll in case SSE is blocked
        poll();
        return () => { stop(); t && clearTimeout(t); };
    }, []);

    // Keyboard shortcut to focus search with '/'
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if (e.key === '/' && !(e.target as HTMLElement)?.matches('input, textarea')) {
                e.preventDefault();
                const el = document.getElementById('global-search-input') as HTMLInputElement | null;
                el?.focus();
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, []);
  
  return (
    <header className="sticky top-0 z-30 bg-white/80 backdrop-blur dark:bg-slate-800/80 shadow-sm">
      <div className="flex items-center justify-between h-16 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center">
            <button onClick={onToggleSidebar} className="lg:hidden mr-4 text-slate-500 hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-300" aria-label="Toggle sidebar">
                <IconMenu />
            </button>
            <h1 className="text-2xl font-bold text-green-500 hidden sm:block">
                Order Alert
            </h1>
        </div>
        <div className="flex-1 max-w-md mx-4">
             <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <IconSearch className="h-5 w-5 text-slate-400" />
                </div>
                <input 
                    id="global-search-input"
                    type="text"
                    value={searchTerm}
                    onChange={(e) => onSearch(e.target.value)}
                    placeholder="Search by Order ID or Customer..."
                    className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-md leading-5 bg-white dark:bg-slate-700 dark:border-slate-600 dark:text-white placeholder-slate-400 focus:outline-none focus:placeholder-slate-500 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                />
             </div>
        </div>
        <div className="flex items-center gap-4">
             <button onClick={onViewLogs} className="hidden sm:flex items-center gap-2 text-slate-500 hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-300" aria-label="View Logs">
                <IconClipboard className="w-5 h-5" />
                <span className="text-sm font-medium">Logs</span>
            </button>
            <div className="hidden sm:flex items-center px-2 py-1 text-xs rounded-full border gap-2 select-none"
                 title="WhatsApp session status">
                <span className={`inline-block w-2.5 h-2.5 rounded-full ${waStatus==='open'?'bg-green-500':waStatus==='connecting'?'bg-yellow-500':'bg-slate-400'}`}></span>
                <span className="uppercase tracking-wide">WA: {waStatus}</span>
            </div>
            <button onClick={onToggleTheme} className="text-slate-500 hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-300" aria-label="Toggle theme">
                {theme === 'light' ? <IconMoon /> : <IconSun />}
            </button>
            <div className="relative" ref={profileRef}>
                 <button onClick={() => setIsProfileOpen(!isProfileOpen)} aria-label="User account">
                    <IconUserCircle className="w-8 h-8 text-slate-500" />
                </button>
                {isProfileOpen && <UserProfilePopover onSignOut={() => alert('Sign out clicked!')} />}
            </div>
        </div>
      </div>
    </header>
  );
}

export default Header;
