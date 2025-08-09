
import React, { useEffect, useRef } from 'react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

function Modal({ isOpen, onClose, title, children }: ModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 transition-opacity" aria-labelledby="modal-title" role="dialog" aria-modal="true">
        <div className="relative w-full max-w-lg p-6 mx-4 bg-white rounded-lg shadow-xl dark:bg-slate-800" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between pb-4 border-b border-slate-200 dark:border-slate-700">
                <h3 className="text-lg font-medium leading-6 text-slate-900 dark:text-white" id="modal-title">
                    {title}
                </h3>
                <button
                    ref={closeBtnRef}
                    type="button"
                    className="p-1 text-slate-400 bg-transparent rounded-md hover:bg-slate-200 hover:text-slate-500 dark:hover:bg-slate-600"
                    onClick={onClose}
                >
                    <span className="sr-only">Close</span>
                    <svg className="w-6 h-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>
            <div className="mt-4">
                {children}
            </div>
        </div>
    </div>
  );
}

export default Modal;
