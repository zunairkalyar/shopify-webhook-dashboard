
import React, { useState } from 'react';
import NavLink from './NavLink';
import { getStatus } from '../services/waClient';
import { 
    IconDashboard, 
    IconWhatsapp, 
    IconShopifyBag, 
    IconChevronDown,
    IconCrossSell,
    IconCourier,
    IconPackage,
    IconEnvelope,
    IconInfoCircle
} from './Icons';

interface SidebarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, onNavigate, isOpen, onClose }) => {
  const [isShopifyOpen, setIsShopifyOpen] = useState(true);
  const [waStatus, setWaStatus] = useState<'open' | 'connecting' | 'close' | 'init' | string>('init');

  React.useEffect(() => {
    let t: any;
    const poll = async () => {
      try {
        const s = await getStatus();
        setWaStatus(s.status);
      } catch {}
      t = setTimeout(poll, 4000);
    };
    poll();
    return () => t && clearTimeout(t);
  }, []);

  const handleNavigate = (view: string) => {
    onNavigate(view);
    // also sync to URL so deep links remain consistent
    const params = new URLSearchParams(window.location.search);
    params.set('view', view);
    window.history.replaceState(null, '', `?${params.toString()}`);
    onClose(); // Close sidebar on navigation in mobile view
  };

  return (
    <>
      <div 
        className={`fixed inset-0 z-30 bg-black bg-opacity-50 lg:hidden transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
        aria-hidden="true"
      ></div>
      <aside className={`fixed top-0 left-0 z-40 w-64 h-screen transition-transform lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full px-3 py-5 overflow-y-auto bg-white border-r border-slate-200 dark:bg-slate-800 dark:border-slate-700">
            {/* User Profile */}
            <div className="p-4 mb-4 bg-white rounded-lg shadow-md dark:bg-slate-700">
                <div className="flex items-center">
                    <div className="w-10 h-10 bg-slate-200 dark:bg-slate-600 rounded-full flex items-center justify-center font-bold text-slate-500">H</div>
                    <div className="ml-3">
                        <p className="text-sm font-semibold text-slate-800 dark:text-white">Hassan Kalyar</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">zundirkalyar10@gmail.com</p>
                    </div>
                </div>
                <div className="mt-4 p-3 bg-slate-50 dark:bg-slate-600 rounded-lg text-center">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Remaining Orders</p>
                    <p className="text-xl font-bold text-slate-800 dark:text-white">0</p>
                </div>
            </div>

            <ul className="space-y-2 font-medium flex-1">
                <li>
                    <p className="px-2 py-1 text-xs font-semibold text-slate-400 uppercase">Dashboard</p>
                    <NavLink icon={<IconDashboard className="w-5 h-5"/>} label="Dashboard" isActive={currentView === 'Dashboard'} onClick={() => handleNavigate('Dashboard')} />
                </li>
                
                <li>
                    <p className="px-2 py-1 text-xs font-semibold text-slate-400 uppercase">Messages</p>
                    <NavLink icon={<IconWhatsapp className="w-5 h-5"/>} label="Whatsapp" isActive={currentView === 'Whatsapp'} onClick={() => handleNavigate('Whatsapp')}>
                        <span className={`inline-flex items-center justify-center px-2 py-0.5 ml-3 text-xs font-medium rounded-full ${waStatus === 'open' ? 'bg-green-100 text-green-700' : 'bg-slate-200 dark:bg-slate-700 dark:text-slate-300'}`}>{waStatus === 'open' ? '●' : '›'}</span>
                    </NavLink>
                </li>
                
                <li>
                    <p className="px-2 py-1 text-xs font-semibold text-slate-400 uppercase">Shopify Management</p>
                    <NavLink 
                        icon={<IconShopifyBag className="w-5 h-5"/>} 
                        label="Orders" 
                        isActive={isShopifyOpen || currentView.startsWith('Orders') || currentView === 'Shopify Messages'} 
                        onClick={() => setIsShopifyOpen(!isShopifyOpen)}
                    >
                        <IconChevronDown className={`w-4 h-4 transition-transform ${isShopifyOpen ? 'rotate-180' : ''}`} />
                    </NavLink>
                    {isShopifyOpen && (
                        <ul className="py-1 space-y-1">
                            <li><NavLink icon={<span className="w-5 h-5 flex items-center justify-center">•</span>} label="All Orders" isActive={currentView === 'Orders - All'} onClick={() => handleNavigate('Orders - All')} isSubmenu /></li>
                            <li><NavLink icon={<span className="w-5 h-5 flex items-center justify-center">•</span>} label="New Orders" isActive={currentView === 'Orders - New'} onClick={() => handleNavigate('Orders - New')} isSubmenu /></li>
                            <li><NavLink icon={<span className="w-5 h-5 flex items-center justify-center">•</span>} label="Dispatched" isActive={currentView === 'Orders - Dispatched'} onClick={() => handleNavigate('Orders - Dispatched')} isSubmenu /></li>
                            <li><NavLink icon={<span className="w-5 h-5 flex items-center justify-center">•</span>} label="Canceled" isActive={currentView === 'Orders - Canceled'} onClick={() => handleNavigate('Orders - Canceled')} isSubmenu /></li>
                        </ul>
                    )}
                </li>

                <li><NavLink icon={<IconEnvelope className="w-5 h-5"/>} label="Message Templates" isActive={currentView === 'Message Templates'} onClick={() => handleNavigate('Message Templates')} /></li>

                <li><NavLink icon={<IconCrossSell className="w-5 h-5"/>} label="Cross Sell" isActive={currentView === 'Cross Sell'} onClick={() => handleNavigate('Cross Sell')} /></li>
                <li><NavLink icon={<IconEnvelope className="w-5 h-5"/>} label="Campaigns" isActive={currentView === 'Campaigns'} onClick={() => handleNavigate('Campaigns')} /></li>
                <li>
                    <NavLink icon={<IconCourier className="w-5 h-5"/>} label="Webhooks" isActive={currentView === 'Webhooks'} onClick={() => handleNavigate('Webhooks')}>
                    </NavLink>
                </li>

                <li>
                    <p className="px-2 py-1 text-xs font-semibold text-slate-400 uppercase">Subscriptions</p>
                     <NavLink icon={<IconPackage className="w-5 h-5"/>} label="Packages" isActive={currentView === 'Packages'} onClick={() => handleNavigate('Packages')} />
                </li>

                <li>
                    <p className="px-2 py-1 text-xs font-semibold text-slate-400 uppercase">System</p>
                    <NavLink icon={<IconInfoCircle className="w-5 h-5"/>} label="Settings" isActive={currentView === 'Settings'} onClick={() => handleNavigate('Settings')} />
                </li>
            </ul>
        </div>
    </aside>
    </>
  );
};

export default Sidebar;
