import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  type?: 'danger' | 'warning' | 'info';
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  message,
  confirmText = 'ຢືນຢັນ',
  cancelText = 'ຍົກເລີກ',
  onConfirm,
  onCancel,
  type = 'warning'
}) => {
  if (!isOpen) return null;

  const colors = {
    danger: {
      bg: 'bg-red-100',
      text: 'text-red-600',
      button: 'bg-red-600 hover:bg-red-700 shadow-red-900/20',
      icon: <AlertTriangle size={28} />
    },
    warning: {
      bg: 'bg-amber-100',
      text: 'text-amber-600',
      button: 'bg-amber-600 hover:bg-amber-700 shadow-amber-900/20',
      icon: <AlertTriangle size={28} />
    },
    info: {
      bg: 'bg-blue-100',
      text: 'text-blue-600',
      button: 'bg-blue-600 hover:bg-blue-700 shadow-blue-900/20',
      icon: <AlertTriangle size={28} />
    }
  };

  const activeColor = colors[type];

  return (
    <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-t-[2rem] sm:rounded-2xl shadow-2xl w-full max-w-sm border border-gray-200 overflow-hidden animate-slide-up sm:animate-fade-in">
        {/* Drag Handle for mobile */}
        <div className="w-full flex justify-center pt-3 pb-1 sm:hidden">
          <div className="w-12 h-1.5 bg-gray-200 rounded-full"></div>
        </div>
        
        <div className="p-6 flex flex-col items-center text-center gap-4">
          <div className={`w-14 h-14 ${activeColor.bg} ${activeColor.text} rounded-full flex items-center justify-center animate-pulse`}>
            {activeColor.icon}
          </div>
          <div>
            <h3 className="text-xl font-black text-gray-900">{title}</h3>
            <p className="text-sm text-gray-500 mt-2 leading-relaxed whitespace-pre-wrap">
              {message}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full mt-4">
            <button 
              type="button"
              onClick={onCancel}
              className="flex-1 px-6 py-3 border border-gray-200 rounded-xl text-gray-600 font-bold hover:bg-gray-50 transition active:scale-95 order-2 sm:order-1"
            >
              {cancelText}
            </button>
            <button 
              type="button"
              onClick={onConfirm}
              className={`flex-1 px-6 py-3 ${activeColor.button} text-white rounded-xl font-bold transition shadow-lg active:scale-95 order-1 sm:order-2`}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
