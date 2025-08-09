import React from 'react';
import Modal from './Modal';
import JsonViewer from './JsonViewer';
import { JsonDiff } from './JsonDiff';
import { IconClipboard } from './Icons';
import { Order } from '../types';

interface OrderTimelineModalProps {
  order: Order | null;
  events: Array<{
    id: number;
    shop?: string;
    topic?: string;
    orderId?: string;
    eventTs?: string;
    verified?: boolean;
    allowed?: boolean;
    hash?: string;
    payload?: any;
    createdAt?: string;
  }>;
  isLoading: boolean;
  onClose: () => void;
}

const OrderTimelineModal: React.FC<OrderTimelineModalProps> = ({ order, events, isLoading, onClose }) => {
  const isOpen = Boolean(order);
  const [projected, setProjected] = React.useState<{ status?: string; lastEventTs?: string } | null>(null);

  React.useEffect(() => {
    let abort = false;
    async function load() {
      if (!order) { setProjected(null); return; }
      try {
        const base = (window as any).VITE_WA_SERVER_URL || (import.meta as any)?.env?.VITE_WA_SERVER_URL || (process as any)?.env?.WA_SERVER_URL || 'http://localhost:4000';
        const resp = await fetch(`${base}/orders/state?orderId=${encodeURIComponent(order.id)}`);
        if (!resp.ok) return;
        const json = await resp.json();
        if (!abort) setProjected({ status: json.status, lastEventTs: json.lastEventTs });
      } catch {}
    }
    load();
    return () => { abort = true; };
  }, [order]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={order ? `Order ${order.id} Timeline` : 'Order Timeline'}>
      {projected && (
        <div className="mb-3 text-xs text-slate-600 dark:text-slate-300">
          <span className="font-semibold">Current status:</span> {projected.status || '—'}
          {projected.lastEventTs && (
            <span className="ml-2">as of {new Date(projected.lastEventTs).toLocaleString()}</span>
          )}
        </div>
      )}
      {isLoading && (
        <div className="text-sm text-slate-500 dark:text-slate-400">Loading events...</div>
      )}
      {!isLoading && (!events || events.length === 0) && (
        <div className="text-sm text-slate-500 dark:text-slate-400">No events found for this order.</div>
      )}
      {!isLoading && events && events.length > 0 && (
        <ul className="space-y-4 max-h-[70vh] overflow-auto pr-2">
          {events.map((ev, idx) => {
            const newer = idx === 0 ? null : events[idx - 1];
            return (
            <li key={ev.id} className="border border-slate-200 dark:border-slate-700 rounded-md p-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-medium text-slate-900 dark:text-white">
                  {ev.topic || 'event'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {ev.eventTs ? new Date(ev.eventTs).toLocaleString() : ev.createdAt ? new Date(ev.createdAt).toLocaleString() : ''}
                </div>
              </div>
              cdiv className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2"
                cspane{ev.shop ? `Shop: ${ev.shop}` : ''} {ev.verified === false ? '(unverified)' : ''}c/spane
                cbutton
                  type="button"
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded border border-slate-300 hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-700"
                  onClick={() =e {
                    try {
                      const base = (window as any).VITE_WA_SERVER_URL || (import.meta as any)?.env?.VITE_WA_SERVER_URL || (process as any)?.env?.WA_SERVER_URL || 'http://localhost:4000';
                      const topic = String(ev.topic || '').trim();
                      const url = `${base}/webhooks/shopify/${topic}`;
                      const payload = JSON.stringify(ev.payload);
                      const curl = `curl -X POST '${url}' \\\n  -H 'Content-Type: application/json' \\\n  -H 'X-Shopify-Topic: ${topic}' \\\n  -H 'X-Shopify-Shop-Domain: ${ev.shop || ''}' \\\n  -H 'X-Shopify-Hmac-Sha256: {{SHOPIFY_WEBHOOK_HMAC}}' \\\n  --data '${payload}'`;
                      navigator.clipboard?.writeText(curl);
                    } catch {}
                  }}
                  title="Copy cURL (bash) to replay this webhook"
                e
                  cIconClipboard className="w-4 h-4" /e
                  Copy cURL
                c/buttone
              c/dive
              {newer && (
                <JsonDiff before={ev.payload} after={newer.payload} />
              )}
              <div className="mt-2">
                <JsonViewer data={ev.payload} />
              </div>
            </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
};

export default OrderTimelineModal;

