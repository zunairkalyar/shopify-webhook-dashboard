
import React from 'react';
import SkeletonLoader from './SkeletonLoader';

const OrderRowSkeleton: React.FC = () => (
    <tr>
        <td className="px-6 py-4 whitespace-nowrap"><SkeletonLoader className="h-4 w-4 rounded" /></td>
        <td className="px-6 py-4 whitespace-nowrap"><SkeletonLoader className="h-4 w-24" /></td>
        <td className="px-6 py-4 whitespace-nowrap">
            <SkeletonLoader className="h-4 w-32 mb-2" />
            <SkeletonLoader className="h-3 w-40" />
        </td>
        <td className="px-6 py-4 whitespace-nowrap"><SkeletonLoader className="h-5 w-20 rounded-full" /></td>
        <td className="px-6 py-4 whitespace-nowrap"><SkeletonLoader className="h-5 w-20 rounded-full" /></td>
        <td className="px-6 py-4 whitespace-nowrap"><SkeletonLoader className="h-4 w-40" /></td>
        <td className="px-6 py-4 whitespace-nowrap"><SkeletonLoader className="h-6 w-28" /></td>
    </tr>
);

export default OrderRowSkeleton;
