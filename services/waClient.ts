export const WA_API_BASE: string = (typeof process !== 'undefined' && (process as any).env && (process as any).env.WA_SERVER_URL) || (typeof import.meta !== 'undefined' && (import.meta as any).env && (import.meta as any).env.VITE_WA_SERVER_URL) || 'http://localhost:4000';

const sleep = (ms: number) => new Promise(res => setTimeout(res, ms));

async function fetchWithTimeout(input: RequestInfo, init: RequestInit & { timeoutMs?: number } = {}) {
  const { timeoutMs = 8000, ...rest } = init;
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(input, { ...rest, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(id);
  }
}

async function fetchRetryJson(url: string, init: RequestInit & { timeoutMs?: number } = {}, retries = 2) {
  let attempt = 0;
  let lastErr: any;
  while (attempt <= retries) {
    try {
      const res = await fetchWithTimeout(url, init);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      lastErr = e;
      if (attempt === retries) break;
      await sleep(300 * Math.pow(2, attempt));
      attempt++;
    }
  }
  throw lastErr || new Error('Request failed');
}

export const getStatus = async () => {
  return fetchRetryJson(`${WA_API_BASE}/status`, { cache: 'no-store' as RequestCache, timeoutMs: 5000 });
};

export const getQR = async () => {
  return fetchRetryJson(`${WA_API_BASE}/qr`, { cache: 'no-store' as RequestCache, timeoutMs: 5000 });
};

export const sendMessage = async (body: { phone?: string; jid?: string; text: string }) => {
  try {
    const data = await fetchRetryJson(`${WA_API_BASE}/send`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), timeoutMs: 10000 });
    return data;
  } catch (e: any) {
    return { ok: false, error: e?.message || 'Request failed' };
  }
};
