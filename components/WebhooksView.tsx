import React from 'react';
import { Webhook } from '../types';
import WebhookRow from './WebhookRow';
import { IconWebhook } from './Icons';
import { WA_API_BASE } from '../services/waClient';
import PayloadModal from './PayloadModal';
import { startSse } from '../services/sseClient';

interface WebhooksViewProps {
  webhooks: Webhook[];
  onCreate: () => void;
  onEdit: (webhook: Webhook) => void;
  onDelete: (webhookId: string) => void;
  onTest: (webhook: Webhook) => void;
}

type ShopifyEvent = { ts: string; verified: boolean; topic?: string; shop?: string; allowed?: boolean; payload: any };

const WebhooksView: React.FC<WebhooksViewProps> = ({ webhooks, onCreate, onEdit, onDelete, onTest }) => {
  const [events, setEvents] = React.useState<ShopifyEvent[]>([]);
  const [pingOk, setPingOk] = React.useState<boolean | null>(null);
  const [cfg, setCfg] = React.useState<{secretSet:boolean;allowedTopics:string[]}|null>(null);
  const [filterTopic, setFilterTopic] = React.useState('');
  const [filterShop, setFilterShop] = React.useState('');
  const [openPayload, setOpenPayload] = React.useState<ShopifyEvent|null>(null);
  const baseUrl = `${(process as any).env.WA_SERVER_URL || WA_API_BASE}/webhooks/shopify`;
  const webhookUrl = baseUrl;
  const [shops, setShops] = React.useState<{shop:string;connectedAt:string}[]>([]);
  const [shopInput, setShopInput] = React.useState('');

  const fetchPing = async () => {
    try {
      const res = await fetch(`${WA_API_BASE}/webhooks/shopify/ping`, { cache: 'no-store' as RequestCache });
      const data = await res.json();
      setPingOk(Boolean(data?.ok));
    } catch { setPingOk(false); }
  };

  const fetchConfig = async () => {
    try {
      const res = await fetch(`${WA_API_BASE}/webhooks/shopify/config`, { cache: 'no-store' as RequestCache });
      const data = await res.json();
      setCfg(data);
    } catch {}
  };

  const fetchShops = async () => {
    try {
      const res = await fetch(`${WA_API_BASE}/shopify/shops`, { cache: 'no-store' as RequestCache });
      const data = await res.json();
      if (Array.isArray(data)) setShops(data);
    } catch {}
  };

  const fetchEvents = async () => {
    try {
      const res = await fetch(`${WA_API_BASE}/webhooks/shopify/events?limit=50`, { cache: 'no-store' as RequestCache });
      const data = await res.json();
      if (Array.isArray(data)) setEvents(data);
    } catch {}
  };

  // Sync filters to URL
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (filterTopic) params.set('topic', filterTopic); else params.delete('topic');
    if (filterShop) params.set('shop', filterShop); else params.delete('shop');
    const url = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', url);
  }, [filterTopic, filterShop]);

  // Live updates via SSE
  React.useEffect(() => {
    const { stop } = startSse(WA_API_BASE, {
      onShopifyEvent: (entry) => {
        setEvents(prev => [entry, ...prev].slice(0, 200));
      }
    });
    return () => stop();
  }, []);

  React.useEffect(() => {
    // restore filters from URL
    const params = new URLSearchParams(window.location.search);
    const ft = params.get('topic') || '';
    const fs = params.get('shop') || '';
    if (ft) setFilterTopic(ft);
    if (fs) setFilterShop(fs);

    fetchConfig();
    fetchPing();
    fetchShops();
    fetchEvents();
    let t: any;
    const start = () => { t = setInterval(() => { fetchEvents(); }, 5000); };
    const stop = () => { if (t) clearInterval(t); };
    start();
    const vis = () => { document.hidden ? stop() : (stop(), start()); };
    document.addEventListener('visibilitychange', vis);
    return () => { stop(); document.removeEventListener('visibilitychange', vis); };
  }, []);

  const copyUrl = async () => {
    try { await navigator.clipboard.writeText(webhookUrl); } catch {}
  };

  return (
    <div className="bg-white/90 dark:bg-slate-800/90 shadow-md rounded-xl border border-slate-200 dark:border-slate-700 card">
        <div className="p-5 sm:p-6 border-b border-slate-200/80 dark:border-slate-700/70">
            <div className="flex items-center justify-between gap-3 flex-wrap">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Manage Webhooks</h2>
                <div className="flex items-center gap-2">
                  <input
                    value={shopInput}
                    onChange={(e)=>setShopInput(e.target.value)}
                    placeholder="yourshop.myshopify.com"
                    className="px-2 py-1 text-xs rounded-md border border-slate-300 dark:border-slate-600 bg-transparent"
                  />
                  <button
                    onClick={() => {
                      const shop = shopInput.trim();
                      if (!shop) return;
                      const url = `${WA_API_BASE}/shopify/install?shop=${encodeURIComponent(shop)}`;
                      window.open(url, '_blank');
                    }}
                    className="px-3 py-2 text-xs rounded-md bg-slate-200 dark:bg-slate-600"
                    title="Open OAuth install for the entered shop"
                  >
                    Connect Shopify
                  </button>
                  <button 
                    onClick={onCreate}
                    className="btn btn-primary px-4 py-2 text-sm font-semibold rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 dark:focus:ring-offset-slate-800"
                  >
                    Create Webhook
                  </button>
                </div>
            </div>
            <div className="px-1 sm:px-0 pt-3">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Connected Shops</div>
              {shops.length === 0 ? (
                <div className="text-xs text-slate-500">None</div>
              ) : (
                <div className="flex flex-col gap-1">
                  {shops.map(s => (
                    <div key={s.shop} className="flex items-center gap-2 text-xs">
                      <code className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-700">{s.shop}</code>
                      <span className="opacity-70">since {new Date(s.connectedAt).toLocaleString()}</span>
                      <button
                        onClick={async ()=>{ await fetch(`${WA_API_BASE}/shopify/register?shop=${encodeURIComponent(s.shop)}`, { method: 'POST' as any }); }}
                        className="ml-auto px-2 py-1 rounded bg-slate-200 dark:bg-slate-600"
                        title="Re-register webhooks"
                      >Re-register</button>
                      <button
                        onClick={async ()=>{ await fetch(`${WA_API_BASE}/shopify/shops/delete?shop=${encodeURIComponent(s.shop)}`, { method: 'POST' as any }); fetchShops(); }}
                        className="px-2 py-1 rounded bg-red-600 text-white"
                        title="Disconnect shop"
                      >Disconnect</button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="hidden mt-4 p-4 rounded-lg bg-slate-50 dark:bg-slate-700/60">
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                <div className="space-y-2">
                  <p className="text-sm text-slate-600 dark:text-slate-300">Your Shopify Webhook URL</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <code className="text-xs md:text-sm break-all text-slate-800 dark:text-slate-100">{webhookUrl}</code>
                    <button onClick={copyUrl} className="btn px-3 py-1.5 text-xs rounded-md bg-slate-200 hover:bg-slate-300 dark:bg-slate-600 dark:hover:bg-slate-500">Copy</button>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <span className="opacity-70">Common topics:</span>
                    <code className="px-1 rounded bg-slate-200 dark:bg-slate-600">{`${baseUrl}/orders/create`}</code>
                    <button onClick={() => navigator.clipboard.writeText(`${baseUrl}/orders/create`)} className="btn px-2 py-1 rounded bg-slate-200 dark:bg-slate-600">Copy</button>
                    <code className="px-1 rounded bg-slate-200 dark:bg-slate-600">{`${baseUrl}/orders/fulfilled`}</code>
                    <button onClick={() => navigator.clipboard.writeText(`${baseUrl}/orders/fulfilled`)} className="btn px-2 py-1 rounded bg-slate-200 dark:bg-slate-600">Copy</button>
                    <code className="px-1 rounded bg-slate-200 dark:bg-slate-600">{`${baseUrl}/orders/cancelled`}</code>
                    <button onClick={() => navigator.clipboard.writeText(`${baseUrl}/orders/cancelled`)} className="btn px-2 py-1 rounded bg-slate-200 dark:bg-slate-600">Copy</button>
                  </div>
                </div>
                <div className="flex items-center gap-2 self-start">
                  <span className={`text-xs px-2 py-1 rounded-full ${pingOk ? 'bg-green-100 text-green-700' : pingOk===false ? 'bg-red-100 text-red-700' : 'bg-slate-200 text-slate-700'}`}>{pingOk ? 'Reachable' : pingOk===false ? 'Unreachable' : 'Unknown'}</span>
                  <button onClick={fetchPing} className="btn btn-primary px-3 py-1.5 text-xs rounded-md">Ping</button>
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-500">Set this URL in Shopify Admin → Settings → Notifications → Webhooks. Ensure the secret matches SHOPIFY_WEBHOOK_SECRET in your .env.local.</p>
              <div className="mt-3 flex items-center gap-2 text-xs">
                <span className="px-2 py-1 rounded-md bg-slate-200 dark:bg-slate-600">Secret: {cfg?.secretSet ? 'Set' : 'Not set'}</span>
                {cfg?.allowedTopics?.length ? (
                  <span className="px-2 py-1 rounded-md bg-slate-200 dark:bg-slate-600">Allowed Topics: {cfg.allowedTopics.join(', ')}</span>
                ) : null}
              </div>
            </div>
        </div>

        <div className="px-4 sm:px-6 pt-4 flex items-end gap-3">
          <div>
            <label className="block text-xs mb-1">Filter by Topic</label>
            <input value={filterTopic} onChange={e => setFilterTopic(e.target.value)} className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-transparent text-sm" placeholder="orders/create" />
          </div>
          <div>
            <label className="block text-xs mb-1">Filter by Shop</label>
            <input value={filterShop} onChange={e => setFilterShop(e.target.value)} className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-transparent text-sm" placeholder="example.myshopify.com" />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={() => { setFilterTopic(''); setFilterShop(''); }} className="px-3 py-1.5 text-xs rounded-md bg-slate-200 dark:bg-slate-600">Clear Filters</button>
            <button onClick={async () => { await fetch(`${WA_API_BASE}/webhooks/shopify/clear`, { method: 'POST' as any }); setEvents([]); }} className="px-3 py-1.5 text-xs rounded-md bg-red-600 text-white">Clear Events</button>
          </div>
        </div>

        <div className="px-4 sm:px-6 pb-2 mt-1 flex items-center gap-2 text-xs">
          <span className="opacity-70">Webhook URL:</span>
          <code className="break-all">{webhookUrl}</code>
          <button onClick={copyUrl} className="btn px-2 py-1 rounded bg-slate-200 dark:bg-slate-600">Copy</button>
          <span className={`ml-auto px-2 py-1 rounded-full ${pingOk ? 'bg-green-100 text-green-700' : pingOk===false ? 'bg-red-100 text-red-700' : 'bg-slate-200 text-slate-700'}`}>{pingOk ? 'Reachable' : pingOk===false ? 'Unreachable' : 'Unknown'}</span>
          <button onClick={fetchPing} className="btn btn-primary px-2 py-1 rounded">Ping</button>
          <span className="ml-2 opacity-70">Events: {events.length}</span>
        </div>

        <div className="overflow-x-auto">
            <table className="min-w-full text-sm text-left text-slate-500 dark:text-slate-400 table-sticky">
                <thead className="text-xs text-slate-700 uppercase bg-slate-100/80 dark:bg-slate-700/80 dark:text-slate-300">
                    <tr>
                        <th scope="col" className="px-6 py-3 w-12">#</th>
                        <th scope="col" className="px-6 py-3">Webhook Name</th>
                        <th scope="col" className="px-6 py-3">Webhook URL</th>
                        <th scope="col" className="px-6 py-3">Message Snippet</th>
                        <th scope="col" className="px-6 py-3">Status</th>
                        <th scope="col" className="px-6 py-3 text-center">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {webhooks.length > 0 ? (
                        webhooks.map((webhook, index) => (
                            <WebhookRow 
                                key={webhook.id} 
                                webhook={webhook} 
                                index={index + 1}
                                onEdit={onEdit}
                                onDelete={onDelete}
                                onTest={onTest}
                            />
                        ))
                    ) : (
                        <tr>
                            <td colSpan={6} className="px-6 py-16 text-center text-slate-500 dark:text-slate-400">
                                <div className="flex flex-col items-center justify-center">
                                    <IconWebhook className="w-12 h-12 text-slate-400" />
                                    <h3 className="mt-2 text-lg font-medium text-slate-800 dark:text-slate-300">No Webhooks Configured</h3>
                                    <p className="mt-1 text-sm">Get started by creating your first webhook.</p>
                                    <button 
                                        onClick={onCreate}
                                        className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-green-500 rounded-md hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 dark:focus:ring-offset-slate-800"
                                    >
                                        Create Webhook
                                    </button>
                                </div>
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>

        <div className="p-4 sm:p-6 border-t border-slate-200 dark:border-slate-700">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Recent Webhook Events</h3>
          <div className="mt-2 max-h-72 overflow-auto rounded-md border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/70 card">
            {events.length === 0 ? (
              <p className="p-3 text-xs text-slate-500">No events received yet.</p>
            ) : (
              <table className="w-full text-xs">
                <thead className="bg-slate-100 dark:bg-slate-800">
                  <tr>
                    <th className="px-3 py-2 text-left">Time</th>
                    <th className="px-3 py-2 text-left">Topic</th>
                    <th className="px-3 py-2 text-left">Shop</th>
                    <th className="px-3 py-2 text-left">Verified</th>
                    <th className="px-3 py-2 text-right">Payload</th>
                  </tr>
                </thead>
                <tbody>
                  {events.filter(e => (!filterTopic || (e.topic||'').includes(filterTopic)) && (!filterShop || (e.shop||'').includes(filterShop))).map((e, i) => (
                    <tr key={i} className="border-t border-slate-200 dark:border-slate-800">
                      <td className="px-3 py-2 whitespace-nowrap">{new Date(e.ts).toLocaleString()}</td>
                      <td className="px-3 py-2">{e.topic || '-'}</td>
                      <td className="px-3 py-2">{e.shop || '-'}</td>
                      <td className="px-3 py-2">{e.verified ? 'Yes' : 'No'}{e.allowed === false ? ' (blocked)' : ''}</td>
                      <td className="px-3 py-2 text-right">
                        <button onClick={() => setOpenPayload(e)} className="px-2 py-1 rounded bg-slate-200 dark:bg-slate-700">View</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      {openPayload && (
        <PayloadModal isOpen={true} onClose={() => setOpenPayload(null)} payload={openPayload.payload} title={`${openPayload.topic || 'Payload'} - ${openPayload.shop || ''}`} />
      )}
    </div>
  );
};

export default WebhooksView;
