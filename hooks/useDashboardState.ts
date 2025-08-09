import { useState, useMemo, useCallback, useEffect } from 'react';
import { Order, MessageStatus, LogEntry, Webhook, OrderStatus, WebhookStatus, MessageTemplate } from '../types';
import { initialOrders, initialLogs, initialWebhooks, mockTrackingUpdates, initialMessageTemplates, allPossibleWebhookVariables } from '../services/mockData';

// Simple debounce hook
const useDebounce = (value: string, delay: number) => {
    const [debouncedValue, setDebouncedValue] = useState(value);
    useEffect(() => {
        const handler = setTimeout(() => { setDebouncedValue(value); }, delay);
        return () => { clearTimeout(handler); };
    }, [value, delay]);
    return debouncedValue;
};


export const useDashboardState = (addToast: (message: string, type?: 'success' | 'error' | 'info') => void) => {
    // Core Data States
    const [orders, setOrders] = useState<Order[]>(initialOrders);
    const [webhooks, setWebhooks] = useState<Webhook[]>(initialWebhooks);
    const [logs, setLogs] = useState<LogEntry[]>(initialLogs);
    const [messageTemplates, setMessageTemplates] = useState<MessageTemplate[]>(initialMessageTemplates);
    
    // UI and View States
    const [currentView, setCurrentView] = useState('Dashboard');
    const [isLogsModalOpen, setIsLogsModalOpen] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isFiltering, setIsFiltering] = useState(false);
    
    // Modal and Editing States
    const [editingOrder, setEditingOrder] = useState<Order | null>(null);
    const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);
    const [editingWebhook, setEditingWebhook] = useState<Webhook | null>(null);
    const [isWebhookModalOpen, setIsWebhookModalOpen] = useState(false);
    const [editingTemplate, setEditingTemplate] = useState<MessageTemplate | null>(null);
    const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);

    // Timeline modal state
    const [timelineOrder, setTimelineOrder] = useState<Order | null>(null);
    const [timelineEvents, setTimelineEvents] = useState<any[]>([]);
    const [timelineLoading, setTimelineLoading] = useState(false);
    const [timelineNextOffset, setTimelineNextOffset] = useState<number | null>(null);
    
    // Filter and Search States
    const [filters, setFilters] = useState<{ status: string; date: string; messageStatus: string }>({ status: '', date: '', messageStatus: '' });
    const [searchTerm, setSearchTerm] = useState('');
    const debouncedSearchTerm = useDebounce(searchTerm, 300);
    const [visibleOrderCount, setVisibleOrderCount] = useState(10);
    const [selectedOrders, setSelectedOrders] = useState<Set<string>>(new Set());

    // Confirmation Modal State
    const [confirmationState, setConfirmationState] = useState<{ isOpen: boolean; title: string; message: string; onConfirm: () => void; }>({ isOpen: false, title: '', message: '', onConfirm: () => {} });

    // Sync state with URL on initial load
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        setFilters({
            status: params.get('status') || '',
            messageStatus: params.get('messageStatus') || '',
            date: params.get('date') || ''
        });
        setSearchTerm(params.get('q') || '');
        const initialView = params.get('view');
        if (initialView) setCurrentView(initialView);
    }, []);

    // Sync URL with state changes
    useEffect(() => {
        const params = new URLSearchParams();
        if (filters.status) params.set('status', filters.status);
        if (filters.messageStatus) params.set('messageStatus', filters.messageStatus);
        if (filters.date) params.set('date', filters.date);
        if (debouncedSearchTerm) params.set('q', debouncedSearchTerm);
        if (currentView) params.set('view', currentView);
        
        window.history.replaceState(null, '', `?${params.toString()}`);

        setIsFiltering(true);
        const timer = setTimeout(() => setIsFiltering(false), 300);
        return () => clearTimeout(timer);
    }, [filters, debouncedSearchTerm, currentView]);


    // Memoized Derived State
    const stats = useMemo(() => ({
        totalOrders: orders.length,
        messagesSent: orders.filter(o => o.messageStatus === MessageStatus.Sent).length,
        pending: orders.filter(o => o.messageStatus === MessageStatus.Pending || o.messageStatus === MessageStatus.Queued).length,
        errors: orders.filter(o => o.messageStatus === MessageStatus.Failed).length,
    }), [orders]);
    
    const uniqueAvailableVariables = useMemo(() => {
        const allVarValues = webhooks.flatMap(wh => wh.availableVariables || []);
        const uniqueVarValues = [...new Set(allVarValues)];
        return allPossibleWebhookVariables.filter(v => uniqueVarValues.includes(v.value));
    }, [webhooks]);
        
    const filteredOrders = useMemo(() => {
        return orders.filter(order => {
            const statusMatch = filters.status ? order.status === filters.status : true;
            const messageStatusMatch = filters.messageStatus ? order.messageStatus === filters.messageStatus : true;
            const dateMatch = filters.date ? new Date(order.createdAt).toISOString().split('T')[0] === filters.date : true; 
            const searchMatch = debouncedSearchTerm ? order.id.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) || order.customer.name.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) : true;
            return statusMatch && messageStatusMatch && dateMatch && searchMatch;
        }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }, [orders, filters, debouncedSearchTerm]);

    // Handlers
    const handleFilterChange = (newFilters) => {
        setFilters(newFilters);
        setVisibleOrderCount(10);
        setSelectedOrders(new Set());
    };
    
    const logAndToast = (level: 'info' | 'warn' | 'error', logMessage: string, toastMessage: string, details?: Record<string, any>) => {
        setLogs(prev => [{ id: `LOG-${Date.now()}`, timestamp: new Date().toISOString(), level, message: logMessage, details }, ...prev]);
        addToast(toastMessage, level === 'warn' ? 'info' : level);
    };

    const handleResendMessage = useCallback((orderId: string) => {
        setOrders(prevOrders => prevOrders.map(o => {
            if (o.id !== orderId) return o;
            
            const updatedOrder = { ...o, messageStatus: MessageStatus.Queued, updatedAt: new Date().toISOString() };
            updatedOrder.messageHistory.push({ template: `Manual Resend - ${o.status}`, status: MessageStatus.Queued, timestamp: new Date().toISOString(), retries: 0 });
            
            logAndToast('info', `Message for order ${orderId} queued for resend.`, `Resending message for order ${orderId}...`, { orderId });
            
            setTimeout(() => {
                setOrders(currentOrders => currentOrders.map(co => co.id === orderId ? {...co, messageStatus: MessageStatus.Sent} : co));
                logAndToast('info', `Message for order ${orderId} sent successfully.`, `Message for order ${orderId} sent!`, { orderId });
            }, 2000);
            
            return updatedOrder;
        }));
    }, [addToast]);

    const handleBulkResend = useCallback(() => {
        const orderIds = Array.from(selectedOrders);
        orderIds.forEach(id => handleResendMessage(id));
        addToast(`Queued resend for ${orderIds.length} orders.`, 'info');
        setSelectedOrders(new Set());
    }, [selectedOrders, handleResendMessage, addToast]);

    const handleSendMessage = useCallback((orderId: string, message: string) => {
        setOrders(prevOrders => prevOrders.map(o => {
            if (o.id !== orderId) return o;
            const updatedOrder = { ...o, messageStatus: MessageStatus.Sent, updatedAt: new Date().toISOString() };
            updatedOrder.messageHistory.push({ template: 'Custom Message', status: MessageStatus.Sent, timestamp: new Date().toISOString(), retries: 0 });
            return updatedOrder;
        }));
        logAndToast('info', `Custom message sent for order ${orderId}.`, 'Custom message sent successfully!', { orderId, message });
    }, [addToast]);

    const handleRefreshTracking = useCallback((orderId: string) => {
        setOrders(prevOrders => {
            const orderIndex = prevOrders.findIndex(o => o.id === orderId);
            if (orderIndex === -1) return prevOrders;
    
            const orderToUpdate = JSON.parse(JSON.stringify(prevOrders[orderIndex]));
            const lastHistory = orderToUpdate.trackingHistory.at(-1);
            const lastUpdateIndex = mockTrackingUpdates.findIndex(u => u.status === lastHistory?.status);
            const nextUpdate = (lastUpdateIndex !== -1 && lastUpdateIndex < mockTrackingUpdates.length - 1) ? mockTrackingUpdates[lastUpdateIndex + 1] : (!lastHistory ? { status: 'Shipment Information Received', location: 'Origin Facility' } : null);
    
            if (!nextUpdate) {
                addToast(`Order ${orderId} is already at its final status.`, 'info');
                return prevOrders;
            }
    
            orderToUpdate.trackingHistory.push({ ...nextUpdate, timestamp: new Date().toISOString() });
            if (nextUpdate.status === "Delivered Successfully") orderToUpdate.status = OrderStatus.Delivered;
    
            const newOrders = [...prevOrders];
            newOrders[orderIndex] = orderToUpdate;
    
            logAndToast('info', `Tracking status updated for order ${orderId}: ${nextUpdate.status}`, `Tracking for ${orderId} refreshed!`, { orderId, newStatus: nextUpdate });
            setTrackingOrder(orderToUpdate);
            return newOrders;
        });
    }, [addToast]);
    

    const handleCreateWebhook = () => { setEditingWebhook(null); setIsWebhookModalOpen(true); };
    const handleEditWebhook = (webhook: Webhook) => { setEditingWebhook(webhook); setIsWebhookModalOpen(true); };
    const handleDeleteWebhook = (webhookId: string) => {
        setConfirmationState({ isOpen: true, title: 'Delete Webhook', message: 'Are you sure you want to delete this webhook? This action cannot be undone.', onConfirm: () => {
            setWebhooks(prev => prev.filter(wh => wh.id !== webhookId));
            logAndToast('warn', `Webhook ${webhookId} deleted.`, 'Webhook deleted.', { webhookId });
            setConfirmationState(prev => ({ ...prev, isOpen: false }));
        }});
    };
    const handleTestWebhook = useCallback((webhook: Webhook) => {
        logAndToast('info', `Test event triggered for webhook: ${webhook.name}.`, `Test for webhook "${webhook.name}" triggered!`, { webhookId: webhook.id, test: true });
    }, [addToast]);
    const handleSaveWebhook = (webhook: Webhook) => {
        const isUpdating = !!webhook.id;
        if (isUpdating) {
            setWebhooks(prev => prev.map(wh => wh.id === webhook.id ? webhook : wh));
        } else { 
            const newWebhook = { ...webhook, id: `wh-${Date.now()}` };
            setWebhooks(prev => [newWebhook, ...prev]);
        }
        setIsWebhookModalOpen(false);
        setEditingWebhook(null);
        addToast(isUpdating ? 'Webhook updated!' : 'Webhook created!', 'success');
    };
    
    const handleCreateTemplate = () => { setEditingTemplate(null); setIsTemplateModalOpen(true); };
    const handleEditTemplate = (template: MessageTemplate) => { setEditingTemplate(template); setIsTemplateModalOpen(true); };

    // Timeline handlers
    const openTimeline = useCallback(async (order: Order) => {
        setTimelineOrder(order);
        setTimelineLoading(true);
        setTimelineEvents([]);
        setTimelineNextOffset(null);
        try {
            const base = (process as any).env?.WA_SERVER_URL || (import.meta as any)?.env?.VITE_WA_SERVER_URL || 'http://localhost:4000';
            const resp = await fetch(`${base}/orders/events?orderId=${encodeURIComponent(order.id)}&limit=50`);
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const json = await resp.json();
            setTimelineEvents(json.events || []);
            setTimelineNextOffset(typeof json.nextOffset === 'number' ? json.nextOffset : null);
        } catch (e) {
            addToast('Failed to load order timeline', 'error');
        } finally {
            setTimelineLoading(false);
        }
    }, [addToast]);
    const loadMoreTimeline = useCallback(async () => {
        if (!timelineOrder || timelineNextOffset == null) return;
        setTimelineLoading(true);
        try {
            const base = (process as any).env?.WA_SERVER_URL || (import.meta as any)?.env?.VITE_WA_SERVER_URL || 'http://localhost:4000';
            const resp = await fetch(`${base}/orders/events?orderId=${encodeURIComponent(timelineOrder.id)}&limit=50&offset=${timelineNextOffset}`);
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const json = await resp.json();
            setTimelineEvents(prev => [...prev, ...(json.events || [])]);
            setTimelineNextOffset(typeof json.nextOffset === 'number' ? json.nextOffset : null);
        } catch (e) {
            addToast('Failed to load more events', 'error');
        } finally {
            setTimelineLoading(false);
        }
    }, [timelineOrder, timelineNextOffset, addToast]);
    const closeTimeline = useCallback(() => { setTimelineOrder(null); setTimelineEvents([]); setTimelineLoading(false); setTimelineNextOffset(null); }, []);
    const handleDeleteTemplate = (templateId: string) => {
        setConfirmationState({ isOpen: true, title: 'Delete Message Template', message: 'Are you sure you want to delete this message template? This could affect webhooks that use it.', onConfirm: () => {
            setMessageTemplates(prev => prev.filter(tmpl => tmpl.id !== templateId));
            logAndToast('warn', `Message template ${templateId} deleted.`, 'Template deleted.', { templateId });
            setConfirmationState(prev => ({ ...prev, isOpen: false }));
        }});
    };
    const handleSaveTemplate = (template: MessageTemplate) => {
        const isUpdating = !!template.id;
        if (isUpdating) {
            setMessageTemplates(prev => prev.map(tmpl => tmpl.id === template.id ? template : tmpl));
        } else { 
            const newTemplate = { ...template, id: `tmpl-${Date.now()}` };
            setMessageTemplates(prev => [newTemplate, ...prev]);
        }
        setIsTemplateModalOpen(false);
        setEditingTemplate(null);
        addToast(isUpdating ? 'Template updated!' : 'Template created!', 'success');
    };

    const handleSelectOrder = (orderId: string, isSelected: boolean) => {
        setSelectedOrders(prev => {
            const newSet = new Set(prev);
            isSelected ? newSet.add(orderId) : newSet.delete(orderId);
            return newSet;
        });
    };
    
    const handleSelectAllOrders = (isSelected: boolean) => {
        if (isSelected) {
            const allVisibleIds = filteredOrders.slice(0, visibleOrderCount).map(o => o.id);
            setSelectedOrders(new Set(allVisibleIds));
        } else {
            setSelectedOrders(new Set());
        }
    };
    

    // Live order status via SSE
    React.useEffect(() => {
        // Lazy import to avoid SSR issues
        import('../services/sseClient').then(mod => {
            const { startSse } = mod as any;
            const base = (process as any).env?.WA_SERVER_URL || (import.meta as any)?.env?.VITE_WA_SERVER_URL || 'http://localhost:4000';
            const sub = startSse(base, {
                onShopifyEvent: undefined,
                onWaStatus: undefined,
                onConnected: undefined,
                onError: undefined,
            });
            // Attach manual listener for order:update
            if (typeof window !== 'undefined' && (window as any).EventSource) {
                const es = new EventSource(`${base}/sse`);
                es.addEventListener('order:update', (e: MessageEvent) => {
                    try {
                        const data = JSON.parse((e as any).data);
                        if (!data?.orderId) return;
                        setOrders(prev => prev.map(o => o.id === String(data.orderId) ? { ...o, status: data.status || o.status, updatedAt: data.lastEventTs || new Date().toISOString() } : o));
                    } catch {}
                });
            }
            return () => { sub?.stop?.(); };
        }).catch(() => {});
    }, []);

    return {
        state: {
            orders, logs, webhooks, messageTemplates,
            currentView, isLogsModalOpen, isSidebarOpen, isFiltering,
            editingOrder, trackingOrder, editingWebhook, isWebhookModalOpen, editingTemplate, isTemplateModalOpen,
            filters, searchTerm, debouncedSearchTerm, visibleOrderCount, selectedOrders,
            confirmationState,
            timelineOrder, timelineEvents, timelineLoading,
            timelineNextOffset,
        },
        handlers: {
            setOrders, setLogs, setWebhooks, setMessageTemplates,
            setCurrentView, setIsLogsModalOpen, setIsSidebarOpen,
            setEditingOrder, setTrackingOrder, setEditingWebhook, setIsWebhookModalOpen, setEditingTemplate, setIsTemplateModalOpen,
            setFilters, setSearchTerm, setVisibleOrderCount, setSelectedOrders,
            setConfirmationState,
            handleFilterChange, handleResendMessage, handleBulkResend, handleSendMessage, handleRefreshTracking,
            handleCreateWebhook, handleEditWebhook, handleDeleteWebhook, handleTestWebhook, handleSaveWebhook,
            handleCreateTemplate, handleEditTemplate, handleDeleteTemplate, handleSaveTemplate,
            handleSelectOrder, handleSelectAllOrders,
            openTimeline, loadMoreTimeline, closeTimeline
        },
        derivedState: {
            stats,
            filteredOrders,
            uniqueAvailableVariables,
        }
    };
};