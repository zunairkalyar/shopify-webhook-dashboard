import React, { useEffect, useRef } from 'react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  payload: any;
  title?: string;
}

const PayloadModal: React.FC<Props> = ({ isOpen, onClose, payload, title }) => {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    // focus close button
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-[95%] max-w-3xl bg-white dark:bg-slate-800 rounded-lg shadow-lg">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <h3 className="text-lg font-semibold">{title || 'Payload'}</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
                } catch {}
              }}
              className="px-2 py-1 text-sm rounded-md bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600"
            >Copy</button>
            <button ref={closeBtnRef} onClick={onClose} className="px-2 py-1 text-sm rounded-md bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600">Close</button>
          </div>
        </div>
        <pre className="p-4 text-xs overflow-auto max-h-[70vh] bg-slate-50 dark:bg-slate-900">
{JSON.stringify(payload, null, 2)}
        </pre>
      </div>
    </div>
  );
};

export default PayloadModal;
