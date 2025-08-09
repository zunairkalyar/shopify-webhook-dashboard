import React from 'react';
import { Campaign, listCampaigns, createCampaignApi, startCampaign, pauseCampaign } from '../services/campaignsClient';

const CampaignsView: React.FC = () => {
  const [items, setItems] = React.useState<Campaign[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [creating, setCreating] = React.useState(false);
  const [form, setForm] = React.useState({ name: '', message: '', recipientsText: '', ratePerMinute: 60 });

  const refresh = async () => {
    try {
      setLoading(true);
      const data = await listCampaigns();
      setItems(data);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    refresh();
    const t = setInterval(refresh, 3000);
    return () => clearInterval(t);
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreating(true);
      const recipients = form.recipientsText.split(/\r?\n|,|;+/).map(s => s.trim()).filter(Boolean);
      await createCampaignApi({ name: form.name.trim(), message: form.message.trim(), recipients, ratePerMinute: Number(form.ratePerMinute) || 60 });
      setForm({ name: '', message: '', recipientsText: '', ratePerMinute: 60 });
      await refresh();
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-4 bg-white rounded-lg shadow-md dark:bg-slate-800">
        <h2 className="text-xl font-semibold">Create Campaign</h2>
        <form onSubmit={handleCreate} className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm mb-1">Name</label>
            <input className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-600 bg-transparent" value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} required />
          </div>
          <div>
            <label className="block text-sm mb-1">Rate per minute</label>
            <input type="number" min={1} className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-600 bg-transparent" value={form.ratePerMinute} onChange={e=>setForm(f=>({...f,ratePerMinute:Number(e.target.value)}))} />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm mb-1">Message</label>
            <textarea className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-600 bg-transparent" rows={3} value={form.message} onChange={e=>setForm(f=>({...f,message:e.target.value}))} required />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm mb-1">Recipients (one per line, or comma-separated)</label>
            <textarea className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-600 bg-transparent" rows={4} value={form.recipientsText} onChange={e=>setForm(f=>({...f,recipientsText:e.target.value}))} required />
          </div>
          <div className="md:col-span-2 flex gap-2">
            <button disabled={creating} type="submit" className="px-4 py-2 rounded-md bg-indigo-600 text-white disabled:opacity-50">{creating? 'Creating…':'Create Campaign'}</button>
            <button type="button" onClick={refresh} className="px-4 py-2 rounded-md bg-slate-200 dark:bg-slate-600">Refresh</button>
          </div>
        </form>
      </div>

      <div className="p-4 bg-white rounded-lg shadow-md dark:bg-slate-800">
        <h2 className="text-xl font-semibold mb-2">Campaigns</h2>
        {loading ? (
          <div className="text-sm text-slate-500">Loading…</div>
        ) : items.length === 0 ? (
          <div className="text-sm text-slate-500">No campaigns yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="text-xs uppercase bg-slate-100 dark:bg-slate-700 dark:text-slate-300">
                <tr>
                  <th className="px-3 py-2 text-left">ID</th>
                  <th className="px-3 py-2 text-left">Name</th>
                  <th className="px-3 py-2 text-left">Status</th>
                  <th className="px-3 py-2 text-left">Progress</th>
                  <th className="px-3 py-2 text-left">Rate</th>
                  <th className="px-3 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map(c => {
                  const pct = c.total ? Math.round((c.sent / c.total) * 100) : 0;
                  return (
                    <tr key={c.id} className="border-t border-slate-200 dark:border-slate-700">
                      <td className="px-3 py-2">{c.id}</td>
                      <td className="px-3 py-2">{c.name}</td>
                      <td className="px-3 py-2">{c.status}</td>
                      <td className="px-3 py-2">
                        <div className="w-48">
                          <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded">
                            <div className="h-2 bg-indigo-600 rounded" style={{ width: `${pct}%` }} />
                          </div>
                          <div className="text-xs mt-1">{c.sent}/{c.total} sent, {c.failed} failed</div>
                        </div>
                      </td>
                      <td className="px-3 py-2">{c.ratePerMinute}/min</td>
                      <td className="px-3 py-2 text-right space-x-2">
                        {c.status !== 'running' ? (
                          <button onClick={() => startCampaign(c.id).then(refresh)} className="px-2 py-1 rounded bg-green-600 text-white">Start</button>
                        ) : (
                          <button onClick={() => pauseCampaign(c.id).then(refresh)} className="px-2 py-1 rounded bg-yellow-500 text-white">Pause</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default CampaignsView;

