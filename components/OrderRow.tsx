
import React from 'react';
import { Order, OrderStatus, MessageStatus } from '../types';
import { IconPencil, IconArrowPath, IconTruck } from './Icons';
import { IconEye } from './Icons';


interface OrderRowProps {
  order: Order;
  onEditMessage: (order: Order) => void;
  onResendMessage: (orderId: string) => void;
  onTrackOrder: (order: Order) => void;
  onOpenTimeline?: (order: Order) => void;
  searchTerm?: string;
  isSelected: boolean;
  onSelect: (isSelected: boolean) => void;
}

const getStatusBadgeClass = (status: OrderStatus | MessageStatus) => {
    switch(status) {
        case OrderStatus.Created:
        case MessageStatus.Queued:
            return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300';
        case OrderStatus.Confirmed:
        case MessageStatus.Pending:
            return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
        case OrderStatus.Dispatched:
            return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300';
        case OrderStatus.Delivered:
        case MessageStatus.Sent:
            return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
        case OrderStatus.Canceled:
        case MessageStatus.Failed:
            return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
        default:
            return 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300';
    }
};

const HighlightedText = ({ text, highlight }) => {
    if (!highlight || !text) return <>{text}</>;
    const parts = text.split(new RegExp(`(${highlight})`, 'gi'));
    return (
        <span>
            {parts.map((part, i) =>
                part.toLowerCase() === highlight.toLowerCase() ? (
                    <span key={i} className="bg-yellow-200 dark:bg-yellow-700 rounded-sm px-0.5">{part}</span>
                ) : (
                    part
                )
            )}
        </span>
    );
};

const OrderRow: React.FC<OrderRowProps> = ({ order, onEditMessage, onResendMessage, onTrackOrder, onOpenTimeline, searchTerm, isSelected, onSelect }) => {
  return (
    <tr className={isSelected ? 'bg-indigo-50 dark:bg-slate-900/50' : ''}>
      <td className="px-6 py-4 whitespace-nowrap">
        <input 
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-500 dark:bg-slate-600 dark:checked:bg-indigo-500"
            checked={isSelected}
            onChange={(e) => onSelect(e.target.checked)}
            aria-label={`Select order ${order.id}`}
        />
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm font-medium text-slate-900 dark:text-white">
          <HighlightedText text={order.id} highlight={searchTerm} />
        </div>
         {order.trackingNumber && (
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                TN: <HighlightedText text={order.trackingNumber} highlight={searchTerm} />
            </div>
        )}
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm text-slate-900 dark:text-white">
          <HighlightedText text={order.customer.name} highlight={searchTerm} />
        </div>
        <div className="text-sm text-slate-500 dark:text-slate-400">{order.customer.email}</div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(order.status)}`}>
          {order.status}
        </span>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(order.messageStatus)}`}>
          {order.messageStatus}
        </span>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">
        {new Date(order.updatedAt).toLocaleString()}
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
        <div className="flex items-center justify-end gap-x-4">
            {order.trackingNumber && (
                <button onClick={() => onTrackOrder(order)} className="flex items-center gap-1.5 text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 transition-colors" title="Track Shipment">
                    <IconTruck className="w-4 h-4" />
                    <span className="hidden sm:inline">Track</span>
                </button>
            )}
            <button onClick={() => onEditMessage(order)} className="flex items-center gap-1.5 text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors" title="Edit Message">
                <IconPencil className="w-4 h-4" />
                 <span className="hidden sm:inline">Edit</span>
            </button>
            <button onClick={() => onResendMessage(order.id)} className="flex items-center gap-1.5 text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300 transition-colors" title="Resend Message">
                <IconArrowPath className="w-4 h-4" />
                 <span className="hidden sm:inline">Resend</span>
            </button>
            {onOpenTimeline && (
              <button onClick={() => onOpenTimeline(order)} className="flex items-center gap-1.5 text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-colors" title="View Timeline">
                <IconEye className="w-4 h-4" />
                <span className="hidden sm:inline">Timeline</span>
              </button>
            )}
        </div>
      </td>
    </tr>
  );
};

export default OrderRow;
