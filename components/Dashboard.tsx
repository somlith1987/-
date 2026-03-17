import React, { useState } from 'react';
import { Worker, PrintLog } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from 'recharts';
import { Users, AlertTriangle, CheckCircle, Briefcase, Clock, Printer, ShieldCheck, MapPin, Building2, ChevronRight, Globe, Calendar, Search, X } from 'lucide-react';

interface DashboardProps {
  workers: Worker[];
  logs?: PrintLog[];
  onPrintWorkerList?: (title: string, workers: Worker[]) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ workers, logs = [], onPrintWorkerList }) => {
  const [selectedFilter, setSelectedFilter] = useState<{
    title: string;
    workers: Worker[];
  } | null>(null);

  const activeWorkers = workers.filter(w => w.status === 'Active');
  const expiredWorkers = workers.filter(w => w.status === 'Expired');
  const pendingWorkers = workers.filter(w => w.status === 'Pending');

  const today = new Date();
  const expiringSoonWorkers = workers.filter(w => {
    if (w.status !== 'Active') return false;
    const expiry = new Date(w.expiryDate);
    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 30;
  });
  const expiringSoonCount = expiringSoonWorkers.length;

  const statusData = [
    { name: 'Active', value: activeWorkers.length, color: '#22c55e' },
    { name: 'Expired', value: expiredWorkers.length, color: '#ef4444' },
    { name: 'Pending', value: pendingWorkers.length, color: '#eab308' },
  ];

  // Stats by District
  const districtStats = Object.entries(
    workers.reduce((acc, worker) => {
        const dist = worker.district || 'Unknown';
        acc[dist] = (acc[dist] || 0) + 1;
        return acc;
    }, {} as Record<string, number>)
  ).map(([name, count]) => ({ name: name.split(' ')[0], count: Number(count) })).sort((a, b) => b.count - a.count);

  // Stats by Nationality
  const nationalityStats = Object.entries(
    workers.reduce((acc, worker) => {
        const nat = worker.nationality || 'Unknown';
        acc[nat] = (acc[nat] || 0) + 1;
        return acc;
    }, {} as Record<string, number>)
  ).map(([name, count]) => ({ name, count: Number(count) })).sort((a, b) => b.count - a.count);

  // Stats by Duration
  const getDurationMonths = (issueDate: string, expiryDate: string) => {
    const start = new Date(issueDate);
    const end = new Date(expiryDate);
    return (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
  };

  const durationStats = workers.reduce((acc, worker) => {
    const months = getDurationMonths(worker.issueDate, worker.expiryDate);
    if (months <= 3) acc['3 ເດືອນ'] = (acc['3 ເດືອນ'] || 0) + 1;
    else if (months <= 6) acc['6 ເດືອນ'] = (acc['6 ເດືອນ'] || 0) + 1;
    else acc['12 ເດືອນ'] = (acc['12 ເດືອນ'] || 0) + 1;
    return acc;
  }, { '3 ເດືອນ': 0, '6 ເດືອນ': 0, '12 ເດືອນ': 0 } as Record<string, number>);

  const durationData = Object.entries(durationStats).map(([name, count]) => ({ name, count }));

  // Stats by Employer
  const employerStats = Object.entries(
    workers.reduce((acc, worker) => {
        const emp = worker.employer || 'Individual';
        acc[emp] = (acc[emp] || 0) + 1;
        return acc;
    }, {} as Record<string, number>)
  ).map(([name, count]) => ({ name, count: Number(count) })).sort((a, b) => b.count - a.count).slice(0, 5); // Top 5

  const verifiedLogsCount = logs.filter(l => l.auditStatus === 'Passed').length;

  const handleStatClick = (title: string, filteredWorkers: Worker[]) => {
    setSelectedFilter({ title, workers: filteredWorkers });
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex justify-between items-end mb-1">
        <div>
          <h2 className="text-xl font-bold text-gray-800">ພາບລວມລະບົບ (System Overview)</h2>
          <p className="text-xs text-gray-500">ສະຫຼຸບຂໍ້ມູນສະຖິຕິລະອຽດ (Detailed Statistics)</p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => window.print()}
            className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-100 text-gray-700 hover:bg-gray-50 transition no-print"
          >
            <Printer size={18} />
            <span className="text-sm font-bold">ພິມໜ້າພາບລວມ (Print)</span>
          </button>
          
          <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-100">
            <div className="text-right">
              <p className="text-[10px] text-gray-400 font-bold uppercase">ການກວດສອບແລ້ວ (Audit Progress)</p>
              <p className="text-sm font-black text-emerald-600">{verifiedLogsCount} / {logs.length} <span className="text-[10px] font-normal text-gray-400 ml-1">Passed</span></p>
            </div>
            <div className="w-10 h-10 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600">
              <ShieldCheck size={24} />
            </div>
          </div>
        </div>
      </div>
      
      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        <div 
          onClick={() => handleStatClick('ແຮງງານທັງໝົດ', workers)}
          className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3 cursor-pointer hover:shadow-md transition-shadow group"
        >
            <div className="p-2 bg-blue-100 rounded-lg text-blue-600 group-hover:scale-110 transition-transform">
                <Users size={20} />
            </div>
            <div>
                <p className="text-xs text-gray-500 font-medium">ແຮງງານທັງໝົດ</p>
                <h3 className="text-xl font-bold text-gray-800">{workers.length}</h3>
            </div>
        </div>
        <div 
          onClick={() => handleStatClick('ແຮງງານພ້ອມເຮັດວຽກ', workers.filter(w => w.status === 'Active'))}
          className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3 cursor-pointer hover:shadow-md transition-shadow group"
        >
            <div className="p-2 bg-green-100 rounded-lg text-green-600 group-hover:scale-110 transition-transform">
                <CheckCircle size={20} />
            </div>
            <div>
                <p className="text-xs text-gray-500 font-medium">ພ້ອມເຮັດວຽກ</p>
                <h3 className="text-xl font-bold text-gray-800">{activeWorkers.length}</h3>
            </div>
        </div>
        
        <div 
          onClick={() => handleStatClick('ແຮງງານໃກ້ໝົດອາຍຸ', expiringSoonWorkers)}
          className="bg-white p-4 rounded-xl shadow-sm border border-orange-100 flex items-center gap-3 relative overflow-hidden ring-1 ring-orange-200 cursor-pointer hover:shadow-md transition-shadow group"
        >
            <div className="p-2 bg-orange-100 rounded-lg text-orange-600 z-10 animate-pulse group-hover:scale-110 transition-transform">
                <Clock size={20} />
            </div>
            <div className="z-10">
                <p className="text-xs text-orange-800 font-medium">ໃກ້ໝົດອາຍຸ</p>
                <h3 className="text-xl font-bold text-orange-600">{expiringSoonCount}</h3>
            </div>
        </div>

        <div 
          onClick={() => handleStatClick('ແຮງງານໝົດອາຍຸ', workers.filter(w => w.status === 'Expired'))}
          className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3 cursor-pointer hover:shadow-md transition-shadow group"
        >
            <div className="p-2 bg-red-100 rounded-lg text-red-600 group-hover:scale-110 transition-transform">
                <AlertTriangle size={20} />
            </div>
            <div>
                <p className="text-xs text-gray-500 font-medium">ໝົດອາຍຸ</p>
                <h3 className="text-xl font-bold text-gray-800">{expiredWorkers.length}</h3>
            </div>
        </div>

        <div 
          className="bg-white p-4 rounded-xl shadow-sm border border-emerald-100 flex items-center gap-3"
        >
            <div className="p-2 bg-emerald-100 rounded-lg text-emerald-600">
                <Printer size={20} />
            </div>
            <div>
                <p className="text-xs text-emerald-800 font-medium">ພິມບັດແລ້ວ</p>
                <h3 className="text-xl font-bold text-emerald-700">{logs.length}</h3>
            </div>
        </div>

        <div 
          onClick={() => handleStatClick('ແຮງງານລໍຖ້າອະນຸມັດ', workers.filter(w => w.status === 'Pending'))}
          className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3 cursor-pointer hover:shadow-md transition-shadow group"
        >
            <div className="p-2 bg-yellow-100 rounded-lg text-yellow-600 group-hover:scale-110 transition-transform">
                <Briefcase size={20} />
            </div>
            <div>
                <p className="text-xs text-gray-500 font-medium">ລໍຖ້າອະນຸມັດ</p>
                <h3 className="text-xl font-bold text-gray-800">{pendingWorkers.length}</h3>
            </div>
        </div>
      </div>

      {/* Nationality and Duration Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
            <h3 className="text-base font-semibold mb-3 text-gray-800 flex items-center gap-2">
                <Globe size={18} className="text-blue-500" />
                ແຍກຕາມສັນຊາດ (By Nationality)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {nationalityStats.map((stat, idx) => (
                    <div 
                        key={idx} 
                        onClick={() => handleStatClick(`ສັນຊາດ: ${stat.name}`, workers.filter(w => w.nationality === stat.name))}
                        className="p-3 bg-gray-50 rounded-lg border border-gray-100 cursor-pointer hover:bg-blue-50 hover:border-blue-200 transition group"
                    >
                        <p className="text-[10px] text-gray-500 font-bold uppercase truncate">{stat.name}</p>
                        <p className="text-lg font-black text-gray-800 group-hover:text-blue-600">{stat.count}</p>
                    </div>
                ))}
            </div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
            <h3 className="text-base font-semibold mb-3 text-gray-800 flex items-center gap-2">
                <Calendar size={18} className="text-emerald-500" />
                ແຍກຕາມອາຍຸບັດ (By Duration)
            </h3>
            <div className="grid grid-cols-3 gap-2">
                {durationData.map((stat, idx) => (
                    <div 
                        key={idx} 
                        onClick={() => {
                            const filtered = workers.filter(w => {
                                const m = getDurationMonths(w.issueDate, w.expiryDate);
                                if (stat.name === '3 ເດືອນ') return m <= 3;
                                if (stat.name === '6 ເດືອນ') return m > 3 && m <= 6;
                                return m > 6;
                            });
                            handleStatClick(`ອາຍຸບັດ: ${stat.name}`, filtered);
                        }}
                        className="p-3 bg-gray-50 rounded-lg border border-gray-100 cursor-pointer hover:bg-emerald-50 hover:border-emerald-200 transition group"
                    >
                        <p className="text-[10px] text-gray-500 font-bold uppercase">{stat.name}</p>
                        <p className="text-lg font-black text-gray-800 group-hover:text-emerald-600">{stat.count}</p>
                    </div>
                ))}
            </div>
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Left: District Stats */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 lg:col-span-2">
            <h3 className="text-base font-semibold mb-3 text-gray-800 flex items-center gap-2">
                <MapPin size={18} className="text-blue-500" />
                ສະຖິຕິແຍກຕາມເມືອງ (By District)
            </h3>
            <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={districtStats} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" fontSize={11} interval={0} angle={-15} textAnchor="end" height={50} />
                        <YAxis allowDecimals={false} />
                        <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                        <Bar 
                            dataKey="count" 
                            fill="#3b82f6" 
                            radius={[4, 4, 0, 0]} 
                            barSize={40} 
                            onClick={(data) => {
                                handleStatClick(`ເມືອງ: ${data.name}`, workers.filter(w => w.district?.startsWith(data.name)));
                            }}
                            className="cursor-pointer"
                        />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>

        {/* Right: Expiry Alerts */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 lg:col-span-1 flex flex-col">
            <h3 className="text-base font-semibold mb-3 text-gray-800 flex items-center gap-2">
                <AlertTriangle size={18} className="text-orange-500" />
                ແຈ້ງເຕືອນໃກ້ໝົດອາຍຸ (Expiring Soon)
            </h3>
            <div className="flex-1 overflow-y-auto pr-2 space-y-2 max-h-64">
                {expiringSoonWorkers.length > 0 ? (
                    expiringSoonWorkers.map(worker => {
                        const expiry = new Date(worker.expiryDate);
                        const diffTime = expiry.getTime() - today.getTime();
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        return (
                            <div key={worker.id} className="p-3 bg-orange-50 rounded-lg border border-orange-100 flex items-center justify-between group hover:shadow-md transition">
                                <div>
                                    <p className="text-sm font-bold text-gray-800">{worker.fullName}</p>
                                    <p className="text-xs text-gray-500">{worker.employer}</p>
                                </div>
                                <div className="text-right">
                                    <span className="block text-xs font-bold text-orange-600">{diffDays} ວັນ</span>
                                    <span className="text-[10px] text-orange-400">ເຫຼືອເວລາ</span>
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <div className="h-full flex flex-col items-center justify-center text-gray-400">
                        <CheckCircle size={32} className="mb-2 text-green-200" />
                        <p className="text-sm">ບໍ່ມີບັດໃກ້ໝົດອາຍຸ</p>
                    </div>
                )}
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Top Employers Table */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
            <h3 className="text-base font-semibold mb-3 text-gray-800 flex items-center gap-2">
                <Building2 size={18} className="text-purple-500" />
                5 ອັນດັບ ຫົວໜ່ວຍແຮງງານສູງສຸດ (Top Employers)
            </h3>
            <div className="space-y-3">
                {employerStats.map((emp, index) => (
                    <div 
                        key={index} 
                        onClick={() => handleStatClick(`ຫົວໜ່ວຍແຮງງານ: ${emp.name}`, workers.filter(w => w.employer === emp.name))}
                        className="flex items-center justify-between p-3 hover:bg-purple-50 rounded-lg transition border-b border-gray-50 last:border-0 cursor-pointer group"
                    >
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center font-bold text-xs group-hover:scale-110 transition-transform">
                                {index + 1}
                            </div>
                            <span className="text-sm font-medium text-gray-700 truncate max-w-[200px] sm:max-w-xs group-hover:text-purple-700">{emp.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-gray-900">{emp.count}</span>
                            <span className="text-xs text-gray-500">ຄົນ</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>

        {/* Status Breakdown Pie Chart */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col">
            <h3 className="text-base font-semibold mb-3 text-gray-800">ສັດສ່ວນສະຖານະບັດ (Status Breakdown)</h3>
            <div className="flex-1 min-h-[180px]">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie 
                            data={statusData} 
                            innerRadius={60} 
                            outerRadius={90} 
                            paddingAngle={5} 
                            dataKey="value"
                            onClick={(data) => {
                                const name = data.name;
                                handleStatClick(`ສະຖານະ: ${name}`, workers.filter(w => w.status === name));
                            }}
                            className="cursor-pointer"
                        >
                            {statusData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                        </Pie>
                        <Tooltip />
                        <Legend verticalAlign="middle" align="right" layout="vertical" iconType="circle" />
                    </PieChart>
                </ResponsiveContainer>
            </div>
        </div>
      </div>

      {/* Drill-down Modal */}
      {selectedFilter && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-slide-up">
                <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                    <div>
                        <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                            <Search size={20} className="text-blue-500" />
                            ລາຍລະອຽດ: {selectedFilter.title}
                        </h3>
                        <p className="text-xs text-gray-500">ພົບທັງໝົດ {selectedFilter.workers.length} ລາຍການ</p>
                    </div>
                    <div className="flex items-center gap-2">
                        {onPrintWorkerList && (
                            <button 
                                onClick={() => onPrintWorkerList(selectedFilter.title, selectedFilter.workers)}
                                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-blue-700 transition"
                            >
                                <Printer size={14} />
                                <span>ພິມລາຍຊື່ (Print List)</span>
                            </button>
                        )}
                        <button 
                            onClick={() => setSelectedFilter(null)}
                            className="p-2 hover:bg-gray-200 rounded-full transition"
                        >
                            <X size={24} className="text-gray-400" />
                        </button>
                    </div>
                </div>
                
                <div className="flex-1 overflow-y-auto p-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {selectedFilter.workers.map(worker => (
                            <div key={worker.id} className="p-3 border border-gray-100 rounded-xl hover:border-blue-200 hover:shadow-md transition flex items-center gap-4 bg-white">
                                <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                                    <img 
                                        src={worker.photoUrl} 
                                        alt={worker.fullName} 
                                        className="w-full h-full object-cover"
                                        referrerPolicy="no-referrer"
                                    />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-bold text-gray-800 truncate">{worker.fullName}</p>
                                    <p className="text-[10px] text-gray-500 uppercase truncate">{worker.employer}</p>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className={`text-[8px] px-1.5 py-0.5 rounded-full font-bold ${
                                            worker.status === 'Active' ? 'bg-green-100 text-green-600' : 
                                            worker.status === 'Expired' ? 'bg-red-100 text-red-600' : 
                                            'bg-yellow-100 text-yellow-600'
                                        }`}>
                                            {worker.status}
                                        </span>
                                        <span className="text-[8px] text-gray-400">ID: {worker.id}</span>
                                    </div>
                                </div>
                                <ChevronRight size={16} className="text-gray-300" />
                            </div>
                        ))}
                    </div>
                    {selectedFilter.workers.length === 0 && (
                        <div className="h-64 flex flex-col items-center justify-center text-gray-400">
                            <Users size={48} className="mb-2 opacity-20" />
                            <p>ບໍ່ພົບຂໍ້ມູນ</p>
                        </div>
                    )}
                </div>
                
                <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end">
                    <button 
                        onClick={() => setSelectedFilter(null)}
                        className="px-6 py-2 bg-gray-800 text-white rounded-xl font-bold hover:bg-gray-700 transition"
                    >
                        ປິດ (Close)
                    </button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};
