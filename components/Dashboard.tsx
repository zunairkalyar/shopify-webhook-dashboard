import React from 'react';
import Header from './Header';
import Sidebar from './Sidebar';
import WebhooksView from './WebhooksView';
import PlaceholderView from './PlaceholderView';
import WhatsappView from './WhatsappView';
import DashboardView from './DashboardView';
import LogsModal from './LogsModal';
import EditMessageModal from './EditMessageModal';
import FilterControls from './FilterControls';
import OrderTable from './OrderTable';
import WebhookModal from './WebhookModal';
import TrackingModal from './TrackingModal';
import OrderTimelineModal from './OrderTimelineModal';
import MessageTemplatesView from './MessageTemplatesView';
import TemplateModal from './TemplateModal';
import CampaignsView from './CampaignsView';
import ConfirmationModal from './ConfirmationModal';
import BulkActionsToolbar from './BulkActionsToolbar';
import { useDashboardState } from '../hooks/useDashboardState';

interface DashboardProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  addToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const Dashboard: React.FC<DashboardProps> = ({ theme, onToggleTheme, addToast }) => {
  const {
    state,
    handlers,
    derivedState
  } = useDashboardState(addToast);

  const renderMainContent = () => {
    switch (state.currentView) {
      case 'Dashboard':
        return (
          <DashboardView 
            orders={state.orders}
            stats={derivedState.stats}
            onEditMessage={handlers.setEditingOrder}
            onResendMessage={handlers.handleResendMessage}
            onTrackOrder={handlers.setTrackingOrder}
            searchTerm={state.debouncedSearchTerm}
          />
        );
      case 'Orders - All':
      case 'Orders - New':
      case 'Orders - Dispatched':
      case 'Orders - Canceled':
        const sourceOrders = state.currentView === 'Orders - New'
            ? derivedState.filteredOrders.filter(o => o.status === 'Created' || o.status === 'Confirmed')
            : state.currentView === 'Orders - Dispatched'
            ? derivedState.filteredOrders.filter(o => o.status === 'Dispatched')
            : state.currentView === 'Orders - Canceled'
            ? derivedState.filteredOrders.filter(o => o.status === 'Canceled')
            : derivedState.filteredOrders;
        const paginatedOrders = sourceOrders.slice(0, state.visibleOrderCount);
        return (
            <>
                <FilterControls filters={state.filters} onFilterChange={handlers.handleFilterChange} />
                <div className="mt-8">
                    <OrderTable 
                        orders={paginatedOrders}
                        onEditMessage={handlers.setEditingOrder}
                        onResendMessage={handlers.handleResendMessage}
                        onTrackOrder={handlers.setTrackingOrder}
                        searchTerm={state.debouncedSearchTerm}
                        isLoading={state.isFiltering}
                        selectedOrders={state.selectedOrders}
                        onSelectOrder={handlers.handleSelectOrder}
                        onSelectAll={handlers.handleSelectAllOrders}
                        isAllSelected={state.selectedOrders.size > 0 && state.selectedOrders.size === paginatedOrders.length}
                        onOpenTimeline={handlers.openTimeline}
                    />
                    {state.visibleOrderCount < derivedState.filteredOrders.length && !state.isFiltering && (
                        <div className="mt-6 text-center">
                            <button
                                onClick={() => handlers.setVisibleOrderCount(prev => prev + 10)}
                                className="px-6 py-2 font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                            >
                                Load More
                            </button>
                        </div>
                    )}
                </div>
            </>
        );
      case 'Webhooks':
        return <WebhooksView webhooks={state.webhooks} onEdit={handlers.handleEditWebhook} onDelete={handlers.handleDeleteWebhook} onCreate={handlers.handleCreateWebhook} onTest={handlers.handleTestWebhook} />;
      case 'Message Templates':
        return <MessageTemplatesView templates={state.messageTemplates} onEdit={handlers.handleEditTemplate} onDelete={handlers.handleDeleteTemplate} onCreate={handlers.handleCreateTemplate} />;
      case 'Campaigns':
        return <CampaignsView />;
      case 'Whatsapp':
        return <WhatsappView addToast={addToast} />;
      case 'Cross Sell':
      case 'Packages':
        return <PlaceholderView title={state.currentView} />;
      case 'Settings':
        return <SettingsView />;
      default:
        return <PlaceholderView title="Not Found" />;
    }
  };

  return (
    <div className="flex bg-gray-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 min-h-screen">
      <Sidebar 
        currentView={state.currentView} 
        onNavigate={handlers.setCurrentView}
        isOpen={state.isSidebarOpen}
        onClose={() => handlers.setIsSidebarOpen(false)}
      />
      <div className="flex-1 lg:ml-64 transition-all duration-300">
        <Header 
            onToggleSidebar={() => handlers.setIsSidebarOpen(!state.isSidebarOpen)}
            onToggleTheme={onToggleTheme}
            theme={theme}
            onViewLogs={() => handlers.setIsLogsModalOpen(true)}
            onSearch={handlers.setSearchTerm}
            searchTerm={state.searchTerm}
        />
        <main className="p-4 sm:p-6 lg:p-8">
          {renderMainContent()}
        </main>
      </div>

      <ConfirmationModal
        isOpen={state.confirmationState.isOpen}
        title={state.confirmationState.title}
        message={state.confirmationState.message}
        onConfirm={state.confirmationState.onConfirm}
        onClose={() => handlers.setConfirmationState(prev => ({ ...prev, isOpen: false }))}
      />
      
      <LogsModal 
        isOpen={state.isLogsModalOpen} 
        onClose={() => handlers.setIsLogsModalOpen(false)}
        logs={state.logs}
        addToast={addToast}
      />
      
      <EditMessageModal 
        order={state.editingOrder}
        onClose={() => handlers.setEditingOrder(null)}
        onSendMessage={handlers.handleSendMessage}
        addToast={addToast}
        templates={state.messageTemplates}
      />

      <WebhookModal
        isOpen={state.isWebhookModalOpen}
        onClose={() => { handlers.setIsWebhookModalOpen(false); handlers.setEditingWebhook(null); }}
        onSave={handlers.handleSaveWebhook}
        webhook={state.editingWebhook}
        addToast={addToast}
      />

      <TemplateModal
        isOpen={state.isTemplateModalOpen}
        onClose={() => { handlers.setIsTemplateModalOpen(false); handlers.setEditingTemplate(null); }}
        onSave={handlers.handleSaveTemplate}
        template={state.editingTemplate}
        addToast={addToast}
        availableVariables={derivedState.uniqueAvailableVariables}
        existingCategories={[...new Set(state.messageTemplates.map(t => t.category))]}
      />
      
      <TrackingModal
        order={state.trackingOrder}
        onClose={() => handlers.setTrackingOrder(null)}
        onRefreshTracking={handlers.handleRefreshTracking}
      />

      cOrderTimelineModal
        order={state.timelineOrder}
        events={state.timelineEvents}
        isLoading={state.timelineLoading}
        hasMore={state.timelineNextOffset != null}
        onLoadMore={handlers.loadMoreTimeline}
        onClose={handlers.closeTimeline}
      /e

      <BulkActionsToolbar
        selectedCount={state.selectedOrders.size}
        onClear={() => handlers.setSelectedOrders(new Set())}
        onBulkResend={handlers.handleBulkResend}
      />
    </div>
  );
};

export default Dashboard;