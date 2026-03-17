import React, { useState } from 'react';
import { Worker, PrintLog, User } from '../types';
import { Search, Printer, Edit, Trash2, AlertCircle, CreditCard, CheckCircle2, X, AlertTriangle, FileText, Eye } from 'lucide-react';

interface WorkerListProps {
  workers: Worker[];
  printLogs?: PrintLog[];
  currentUser: User;
  onViewCard: (worker: Worker) => void;
  onEdit: (worker: Worker) => void;
  onDelete: (workerId: string) => void;
  onPrintReport?: (worker: Worker) => void;
  onBulkPrint?: (workers: Worker[]) => void;
  onBulkDelete?: (workerIds: string[]) => void;
}

export const WorkerList: React.FC<WorkerListProps> = ({ workers, printLogs = [], currentUser, onViewCard, onEdit, onDelete, onPrintReport, onBulkPrint, onBulkDelete }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Sync selection with existing workers (clear deleted ones)
  React.useEffect(() => {
    const validIds = new Set(workers.map(w => w.id));
    setSelectedIds(prev => {
      const next = new Set<string>();
      let changed = false;
      prev.forEach(id => {
        if (validIds.has(id)) {
          next.add(id);
        } else {
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [workers]);

  const filteredWorkers = workers.filter(worker => 
    worker.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    worker.passportNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    worker.employer.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getExpiryStatus = (expiryDate: string, status: string) => {
    if (status !== 'Active') return { isUrgent: false, label: status };

    const today = new Date();
    const expiry = new Date(expiryDate);
    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays <= 15 && diffDays >= 0) {
        return { isUrgent: true, label: `ໝົດອາຍຸໃນ ${diffDays} ວັນ` };
    }
    return { isUrgent: false, label: 'ປົກກະຕິ' };
  };

  const confirmDelete = () => {
    if (deleteId) {
        onDelete(deleteId);
        setDeleteId(null);
    }
  };

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredWorkers.length && filteredWorkers.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredWorkers.map(w => w.id)));
    }
  };

  const handleBulkPrintClick = () => {
    if (onBulkPrint) {
      const selectedWorkers = workers.filter(w => selectedIds.has(w.id));
      const unpaidWorkers = selectedWorkers.filter(w => w.paymentStatus !== 'Paid');
      
      if (unpaidWorkers.length > 0) {
        alert(`ບໍ່ສາມາດພິມບັດໄດ້! ມີແຮງງານ ${unpaidWorkers.length} ຄົນທີ່ຍັງບໍ່ທັນຊຳລະເງິນ.\nກະລຸນາຊຳລະເງິນໃຫ້ສຳເລັດກ່ອນ ຫຼື ປົດຕິກຄົນທີ່ຍັງບໍ່ຊຳລະອອກ.`);
        return;
      }
      
      onBulkPrint(selectedWorkers);
    }
  };

  const handleBulkDeleteClick = () => {
    if (onBulkDelete) {
      const ids = Array.from(selectedIds);
      onBulkDelete(ids);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white p-3 rounded-xl shadow-sm border border-gray-100">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <h2 className="text-base md:text-lg font-bold text-gray-800">ລາຍຊື່ແຮງງານ</h2>
          {selectedIds.size > 0 && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleBulkPrintClick}
                className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition shadow-md text-[10px] md:text-xs font-bold"
              >
                <Printer size={14} />
                ພິມບັດ ({selectedIds.size})
              </button>
              {(currentUser.role === 'Committee' || currentUser.role === 'HeadOfSector') && (
                <button
                  onClick={handleBulkDeleteClick}
                  className="flex items-center gap-2 px-3 py-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition shadow-md text-[10px] md:text-xs font-bold"
                >
                  <Trash2 size={14} />
                  ລຶບ ({selectedIds.size})
                </button>
              )}
            </div>
          )}
        </div>
        <div className="relative w-full sm:w-64 md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input 
                type="text" 
                placeholder="ຄົ້ນຫາຊື່, ເລກພາສປອດ..." 
                className="w-full pl-9 pr-4 py-1.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
        </div>
      </div>

      {/* Mobile Card View (Visible only on small screens) */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {filteredWorkers.map(worker => {
          const { isUrgent, label } = getExpiryStatus(worker.expiryDate, worker.status);
          const workerPrintCount = printLogs.filter(l => l.workerId === worker.id).length;
          
          return (
            <div 
              key={worker.id} 
              className={`bg-white p-4 rounded-xl shadow-sm border border-gray-100 relative cursor-pointer hover:border-blue-200 transition-all ${selectedIds.has(worker.id) ? 'border-blue-300 bg-blue-50/30' : ''}`}
              onClick={() => onViewCard(worker)}
            >
              <div className="flex gap-3 mb-3">
                <div className="relative" onClick={(e) => e.stopPropagation()}>
                  <img src={worker.photoUrl} alt={worker.fullName} className="w-16 h-16 rounded-lg object-cover border border-gray-100 shadow-sm" />
                  <div className="absolute -top-2 -left-2">
                    <input 
                        type="checkbox" 
                        checked={selectedIds.has(worker.id)}
                        onChange={() => toggleSelect(worker.id)}
                        className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 shadow-sm"
                    />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start">
                    <h3 className="font-bold text-gray-900 uppercase truncate text-sm hover:text-blue-600 transition-colors">
                      {worker.fullName}
                    </h3>
                    {isUrgent ? (
                        <span className="px-1.5 py-0.5 rounded-full text-[8px] font-bold bg-red-50 text-red-600 border border-red-100 animate-pulse">
                            {label}
                        </span>
                    ) : (
                        <span className={`px-1.5 py-0.5 rounded-full text-[8px] font-medium
                            ${worker.status === 'Active' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                            {worker.status === 'Active' ? 'ປົກກະຕິ' : 'ໝົດອາຍຸ'}
                        </span>
                    )}
                  </div>
                  <p className="text-[10px] text-gray-500 font-mono mt-0.5">{worker.passportNumber} • {worker.nationality}</p>
                  <p className="text-[10px] text-gray-600 mt-1 truncate"><span className="font-medium">ນາຍຈ້າງ:</span> {worker.employer}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-3 border-t border-gray-50">
                <div className="flex flex-col gap-1">
                  <span className="text-[9px] text-gray-400 uppercase font-bold tracking-wider">ການຊຳລະ</span>
                  {worker.paymentStatus === 'Paid' ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600">
                          <CheckCircle2 size={12} /> ຊຳລະແລ້ວ
                      </span>
                  ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600">
                          <CreditCard size={12} /> ລໍຖ້າຊຳລະ
                      </span>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[9px] text-gray-400 uppercase font-bold tracking-wider">ສະຖານະພິມ</span>
                  {workerPrintCount > 0 ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600">
                          <Printer size={12} /> ພິມແລ້ວ ({workerPrintCount})
                      </span>
                  ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-gray-400">
                          <X size={12} /> ຍັງບໍ່ພິມ
                      </span>
                  )}
                </div>
              </div>

              <div className="mt-4 flex gap-2" onClick={(e) => e.stopPropagation()}>
                <button 
                    onClick={() => onViewCard(worker)}
                    className={`flex-1 py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition ${
                        worker.paymentStatus === 'Paid' 
                        ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-200' 
                        : 'bg-amber-500 text-white shadow-sm shadow-amber-200'
                    }`}
                >
                    {worker.paymentStatus === 'Paid' ? <Printer size={14} /> : <CreditCard size={14} />}
                    {worker.paymentStatus === 'Paid' ? 'ພິມບັດ' : 'ຊຳລະເງິນ'}
                </button>
                <div className="flex gap-1">
                  <button 
                    onClick={() => onViewCard(worker)}
                    className="p-2 bg-gray-50 text-blue-600 rounded-lg border border-gray-100"
                    title="View Details"
                  >
                    <Eye size={16} />
                  </button>
                  <button 
                    onClick={() => onPrintReport && onPrintReport(worker)}
                    className="p-2 bg-gray-50 text-slate-600 rounded-lg border border-gray-100"
                    title="Print Report"
                  >
                    <FileText size={16} />
                  </button>
                  <button onClick={() => onEdit(worker)} className="p-2 bg-gray-50 text-blue-600 rounded-lg border border-gray-100">
                    <Edit size={16} />
                  </button>
                  <button onClick={() => setDeleteId(worker.id)} className="p-2 bg-gray-50 text-red-600 rounded-lg border border-gray-100">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table View (Hidden on small screens) */}
      <div className="hidden md:block bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
            <table className="w-full text-left">
                <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                        <th className="py-2 px-3 w-8">
                            <input 
                                type="checkbox" 
                                checked={selectedIds.size === filteredWorkers.length && selectedIds.size > 0}
                                onChange={toggleSelectAll}
                                className="w-3.5 h-3.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                title="ເລືອກທັງໝົດ"
                            />
                        </th>
                        <th className="py-2 px-3 text-[10px] font-semibold text-gray-500 uppercase">ຮູບ (Photo)</th>
                        <th className="py-2 px-3 text-[10px] font-semibold text-gray-500 uppercase">ຊື່ (Name)</th>
                        <th className="py-2 px-3 text-[10px] font-semibold text-gray-500 uppercase">ຜູ້ລົງຂໍ້ມູນ (Registered By)</th>
                        <th className="py-2 px-3 text-[10px] font-semibold text-gray-500 uppercase">ນາຍຈ້າງ (Employer)</th>
                        <th className="py-2 px-3 text-[10px] font-semibold text-gray-500 uppercase text-center">ການຊຳລະ (Payment)</th>
                        <th className="py-2 px-3 text-[10px] font-semibold text-gray-500 uppercase">ສະຖານະພິມ (Print Status)</th>
                        <th className="py-2 px-3 text-[10px] font-semibold text-gray-500 uppercase">ສະຖານະ (Status)</th>
                        <th className="py-2 px-3 text-[10px] font-semibold text-gray-500 uppercase text-right">ຈັດການ (Actions)</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                    {filteredWorkers.map(worker => {
                        const { isUrgent, label } = getExpiryStatus(worker.expiryDate, worker.status);
                        const workerPrintCount = printLogs.filter(l => l.workerId === worker.id).length;
                        
                        return (
                        <tr 
                          key={worker.id} 
                          className={`hover:bg-gray-50 transition cursor-pointer ${selectedIds.has(worker.id) ? 'bg-blue-50/50' : ''}`}
                          onClick={() => onViewCard(worker)}
                        >
                            <td className="py-2 px-3" onClick={(e) => e.stopPropagation()}>
                                <input 
                                    type="checkbox" 
                                    checked={selectedIds.has(worker.id)}
                                    onChange={() => toggleSelect(worker.id)}
                                    className="w-3.5 h-3.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                    title="ເລືອກແຮງງານ"
                                />
                            </td>
                            <td className="py-2 px-3">
                                <img src={worker.photoUrl} alt={worker.fullName} className="w-8 h-8 rounded-full object-cover border border-gray-200" />
                            </td>
                            <td className="py-2 px-3">
                                <div className="font-bold text-gray-900 uppercase truncate max-w-[150px] text-xs hover:text-blue-600 transition-colors">
                                  {worker.fullName}
                                </div>
                                <div className="text-[9px] text-gray-500 font-mono">{worker.passportNumber} • {worker.nationality}</div>
                            </td>
                            <td className="py-2 px-3">
                                <div className="flex flex-col">
                                    <span className="text-[10px] font-bold text-gray-700">{worker.registeredBy || '-'}</span>
                                    <span className="text-[9px] text-gray-400">{worker.registeredDate?.split(',')[0] || ''}</span>
                                    {worker.lastUpdatedBy && worker.lastUpdatedBy !== worker.registeredBy && (
                                        <span className="text-[8px] text-gray-400 mt-0.5 italic">
                                            ແກ້ໄຂໂດຍ: {worker.lastUpdatedBy}
                                        </span>
                                    )}
                                </div>
                            </td>
                            <td className="py-2 px-3 text-[10px] text-gray-600 truncate max-w-[120px]">{worker.employer}</td>
                            <td className="py-2 px-3 text-center">
                                {worker.paymentStatus === 'Paid' ? (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                                        <CheckCircle2 size={10} />
                                        ຊຳລະແລ້ວ
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-amber-50 text-amber-700 border border-amber-100">
                                        <CreditCard size={10} />
                                        ລໍຖ້າຊຳລະ
                                    </span>
                                )}
                            </td>
                            <td className="py-2 px-3">
                                {worker.lastPrintedBy || workerPrintCount > 0 ? (
                                    <div className="flex flex-col items-start gap-0.5">
                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-blue-50 text-blue-700 border border-blue-100">
                                            <Printer size={9} /> ພິມແລ້ວ ({workerPrintCount})
                                        </span>
                                        <div className="flex flex-col">
                                            <span className="text-[9px] text-gray-500">ໂດຍ: {worker.lastPrintedBy || 'Unknown'}</span>
                                            <span className="text-[9px] text-gray-400">{worker.lastPrintedDate?.split(',')[0]}</span>
                                        </div>
                                    </div>
                                ) : (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-gray-100 text-gray-500 border border-gray-200">
                                        <X size={9} /> ຍັງບໍ່ພິມ
                                    </span>
                                )}
                            </td>
                            <td className="py-2 px-3">
                                {isUrgent ? (
                                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-red-50 text-red-600 border border-red-200 animate-pulse">
                                        <AlertCircle size={9} className="mr-1" />
                                        {label}
                                    </span>
                                ) : (
                                    <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-medium
                                        ${worker.status === 'Active' ? 'bg-blue-100 text-blue-800' : 
                                        worker.status === 'Expired' ? 'bg-red-100 text-red-800' : 
                                        'bg-gray-100 text-gray-800'}`}>
                                        {worker.status === 'Active' ? 'ປົກກະຕິ' : 
                                        worker.status === 'Expired' ? 'ໝົດອາຍຸ' : 'ລໍຖ້າ'}
                                    </span>
                                )}
                            </td>
                            <td className="py-2 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                                <div className="flex items-center justify-end gap-1">
                                    <button 
                                        type="button"
                                        onClick={() => onViewCard(worker)}
                                        className="p-1 hover:bg-blue-100 text-blue-600 rounded-md transition border border-transparent hover:border-blue-200"
                                        title="ເບິ່ງລາຍລະອຽດ (View Details)"
                                    >
                                        <Eye size={14} />
                                    </button>
                                    <button 
                                        type="button"
                                        onClick={() => onViewCard(worker)}
                                        className={`p-1 rounded-md transition flex items-center gap-1 text-[10px] font-bold ${
                                            worker.paymentStatus === 'Paid' 
                                            ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm' 
                                            : 'bg-amber-500 text-white hover:bg-amber-600 shadow-sm'
                                        }`}
                                        title={worker.paymentStatus === 'Paid' ? "Print Card" : "Proceed to Payment"}
                                    >
                                        {worker.paymentStatus === 'Paid' ? <Printer size={14} /> : <CreditCard size={14} />}
                                        <span className="hidden xl:inline">{worker.paymentStatus === 'Paid' ? 'ພິມບັດ' : 'ຊຳລະເງິນ'}</span>
                                    </button>
                                    <button 
                                        type="button"
                                        onClick={() => onPrintReport && onPrintReport(worker)}
                                        className="p-1 hover:bg-slate-100 text-slate-600 rounded-md transition border border-transparent hover:border-slate-200"
                                        title="Print Report"
                                    >
                                        <FileText size={14} />
                                    </button>
                                    
                                    {/* Permission-based Edit/Delete buttons */}
                                    {(currentUser.role === 'Committee' || currentUser.role === 'HeadOfSector' || worker.registeredBy === currentUser.username || worker.registeredBy === currentUser.name) ? (
                                        <>
                                            <button 
                                                type="button"
                                                onClick={() => onEdit(worker)}
                                                className="p-1 hover:bg-blue-100 text-blue-600 rounded-md transition border border-transparent hover:border-blue-200"
                                                title="Edit"
                                            >
                                                <Edit size={14} />
                                            </button>
                                            <button 
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setDeleteId(worker.id);
                                                }}
                                                className="p-1 hover:bg-red-100 text-red-600 rounded-md transition border border-transparent hover:border-red-200"
                                                title="Delete"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </>
                                    ) : (
                                        <div className="p-1 text-gray-300" title="No permission to edit/delete">
                                            <AlertCircle size={14} />
                                        </div>
                                    )}
                                </div>
                            </td>
                        </tr>
                    )})}
                    {filteredWorkers.length === 0 && (
                        <tr>
                            <td colSpan={6} className="py-8 text-center text-gray-400">
                                ບໍ່ພົບຂໍ້ມູນ (No workers found)
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
      </div>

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
                            ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບຂໍ້ມູນແຮງງານຜູ້ລະບຸນີ້? <br/>
                            <span className="text-red-600 font-bold">ການກະທຳນີ້ບໍ່ສາມາດຍົກເລີກໄດ້!</span>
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