// Simple SSE client wrapper
// Falls back gracefully if EventSource is not supported or connection fails.

export type SseHandlers = {
  onWaStatus?: (payload: { status: string; user?: any }) => void;
  onShopifyEvent?: (entry: any) => void;
  onPing?: (ping: any) => void;
  onConnected?: () => void;
  onError?: (err: any) => void;
};

export function startSse(baseUrl: string, handlers: SseHandlers) {
  if (typeof window === 'undefined' || !(window as any).EventSource) {
    handlers.onError?.('EventSource not supported');
    return { stop: () => {} };
  }
  const es = new EventSource(`${baseUrl}/sse`);
  const stop = () => es.close();

  es.addEventListener('connected', () => handlers.onConnected?.());
  es.addEventListener('wa:status', (e: MessageEvent) => {
    try { handlers.onWaStatus?.(JSON.parse((e as any).data)); } catch {}
  });
  es.addEventListener('shopify:event', (e: MessageEvent) => {
    try { handlers.onShopifyEvent?.(JSON.parse((e as any).data)); } catch {}
  });
  es.addEventListener('ping', (e: MessageEvent) => {
    try { handlers.onPing?.(JSON.parse((e as any).data)); } catch {}
  });
  es.onerror = (err) => handlers.onError?.(err);
  return { stop };
}

