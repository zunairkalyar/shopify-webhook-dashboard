import React, { useState, useEffect, useCallback } from 'react';
import Dashboard from './components/Dashboard';

interface Toast {
    id: number;
    message: string;
    type: 'success' | 'error' | 'info';
    isClosing?: boolean;
}

// ToastContainer for displaying notifications globally
const ToastContainer = ({ toasts, removeToast }) => (
    <div className="fixed top-4 right-4 z-[100] w-[calc(100%-2rem)] max-w-sm space-y-2">
        {toasts.map(toast => (
            <div 
                key={toast.id}
                role="status"
                aria-live="polite"
                aria-atomic="true"
                className={`
                    w-full p-4 text-white rounded-lg shadow-lg flex items-center justify-between 
                    transition-all duration-300 transform
                    ${toast.isClosing ? 'opacity-0 translate-x-full' : 'opacity-100 translate-x-0'}
                    ${toast.type === 'success' ? 'bg-green-500' : toast.type === 'error' ? 'bg-red-500' : 'bg-indigo-500'}
                `}
            >
                <span>{toast.message}</span>
                <button onClick={() => removeToast(toast.id, true)} className="p-1 -mr-2 rounded-md hover:bg-white/20">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>
            </div>
        ))}
    </div>
);


// Main App component
function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [toasts, setToasts] = useState<Toast[]>([]);

  const removeToast = useCallback((id: number, immediate = false) => {
    setToasts(prevToasts =>
      prevToasts.map(toast =>
        toast.id === id ? { ...toast, isClosing: true } : toast
      )
    );
    setTimeout(() => {
        setToasts(prevToasts => prevToasts.filter(toast => toast.id !== id));
    }, 300); // Wait for animation
  }, []);
  
  const addToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
      const id = Date.now();
      setToasts(prevToasts => [...prevToasts, { id, message, type }]);
      setTimeout(() => {
          removeToast(id);
      }, 5000);
  }, [removeToast]);

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (savedTheme) {
      setTheme(savedTheme);
    } else if (prefersDark) {
      setTheme('dark');
    }
  }, []);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prevTheme => prevTheme === 'light' ? 'dark' : 'light');
  };

  return (
    <div className="min-h-screen">
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <Dashboard theme={theme} onToggleTheme={toggleTheme} addToast={addToast} />
    </div>
  );
}

export default App;