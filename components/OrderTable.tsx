
import React from 'react';
import { Order } from '../types';
import OrderRow from './OrderRow';
import OrderRowSkeleton from './OrderRowSkeleton';
import { IconSearch } from './Icons';

interface OrderTableProps {
  orders: Order[];
  onEditMessage: (order: Order) => void;
  onResendMessage: (orderId: string) => void;
  onTrackOrder: (order: Order) => void;
  onOpenTimeline?: (order: Order) => void;
  searchTerm?: string;
  isLoading?: boolean;
  selectedOrders: Set<string>;
  onSelectOrder: (orderId: string, isSelected: boolean) => void;
  onSelectAll: (isSelected: boolean) => void;
  isAllSelected: boolean;
}

const OrderTableComponent: React.FC<OrderTableProps> = ({
  orders,
  onEditMessage,
  onResendMessage,
  onTrackOrder,
  onOpenTimeline,
  searchTerm,
  isLoading,
  selectedOrders,
  onSelectOrder,
  onSelectAll,
  isAllSelected,
}) => {
  return (
    <div className="overflow-x-auto bg-white rounded-lg shadow-md dark:bg-slate-800">
      <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
        <thead className="bg-slate-50 dark:bg-slate-700">
          <tr>
            <th scope="col" className="relative px-6 py-3 w-12">
              <input 
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-500 dark:bg-slate-600 dark:checked:bg-indigo-500"
                checked={isAllSelected}
                onChange={(e) => onSelectAll(e.target.checked)}
                aria-label="Select all orders"
              />
            </th>
            <th scope="col" className="px-6 py-3 text-xs font-medium tracking-wider text-left text-slate-500 uppercase dark:text-slate-300">Order ID</th>
            <th scope="col" className="px-6 py-3 text-xs font-medium tracking-wider text-left text-slate-500 uppercase dark:text-slate-300">Customer</th>
            <th scope="col" className="px-6 py-3 text-xs font-medium tracking-wider text-left text-slate-500 uppercase dark:text-slate-300">Order Status</th>
            <th scope="col" className="px-6 py-3 text-xs font-medium tracking-wider text-left text-slate-500 uppercase dark:text-slate-300">Message Status</th>
            <th scope="col" className="px-6 py-3 text-xs font-medium tracking-wider text-left text-slate-500 uppercase dark:text-slate-300">Last Updated</th>
            <th scope="col" className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-slate-200 dark:bg-slate-800 dark:divide-slate-700">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => <OrderRowSkeleton key={i} />)
          ) : orders.length > 0 ? (
            orders.map(order => (
              <OrderRow 
                key={order.id} 
                order={order} 
                onEditMessage={onEditMessage} 
                onResendMessage={onResendMessage} 
                onTrackOrder={onTrackOrder}
                onOpenTimeline={onOpenTimeline}
                searchTerm={searchTerm}
                isSelected={selectedOrders.has(order.id)}
                onSelect={isSelected => onSelectOrder(order.id, isSelected)}
              />
            ))
          ) : (
            <tr>
              <td colSpan={7} className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">
                <div className="flex flex-col items-center justify-center">
                    <IconSearch className="w-12 h-12 text-slate-400" />
                    <h3 className="mt-2 text-lg font-medium text-slate-800 dark:text-slate-300">No Orders Found</h3>
                    <p className="mt-1 text-sm">Try adjusting your search or filter criteria.</p>
                </div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

const OrderTable = React.memo(OrderTableComponent);

export default OrderTable;
