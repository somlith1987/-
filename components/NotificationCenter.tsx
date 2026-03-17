import React, { useState, useRef, useEffect } from 'react';
import { Bell, Check, Trash2, X } from 'lucide-react';
import { AppNotification, User } from '../types';

interface NotificationCenterProps {
  notifications: AppNotification[];
  onMarkAsRead: (id: string) => void;
  onClearAll: () => void;
  onDelete: (id: string) => void;
  currentUser: User | null;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({ notifications, onMarkAsRead, onClearAll, onDelete, currentUser }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter(n => !n.isRead).length;
  const canDelete = currentUser?.role === 'HeadOfSector' || currentUser?.role === 'Committee';

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAsRead = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onMarkAsRead(id);
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(id);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-full hover:bg-gray-100 transition text-gray-600 hover:text-blue-600"
      >
        <Bell size={24} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 md:w-96 bg-white rounded-xl shadow-2xl border border-gray-100 z-50 animate-fade-in overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
            <h3 className="font-bold text-gray-800 text-sm">ການແຈ້ງເຕືອນ (Notifications)</h3>
            {notifications.length > 0 && canDelete && (
              <button 
                onClick={onClearAll}
                className="text-xs text-red-500 hover:text-red-700 font-medium flex items-center gap-1"
              >
                <Trash2 size={12} /> ລຶບທັງໝົດ (Clear All)
              </button>
            )}
          </div>

          <div className="max-h-[400px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-400 flex flex-col items-center gap-2">
                <Bell size={32} className="opacity-20" />
                <p className="text-sm">ບໍ່ມີການແຈ້ງເຕືອນໃໝ່</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {notifications.map(notification => (
                  <div 
                    key={notification.id} 
                    className={`p-4 hover:bg-blue-50 transition cursor-pointer relative group ${!notification.isRead ? 'bg-blue-50/50' : ''}`}
                    onClick={() => onMarkAsRead(notification.id)}
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${!notification.isRead ? 'bg-blue-500' : 'bg-transparent'}`}></div>
                      <div className="flex-1">
                        <p className={`text-sm ${!notification.isRead ? 'font-bold text-gray-800' : 'text-gray-600'}`}>
                          {notification.message}
                        </p>
                        <p className="text-[10px] text-gray-400 mt-1 font-mono">
                          {notification.timestamp}
                        </p>
                      </div>
                      <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {!notification.isRead && (
                            <button 
                                onClick={(e) => handleMarkAsRead(notification.id, e)}
                                className="p-1 text-blue-500 hover:bg-blue-100 rounded-full"
                                title="Mark as read"
                            >
                                <Check size={14} />
                            </button>
                        )}
                        {canDelete && (
                            <button 
                                onClick={(e) => handleDelete(notification.id, e)}
                                className="p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full"
                                title="Delete"
                            >
                                <X size={14} />
                            </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <div className="p-2 bg-gray-50 border-t border-gray-100 text-center">
            <p className="text-[10px] text-gray-400">ການແຈ້ງເຕືອນພາຍໃນລະບົບ (Internal System Notifications)</p>
          </div>
        </div>
      )}
    </div>
  );
};
