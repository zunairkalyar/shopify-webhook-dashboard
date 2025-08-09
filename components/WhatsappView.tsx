import React, { useEffect, useRef, useState } from 'react';

interface Props {
  addToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

type StatusResp = { status: string; user?: any };

type QRResp = { connected: boolean; qr?: string | null; user?: any };

import { WA_API_BASE, getStatus, getQR, sendMessage } from '../services/waClient';

const WhatsappView: React.FC<Props> = ({ addToast }) => {
  const [status, setStatus] = useState<string>('init');
  const [user, setUser] = useState<any>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [phone, setPhone] = useState(''); // accept comma-separated list
  const [text, setText] = useState('Hello from Order Alert');
  const pollRef = useRef<number | null>(null);

  const fetchStatus = async () => {
    try {
      const data: StatusResp = await getStatus();
      setStatus(data.status);
      if (data.user) setUser(data.user);
    } catch (e) {
      // ignore
    }
  };

  const fetchQR = async () => {
    try {
      const data: QRResp = await getQR();
      if (data.connected) {
        setQr(null);
        setUser(data.user);
        setStatus('open');
      } else {
        setQr(data.qr || null);
      }
    } catch (e) {
      setQr(null);
    }
  };

  useEffect(() => {
    fetchStatus();
    fetchQR();
    // start polling QR until connected
    pollRef.current = window.setInterval(() => {
      fetchStatus();
      fetchQR();
    }, 2000);
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
  }, []);

  // Stop polling when connected
  useEffect(() => {
    if (status === 'open' && pollRef.current) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, [status]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);
    try {
      const numbers = phone.split(',').map(s => s.trim()).filter(Boolean);
      const validate = (p: string) => /\d{8,}/.test(p.replace(/[^0-9]/g, ''));
      if (numbers.length > 0 && !numbers.every(validate)) {
        throw new Error('One or more phone numbers look invalid');
      }
      const body: any = { text };
      if (numbers.length <= 1) {
        if (phone.trim()) body.phone = phone.trim();
        const data = await sendMessage(body);
        if (!data?.ok) throw new Error(data?.error || 'Failed to send');
        addToast?.('Message sent', 'success');
      } else {
        let ok = 0; let fail = 0;
        for (const n of numbers) {
          try {
            const resp = await sendMessage({ text, phone: n });
            if (resp?.ok) ok++; else fail++;
          } catch { fail++; }
        }
        addToast?.(`Sent: ${ok}, Failed: ${fail}`, fail ? 'error' : 'success');
      }
    } catch (err: any) {
      addToast?.(err?.message || 'Send failed', 'error');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-4 bg-white rounded-lg shadow-md dark:bg-slate-800">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">WhatsApp</h2>
            <p className="text-sm text-slate-500">Status: <span className="font-medium">{status}</span></p>
            {user && (
              <p className="text-sm text-slate-500 mt-1">Logged in as: <span className="font-medium">{user?.id}</span></p>
            )}
          </div>
          <button
            onClick={() => { fetchStatus(); fetchQR(); }}
            className="px-3 py-1.5 text-sm rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600"
          >Refresh</button>
        </div>
        {status !== 'open' && (
          <div className="mt-4">
            <p className="text-sm text-slate-500 mb-2">Scan this QR in WhatsApp → Linked devices → Link a device</p>
            <div className="flex items-center justify-center">
              {qr ? (
                <img src={qr} alt="WhatsApp QR" className="w-64 h-64 bg-white" />
              ) : (
                <div className="w-64 h-64 flex items-center justify-center border border-dashed rounded-md text-slate-400">Waiting for QR…</div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="p-4 bg-white rounded-lg shadow-md dark:bg-slate-800">
        <h3 className="text-lg font-semibold">Send Test Message</h3>
        <form className="mt-4 space-y-3" onSubmit={handleSend}>
          <div>
            <label className="block text-sm mb-1">Phone (international format)</label>
            <input
              className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-600 bg-transparent"
              placeholder="e.g. +923001234567"
              value={phone}
              onChange={e => setPhone(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm mb-1">Message</label>
            <textarea
              className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-600 bg-transparent"
              rows={3}
              value={text}
              onChange={e => setText(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={isSending || status !== 'open'}
            className="px-4 py-2 rounded-md bg-indigo-600 text-white disabled:opacity-50"
          >{isSending ? 'Sending…' : 'Send Message'}</button>
          {status !== 'open' && (
            <p className="text-xs text-slate-500 mt-2">You must connect WhatsApp first.</p>
          )}
        </form>
      </div>
    </div>
  );
};

export default WhatsappView;
