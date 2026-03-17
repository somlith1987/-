import React from 'react';
import { Tab, User } from '../types';
import { LayoutDashboard, UserPlus, Users, Settings, LogOut, FileText, Building2, History, ShieldAlert, FileBarChart } from 'lucide-react';

interface SidebarProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
  currentUser: User;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, currentUser, onLogout }) => {
  const menuItems = [
    { id: Tab.DASHBOARD, label: 'ພາບລວມ (Dashboard)', icon: LayoutDashboard },
    { id: Tab.EMPLOYERS, label: 'ຄຸ້ມຄອງຫົວໜ່ວຍ (Employers)', icon: Building2 },
    { id: Tab.REGISTER, label: 'ລົງທະບຽນ (Register)', icon: UserPlus },
    { id: Tab.LIST, label: 'ລາຍຊື່ແຮງງານ (List)', icon: Users },
    { id: Tab.REPORTS, label: 'ລາຍງານສະຖິຕິ (Reports)', icon: FileBarChart }, 
    { id: Tab.LOGS, label: 'ບັນທຶກການພິມ (Print Logs)', icon: History },
  ];

  if (currentUser.role === 'Committee') {
    menuItems.push({ id: Tab.USERS, label: 'ຄຸ້ມຄອງຜູ້ໃຊ້ (Users)', icon: ShieldAlert });
  }

  return (
    // Changed to h-full relative layout with a nice gradient background
    <div className="h-full bg-gradient-to-b from-slate-900 to-slate-800 text-white flex flex-col no-print">
      
      {/* Brand Header */}
      <div className="p-6 flex items-center gap-3 border-b border-slate-700/50">
        <div className="bg-gradient-to-br from-blue-500 to-blue-700 p-2.5 rounded-xl shadow-lg shadow-blue-900/50">
            <FileText size={24} className="text-white" />
        </div>
        <div>
            <h1 className="font-bold text-lg leading-tight tracking-wide">WorkPermit</h1>
            <p className="text-[10px] text-slate-400 font-medium tracking-wider uppercase">Lao PDR System</p>
        </div>
      </div>
      
      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto custom-scrollbar">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-4 md:py-3.5 rounded-xl transition-all duration-200 group relative
                ${isActive 
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40 translate-x-1' 
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
            >
              {isActive && <div className="absolute left-0 h-8 w-1 bg-white/30 rounded-r-full"></div>}
              <Icon size={20} className={isActive ? 'text-white' : 'text-slate-500 group-hover:text-white transition-colors'} />
              <span className="font-bold text-sm tracking-wide">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Footer Actions */}
      <div className="p-4 border-t border-slate-700/50 bg-slate-900/50">
        <button 
            onClick={() => setActiveTab(Tab.SETTINGS)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition mb-2
                ${activeTab === Tab.SETTINGS
                  ? 'bg-slate-700 text-white' 
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
        >
            <Settings size={20} />
            <span className="font-medium text-sm">ຕັ້ງຄ່າ (Settings)</span>
        </button>
        <button 
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 text-red-400 hover:text-red-300 hover:bg-red-900/20 rounded-xl transition"
        >
            <LogOut size={20} />
            <span className="font-medium text-sm">ອອກຈາກລະບົບ (Logout)</span>
        </button>
      </div>
    </div>
  );
};