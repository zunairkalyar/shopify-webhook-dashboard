import React from 'react';
import { Order } from '../types';
import Modal from './Modal';
import { IconTruck, IconCheckCircle } from './Icons';

interface TrackingModalProps {
    order: Order | null;
    onClose: () => void;
    onRefreshTracking: (orderId: string) => void;
}

const TimelineItem = ({ status, location, timestamp, isLast, isDelivered }) => {
    return (
        <li className="relative flex items-start pb-8">
            <div className="flex flex-col items-center mr-4">
                <div 
                    className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center
                    ${isDelivered ? 'bg-green-500' : 'bg-blue-500'}
                `}>
                   {isDelivered ? <IconCheckCircle className="w-5 h-5 text-white"/> : <IconTruck className="w-5 h-5 text-white" />}
                </div>
                {!isLast && <div className="w-px h-full bg-slate-300 dark:bg-slate-600 mt-2"></div>}
            </div>
            <div className="pt-1">
                <p className="font-semibold text-slate-800 dark:text-white">{status}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">{location}</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{new Date(timestamp).toLocaleString()}</p>
            </div>
        </li>
    );
};

const TrackingModal: React.FC<TrackingModalProps> = ({ order, onClose, onRefreshTracking }) => {
    if (!order) {
        return null;
    }

    const isDelivered = order.status === 'Delivered';

    return (
        <Modal isOpen={!!order} onClose={onClose} title={`Tracking for Order #${order.id}`}>
            <div className="space-y-4">
                <div>
                    <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400">Tracking Number</h4>
                    <p className="font-mono text-lg text-indigo-600 dark:text-indigo-400 bg-slate-100 dark:bg-slate-700 p-2 rounded-md inline-block">{order.trackingNumber}</p>
                </div>
                <div>
                    <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Shipment History</h4>
                    <div className="max-h-80 overflow-y-auto pr-2">
                        {order.trackingHistory && order.trackingHistory.length > 0 ? (
                            <ul>
                                {[...order.trackingHistory].reverse().map((history, index) => (
                                    <TimelineItem
                                        key={index}
                                        status={history.status}
                                        location={history.location}
                                        timestamp={history.timestamp}
                                        isLast={index === order.trackingHistory.length - 1}
                                        isDelivered={history.status === 'Delivered Successfully'}
                                    />
                                ))}
                            </ul>
                        ) : (
                            <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-8">
                                No tracking history available yet. Try refreshing the status.
                            </p>
                        )}
                    </div>
                </div>
            </div>
             <div className="flex justify-end gap-2 pt-4 mt-4 border-t border-slate-200 dark:border-slate-700">
                <button 
                    type="button" 
                    onClick={onClose} 
                    className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 border border-transparent rounded-md hover:bg-slate-200 dark:bg-slate-600 dark:text-slate-200 dark:hover:bg-slate-500"
                >
                    Close
                </button>
                <button
                    type="button"
                    onClick={() => onRefreshTracking(order.id)}
                    disabled={isDelivered}
                    className="inline-flex justify-center px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-md shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400 disabled:cursor-not-allowed"
                >
                    Refresh Status
                </button>
            </div>
        </Modal>
    );
};

export default TrackingModal;