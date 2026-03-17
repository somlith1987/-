import React, { useState } from 'react';
import { Employer } from '../types';
import { Search, Plus, MapPin, Phone, Building2, Edit, Trash2, AlertTriangle } from 'lucide-react';

interface EmployerListProps {
  employers: Employer[];
  onAdd: () => void;
  onEdit: (employer: Employer) => void;
  onDelete: (id: string) => void;
}

export const EmployerList: React.FC<EmployerListProps> = ({ employers, onAdd, onEdit, onDelete }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const filteredEmployers = employers.filter(employer => 
    employer.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    employer.registrationNumber.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const confirmDelete = () => {
    if (deleteId) {
        onDelete(deleteId);
        setDeleteId(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col md:flex-row justify-between items-center gap-3 bg-white p-3 rounded-xl shadow-sm border border-gray-100">
        <h2 className="text-lg font-bold text-gray-800">ລາຍຊື່ຫົວໜ່ວຍແຮງງານ (Employer Units)</h2>
        <div className="flex gap-2 w-full md:w-auto">
            <div className="relative w-full md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input 
                    type="text" 
                    placeholder="ຄົ້ນຫາຊື່ບໍລິສັດ..." 
                    className="w-full pl-9 pr-4 py-1.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            <button 
                onClick={onAdd}
                className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg font-medium shadow-sm transition flex items-center gap-2 whitespace-nowrap text-sm"
            >
                <Plus size={18} />
                <span className="hidden sm:inline">ເພີ່ມຫົວໜ່ວຍ</span>
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredEmployers.map(employer => (
            <div key={employer.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 hover:border-blue-200 transition group relative">
                <div className="flex justify-between items-start mb-2">
                    <div className="bg-blue-50 p-2 rounded-lg text-blue-600">
                        <Building2 size={20} />
                    </div>
                    <div className="flex items-center gap-2">
                         <span className={`text-[9px] px-2 py-0.5 rounded-full font-medium ${employer.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                            {employer.status === 'Active' ? 'ເຄື່ອນໄຫວ' : 'ຢຸດຊົ່ວຄາວ'}
                        </span>
                    </div>
                </div>
                
                <h3 className="font-bold text-gray-900 text-base mb-1 truncate pr-8">{employer.companyName}</h3>
                <p className="text-[10px] text-gray-500 mb-3 font-mono">Reg: {employer.registrationNumber}</p>
                
                <div className="space-y-1.5 border-t pt-2">
                    <div className="flex items-start gap-2 text-gray-600">
                        <MapPin size={14} className="mt-0.5 text-gray-400 flex-shrink-0" />
                        <span className="line-clamp-2 text-[11px]">{employer.address}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                        <Phone size={14} className="text-gray-400" />
                        <span className="text-[11px]">{employer.contactPerson} - {employer.phoneNumber}</span>
                    </div>
                </div>

                <div className="mt-3 pt-2 border-t flex justify-between items-center">
                    <span className="text-[10px] text-gray-500">ຈຳນວນແຮງງານ:</span>
                    <span className="font-bold text-blue-600 text-base">{employer.totalWorkers}</span>
                </div>

                {/* Edit/Delete Actions */}
                <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 p-1 rounded-md shadow-sm">
                    <button 
                        type="button"
                        onClick={() => onEdit(employer)}
                        className="p-1.5 text-yellow-600 hover:bg-yellow-50 rounded" title="Edit"
                    >
                        <Edit size={16} />
                    </button>
                    <button 
                        type="button"
                        onClick={(e) => {
                             e.stopPropagation();
                             setDeleteId(employer.id);
                        }}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded" title="Delete"
                    >
                        <Trash2 size={16} />
                    </button>
                </div>
            </div>
        ))}
      </div>
      
      {filteredEmployers.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-100 border-dashed">
            <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">ບໍ່ພົບຂໍ້ມູນຫົວໜ່ວຍແຮງງານ</p>
        </div>
      )}

      {/* Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-t-[2rem] sm:rounded-2xl shadow-2xl w-full max-w-sm border border-gray-200 overflow-hidden animate-slide-up sm:animate-fade-in">
                {/* Drag Handle */}
                <div className="w-full flex justify-center pt-3 pb-1 sm:hidden">
                    <div className="w-12 h-1.5 bg-gray-200 rounded-full"></div>
                </div>
                
                <div className="p-6 flex flex-col items-center text-center gap-4">
                    <div className="w-14 h-14 bg-red-100 text-red-600 rounded-full flex items-center justify-center animate-pulse">
                        <AlertTriangle size={28} />
                    </div>
                    <div>
                        <h3 className="text-xl font-black text-gray-900">ຢືນຢັນການລຶບ?</h3>
                        <p className="text-sm text-gray-500 mt-2 leading-relaxed">
                            ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບຂໍ້ມູນຫົວໜ່ວຍນີ້? <br/>
                            <span className="text-red-600 font-bold">ຂໍ້ມູນທີ່ກ່ຽວຂ້ອງອາດຈະໄດ້ຮັບຜົນກະທົບ!</span>
                        </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3 w-full mt-4">
                        <button 
                            type="button"
                            onClick={() => setDeleteId(null)}
                            className="flex-1 px-6 py-3 border border-gray-200 rounded-xl text-gray-600 font-bold hover:bg-gray-50 transition active:scale-95 order-2 sm:order-1"
                        >
                            ຍົກເລີກ
                        </button>
                        <button 
                            type="button"
                            onClick={confirmDelete}
                            className="flex-1 px-6 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition shadow-lg shadow-red-900/20 active:scale-95 order-1 sm:order-2"
                        >
                            ຢືນຢັນລຶບ
                        </button>
                    </div>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};