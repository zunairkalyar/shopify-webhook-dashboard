export type Campaign = { id: number; name: string; status: string; total: number; sent: number; failed: number; ratePerMinute: number; createdAt: string; startedAt?: string; updatedAt: string; lastError?: string };

import { WA_API_BASE } from './waClient';

export async function listCampaigns(): Promise<Campaign[]> {
  const res = await fetch(`${WA_API_BASE}/campaigns`, { cache: 'no-store' as RequestCache });
  if (!res.ok) throw new Error('Failed to fetch campaigns');
  return res.json();
}

export async function createCampaignApi(body: { name: string; message: string; recipients: string[]; ratePerMinute: number }) {
  const res = await fetch(`${WA_API_BASE}/campaigns`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error('Failed to create campaign');
  return res.json();
}

export async function startCampaign(id: number) {
  const res = await fetch(`${WA_API_BASE}/campaigns/${id}/start`, { method: 'POST' });
  if (!res.ok) throw new Error('Failed to start');
  return res.json();
}

export async function pauseCampaign(id: number) {
  const res = await fetch(`${WA_API_BASE}/campaigns/${id}/pause`, { method: 'POST' });
  if (!res.ok) throw new Error('Failed to pause');
  return res.json();
}

