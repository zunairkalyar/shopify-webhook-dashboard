import React from 'react';
import { Order } from '../types';
import StatCard from './StatCard';
import OrderTable from './OrderTable';
import OrderChart from './OrderChart';
import { IconChartBar, IconCheckCircle, IconExclamation, IconPaperAirplane } from './Icons';

interface DashboardViewProps {
  orders: Order[];
  stats: {
    totalOrders: number;
    messagesSent: number;
    pending: number;
    errors: number;
  };
  onEditMessage: (order: Order) => void;
  onResendMessage: (orderId: string) => void;
  onTrackOrder: (order: Order) => void;
  searchTerm?: string;
}

const DashboardView: React.FC<DashboardViewProps> = ({ orders, stats, onEditMessage, onResendMessage, onTrackOrder, searchTerm }) => {
  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);
    
  return (
    <div className="space-y-8">
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Orders" value={stats.totalOrders} icon={<IconChartBar />} />
        <StatCard title="Messages Sent" value={stats.messagesSent} icon={<IconCheckCircle />} color="text-green-500" />
        <StatCard title="Pending/Queued" value={stats.pending} icon={<IconPaperAirplane />} color="text-sky-500" />
        <StatCard title="Failed Messages" value={stats.errors} icon={<IconExclamation />} color="text-red-500" />
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-4 text-slate-800 dark:text-white">Recent Activity</h2>
        <div className="p-4 bg-white rounded-lg shadow-md dark:bg-slate-800">
            <OrderChart orders={orders} />
        </div>
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-4 text-slate-800 dark:text-white">Recent Orders</h2>
        <OrderTable 
            orders={recentOrders} 
            onEditMessage={onEditMessage} 
            onResendMessage={onResendMessage} 
            onTrackOrder={onTrackOrder}
            searchTerm={searchTerm}
            isLoading={false}
            selectedOrders={new Set()}
            onSelectOrder={()=>{}}
            onSelectAll={()=>{}}
            isAllSelected={false}
        />
      </div>
    </div>
  );
};

export default DashboardView;