import React, { useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Order } from '../types';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

interface OrderChartProps {
  orders: Order[];
}

const OrderChart: React.FC<OrderChartProps> = ({ orders }) => {
  const isDarkMode = typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false;

  const chartData = useMemo(() => {
    const dataByDate: { [key: string]: number } = {};
    const today = new Date();
    const thirtyDaysAgo = new Date(new Date().setDate(today.getDate() - 30));

    // Initialize last 30 days with 0 orders
    for (let i = 0; i < 30; i++) {
        const date = new Date(new Date().setDate(today.getDate() - i));
        const dateString = date.toISOString().split('T')[0];
        dataByDate[dateString] = 0;
    }

    orders.forEach(order => {
      const orderDate = new Date(order.createdAt);
      if (orderDate >= thirtyDaysAgo) {
        const dateString = orderDate.toISOString().split('T')[0];
        if (dataByDate[dateString] !== undefined) {
             dataByDate[dateString] = (dataByDate[dateString] || 0) + 1;
        }
      }
    });

    const sortedDates = Object.keys(dataByDate).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
    
    const labels = sortedDates.map(dateStr => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    });
    const data = sortedDates.map(date => dataByDate[date]);

    return {
      labels,
      datasets: [
        {
          label: 'Orders',
          data,
          backgroundColor: 'rgba(79, 70, 229, 0.6)', // Indigo-600 with opacity
          borderColor: 'rgba(79, 70, 229, 1)', // Indigo-600
          borderWidth: 1,
          borderRadius: 4,
          hoverBackgroundColor: 'rgba(99, 102, 241, 0.8)', // Indigo-500 with opacity
        },
      ],
    };
  }, [orders]);

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: true,
        text: 'Orders in Last 30 Days',
        color: isDarkMode ? '#cbd5e1' : '#334155', // slate-300 / slate-700
        font: {
            size: 16,
            weight: 'bold',
        }
      },
       tooltip: {
        backgroundColor: isDarkMode ? '#1e293b' : '#ffffff', // slate-800 / white
        titleColor: isDarkMode ? '#f1f5f9' : '#334155', // slate-100 / slate-700
        bodyColor: isDarkMode ? '#f1f5f9' : '#334155',
        borderColor: isDarkMode ? '#475569' : '#e2e8f0', // slate-600 / slate-200
        borderWidth: 1,
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          color: isDarkMode ? '#94a3b8' : '#64748b', // slate-400 / slate-500
          precision: 0,
        },
        grid: {
           color: isDarkMode ? 'rgba(71, 85, 105, 0.5)' : 'rgba(203, 213, 225, 0.5)', // slate-700 / slate-300
        }
      },
      x: {
        ticks: {
          color: isDarkMode ? '#94a3b8' : '#64748b', // slate-400 / slate-500
        },
        grid: {
          display: false,
        }
      },
    },
  };

  return (
    <div style={{ height: '300px' }}>
      <Bar options={options} data={chartData} />
    </div>
  );
};

export default OrderChart;
