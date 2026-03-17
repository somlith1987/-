import React, { useState, useMemo, useEffect } from 'react';
import { Worker, Employer, SystemSettings, PrintLog } from '../types';
import { FileBarChart, Filter, Printer, MapPin, Building2, Globe, Users, ChevronDown, CheckCircle2, PenTool } from 'lucide-react';

interface ReportsProps {
  workers: Worker[];
  employers: Employer[];
  systemSettings?: SystemSettings;
  printLogs?: PrintLog[];
}

export const Reports: React.FC<ReportsProps> = ({ workers, employers, systemSettings, printLogs = [] }) => {
  // Filters State
  const [filterDistrict, setFilterDistrict] = useState<string>('All');
  const [filterEmployer, setFilterEmployer] = useState<string>('All');
  const [filterNationality, setFilterNationality] = useState<string>('All');
  const [filterStatus, setFilterStatus] = useState<string>('Active'); // Default to Active
  const [filterVillage, setFilterVillage] = useState<string>('All');

  // Editable Report Headers
  const [reportTitle, setReportTitle] = useState("ບົດລາຍງານສະຫຼຸບການອອກບັດອະນຸຍາດຊົ່ວຄາວໃຫ້ແຮງງານຕ່າງປະເທດທີ່ບໍ່ຖືກຕ້ອງ");
  const [reportSubtitle, setReportSubtitle] = useState("ລາຍງານລວມ (General Report)");

  // Extract Unique Values for Dropdowns
  const districts = useMemo(() => Array.from(new Set(workers.map(w => w.district).filter(Boolean))), [workers]);
  const nationalities = useMemo(() => Array.from(new Set(workers.map(w => w.nationality).filter(Boolean))), [workers]);
  
  // Filter villages based on selected district if possible
  const villages = useMemo(() => {
    let filtered = workers;
    if (filterDistrict !== 'All') {
        filtered = filtered.filter(w => w.district === filterDistrict);
    }
    return Array.from(new Set(filtered.map(w => w.workPlace).filter(Boolean)));
  }, [workers, filterDistrict]);

  // Apply Filters
  const filteredWorkers = useMemo(() => {
    return workers.filter(worker => {
      const matchDistrict = filterDistrict === 'All' || worker.district === filterDistrict;
      const matchEmployer = filterEmployer === 'All' || worker.employer === filterEmployer;
      const matchNat = filterNationality === 'All' || worker.nationality === filterNationality;
      const matchStatus = filterStatus === 'All' || worker.status === filterStatus;
      const matchVillage = filterVillage === 'All' || worker.workPlace === filterVillage;
      return matchDistrict && matchEmployer && matchNat && matchStatus && matchVillage;
    });
  }, [workers, filterDistrict, filterEmployer, filterNationality, filterStatus, filterVillage]);

  // Update subtitle automatically based on filters (but allow manual override later)
  useEffect(() => {
    let sub = "ລາຍງານລວມ (General Report)";
    if (filterEmployer !== 'All') sub = `ປະຈຳ ຫົວໜ່ວຍ: ${filterEmployer}`;
    else if (filterDistrict !== 'All') sub = `ປະຈຳ ເມືອງ: ${filterDistrict}`;
    else if (filterVillage !== 'All') sub = `ປະຈຳ ບ້ານ: ${filterVillage}`;
    
    setReportSubtitle(sub);
  }, [filterDistrict, filterEmployer, filterVillage]);

  // Statistics for Summary
  const totalCount = filteredWorkers.length;
  const femaleCount = filteredWorkers.filter(w => w.gender === 'Female').length;
  const maleCount = filteredWorkers.filter(w => w.gender === 'Male').length;
  
  const nationalityStats = filteredWorkers.reduce((acc, curr) => {
    acc[curr.nationality] = (acc[curr.nationality] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Helper to get card duration
  const getDuration = (start: string, end: string) => {
    if (!start || !end) return '-';
    const s = new Date(start);
    const e = new Date(end);
    const months = (e.getFullYear() - s.getFullYear()) * 12 + (e.getMonth() - s.getMonth());
    if (months >= 11) return '1 ປີ';
    return `${months} ເດືອນ`;
  };

  // Helper to get Issuer Name from Logs
  const getIssuer = (workerId: string) => {
     // Logs are typically sorted new to old in App.tsx, so find the first match
     const log = printLogs.find(l => l.workerId === workerId);
     return log ? log.technicianName : '-';
  };

  // --- PRINTER STATISTICS ---
  const printerStats = useMemo(() => {
    const stats: Record<string, { name: string, role: string, totalPrints: number, totalReprints: number, totalOfficialFee: number, totalServiceFee: number }> = {};
    
    printLogs.forEach(log => {
        if (!stats[log.technicianName]) {
            stats[log.technicianName] = {
                name: log.technicianName,
                role: log.technicianRole,
                totalPrints: 0,
                totalReprints: 0,
                totalOfficialFee: 0,
                totalServiceFee: 0
            };
        }
        
        if (log.action === 'Reprint') {
            stats[log.technicianName].totalReprints++;
        } else {
            stats[log.technicianName].totalPrints++;
        }
        
        stats[log.technicianName].totalOfficialFee += Number(log.officialFee || 0);
        stats[log.technicianName].totalServiceFee += Number(log.serviceFee || 0);
    });

    return Object.values(stats);
  }, [printLogs]);

  // --- PRINT FUNCTION ---
  const handlePrintReport = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const dateStr = new Date().toLocaleString('lo-LA');
    const emblemSrc = systemSettings?.nationalEmblemUrl || "https://upload.wikimedia.org/wikipedia/commons/thumb/4/46/Emblem_of_Laos.svg/250px-Emblem_of_Laos.svg.png";

    // Use state values for titles
    const finalTitle = reportTitle;
    const finalSubtitle = reportSubtitle;

    // Generate Nationality Rows
    const natRows = Object.entries(nationalityStats).map(([nat, count]) => `
        <div style="display: flex; justify-content: space-between; border-bottom: 1px dotted #ccc; padding: 4px 0;">
            <span>${nat}</span>
            <span style="font-weight: bold;">${count}</span>
        </div>
    `).join('');

    // Generate Printer Stats Rows
    const printerRows = printerStats.map((p, i) => `
        <tr>
            <td style="text-align: center;">${i + 1}</td>
            <td>${p.name}</td>
            <td style="text-align: center;">${p.role}</td>
            <td style="text-align: center;">${p.totalPrints}</td>
            <td style="text-align: center;">${p.totalReprints}</td>
            <td style="text-align: right;">${(Number(p.totalOfficialFee) + Number(p.totalServiceFee)).toLocaleString()}</td>
        </tr>
    `).join('');

    // Grand Total for Printer Stats
    const grandTotalPrinter = printerStats.reduce((sum, p) => sum + Number(p.totalOfficialFee || 0) + Number(p.totalServiceFee || 0), 0);

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="lo">
      <head>
        <meta charset="UTF-8">
        <title>Report - ${finalSubtitle}</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://fonts.googleapis.com/css2?family=Noto+Serif+Lao:wght@100..900&display=swap" rel="stylesheet">
        <style>
          body { font-family: 'Noto Serif Lao', serif; background: white; padding: 20px; }
          @media print {
             @page { size: A4 landscape; margin: 5mm; }
             body { -webkit-print-color-adjust: exact; }
             .no-print { display: none; }
          }
          table { width: 100%; border-collapse: collapse; font-size: 8px; }
          th, td { border: 1px solid #000; padding: 3px; }
          th { background-color: #f0f0f0; text-align: center; vertical-align: middle; }
          .nowrap { white-space: nowrap; }
          .section-title { font-size: 12px; font-weight: bold; margin-top: 20px; margin-bottom: 5px; text-decoration: underline; }
        </style>
      </head>
      <body>
        <!-- Header -->
        <div class="text-center mb-4">
          <img src="${emblemSrc}" class="h-14 mx-auto mb-1 object-contain" />
          <h1 class="text-xs font-bold">ສາທາລະນະລັດ ປະຊາທິປະໄຕ ປະຊາຊົນລາວ</h1>
          <p class="text-[10px]">ສັນຕິພາບ ເອກະລາດ ປະຊາທິປະໄຕ ເອກະພາບ ວັດທະນະຖາວອນ</p>
          <div class="border-b border-black w-24 mx-auto my-1"></div>
          
          <h2 class="text-lg font-bold mt-2">${finalTitle}</h2>
          <p class="text-sm font-bold text-gray-700">${finalSubtitle}</p>
          <p class="text-[10px] mt-1">ຂໍ້ມູນປະຈຳວັນທີ: ${dateStr}</p>
        </div>

        <!-- Summary Statistics Box -->
        <div class="mb-4 border border-black p-3 flex gap-4 justify-around bg-gray-50 text-xs">
            <div class="flex-1 text-center border-r border-gray-300">
                <p class="text-gray-500 text-[10px]">ແຮງງານທັງໝົດ (Total)</p>
                <p class="text-xl font-bold">${totalCount}</p>
            </div>
             <div class="flex-1 text-center border-r border-gray-300">
                <p class="text-gray-500 text-[10px]">ຍິງ (Female)</p>
                <p class="text-xl font-bold text-pink-600">${femaleCount}</p>
            </div>
             <div class="flex-1 text-center border-r border-gray-300">
                <p class="text-gray-500 text-[10px]">ຊາຍ (Male)</p>
                <p class="text-xl font-bold text-blue-600">${maleCount}</p>
            </div>
            <div class="flex-1 pl-2">
                <p class="font-bold text-[10px] mb-1 underline">ແຍກຕາມສັນຊາດ (Nationality):</p>
                <div class="grid grid-cols-2 gap-x-2 text-[10px]">
                    ${natRows}
                </div>
            </div>
        </div>

        <!-- Printer Statistics Table -->
        <div class="section-title">ສະຖິຕິການພິມບັດ (Printing Statistics)</div>
        <table style="width: 100%; margin-bottom: 20px;">
            <thead>
                <tr>
                    <th style="width: 30px;">ລ/ດ</th>
                    <th>ຊື່ຜູ້ພິມ (Technician)</th>
                    <th>ຕຳແໜ່ງ</th>
                    <th>ຈຳນວນພິມ (Prints)</th>
                    <th>ຈຳນວນພິມຄືນ (Reprints)</th>
                    <th>ລວມຍອດເງິນ (Total Amount)</th>
                </tr>
            </thead>
            <tbody>
                ${printerRows}
                <tr>
                    <td colspan="5" style="text-align: right; font-weight: bold;">ລວມທັງໝົດ (Grand Total)</td>
                    <td style="text-align: right; font-weight: bold;">${grandTotalPrinter.toLocaleString()}</td>
                </tr>
            </tbody>
        </table>

        <!-- Main Table -->
        <div class="section-title">ລາຍລະອຽດແຮງງານ (Worker Details)</div>
        <table>
            <thead>
                <tr>
                    <th style="width: 25px;">ລ/ດ</th>
                    <th style="width: 60px;">ເລກທີບັດ (Card ID)</th>
                    <th>ຊື່ ແລະ ນາມສະກຸນ</th>
                    <th style="width: 30px;">ເພດ</th>
                    <th style="width: 60px;">ວັນເດືອນປີເກີດ</th>
                    <th style="width: 40px;">ສັນຊາດ</th>
                    <th style="width: 60px;">ເລກທີພັດສະປອດ</th>
                    <th>ແຂວງເກີດ</th>
                    <th>ນາຍຈ້າງ / ບໍລິສັດ</th>
                    <th>ອາຊີບ/ຕຳແໜ່ງ</th>
                    <th>ສະຖານທີ່ເຮັດວຽກ</th>
                    <th>ເຈົ້າຂອງສະຖານທີ່ (Lessor)</th>
                    <th style="width: 60px;">ເບີໂທ</th>
                    <th style="width: 35px;">ອາຍຸບັດ</th>
                    <th style="width: 50px;">ວັນໝົດອາຍຸ</th>
                    <th style="width: 60px;">ຜູ້ພິມບັດ</th>
                    <th style="width: 40px;">ສະຖານະ</th>
                </tr>
            </thead>
            <tbody>
                ${filteredWorkers.map((w, i) => `
                    <tr>
                        <td style="text-align: center;">${i + 1}</td>
                        <td class="nowrap" style="text-align: center; font-weight: bold;">${w.id}</td>
                        <td>${w.fullName}</td>
                        <td style="text-align: center;">${w.gender === 'Male' ? 'ຊາຍ' : 'ຍິງ'}</td>
                        <td style="text-align: center;">${w.dateOfBirth || '-'}</td>
                        <td style="text-align: center;">${w.nationality}</td>
                        <td style="text-align: center;">${w.passportNumber || '-'}</td>
                        <td style="text-align: center;">${w.birthProvince || '-'}</td>
                        <td>${w.employer}</td>
                        <td>${w.position || '-'}</td>
                        <td>${w.workPlace || '-'}, ${w.district}</td>
                        <td>${w.lessorName || '-'}</td>
                        <td class="nowrap">${w.lessorPhone || '-'}</td>
                        <td style="text-align: center;">${getDuration(w.issueDate, w.expiryDate)}</td>
                        <td style="text-align: center;">${w.expiryDate}</td>
                         <td style="text-align: center;">${getIssuer(w.id)}</td>
                        <td style="text-align: center; font-weight: bold; font-size: 8px; color: ${w.status === 'Active' ? 'green' : 'red'};">
                            ${w.status === 'Active' ? 'Active' : 'Expired'}
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>

         <!-- Signature Section -->
        <div class="mt-12 flex justify-between items-start text-center break-inside-avoid px-2">
          <div class="w-1/3 flex flex-col items-center">
            <p class="font-bold text-sm mb-1">ຫົວໜ້າພະແນກ / ຄະນະກວດກາ</p>
            <p class="text-[10px] text-gray-500 mb-16">(Head of Department / Auditor)</p>
            <div class="w-32 border-b border-dotted border-gray-400 mb-2"></div>
            <p class="text-sm">(......................................................)</p>
          </div>
          <div class="w-1/3 flex flex-col items-center">
             <p class="font-bold text-sm mb-1">ຫົວໜ້າຂະແໜງແຮງງານ</p>
             <p class="text-[10px] text-gray-500 mb-16">(Head of Labor Sector)</p>
             <div class="w-32 border-b border-dotted border-gray-400 mb-2"></div>
             <p class="text-sm">(......................................................)</p>
          </div>
          <div class="w-1/3 flex flex-col items-center">
            <p class="font-bold text-sm mb-1">ຜູ້ສ້າງບົດລາຍງານ</p>
            <p class="text-[10px] text-gray-500 mb-16">(Reporter)</p>
             <p class="text-sm font-bold">...</p>
             <p class="text-xs text-gray-500">...</p>
          </div>
        </div>

        <script>
             window.onload = function() { window.print(); }
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* HEADER & TITLE CONFIGURATION */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
              <div>
                  <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                      <FileBarChart className="text-blue-600" />
                      ລະບົບລາຍງານສະຖິຕິ (Detailed Reporting)
                  </h2>
                  <p className="text-sm text-gray-500 mt-1">ຄັດກອງ ແລະ ສ້າງບົດລາຍງານແບບມາດຕະຖານ.</p>
              </div>
              <button 
                  onClick={handlePrintReport}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-bold shadow-lg shadow-blue-200 transition flex items-center gap-2 whitespace-nowrap"
              >
                  <Printer size={20} />
                  ພິມບົດລາຍງານ (Print Report)
              </button>
          </div>

          {/* Report Header Customization Inputs */}
          <div className="mt-6 pt-4 border-t border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-4">
               <div>
                  <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1 mb-1">
                      <PenTool size={12} /> ຫົວຂໍ້ຫຼັກ (Main Title)
                  </label>
                  <input 
                      type="text" 
                      value={reportTitle}
                      onChange={(e) => setReportTitle(e.target.value)}
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg font-bold text-gray-800 focus:ring-2 focus:ring-blue-500 outline-none"
                  />
               </div>
               <div>
                  <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1 mb-1">
                      <PenTool size={12} /> ຫົວຂໍ້ຍ່ອຍ / ລາຍລະອຽດ (Subtitle)
                  </label>
                  <input 
                      type="text" 
                      value={reportSubtitle}
                      onChange={(e) => setReportSubtitle(e.target.value)}
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-700 focus:ring-2 focus:ring-blue-500 outline-none"
                  />
               </div>
          </div>
      </div>

      {/* FILTERS SECTION */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div className="flex items-center gap-2 mb-4 pb-2 border-b">
            <Filter size={18} className="text-gray-500" />
            <h3 className="font-bold text-gray-700">ເງື່ອນໄຂການຄັດກອງ (Filter Criteria)</h3>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
             {/* 1. Employer Filter */}
             <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1">
                    <Building2 size={12} /> ຫົວໜ່ວຍ/ບໍລິສັດ
                </label>
                <div className="relative">
                    <select 
                        value={filterEmployer} 
                        onChange={(e) => setFilterEmployer(e.target.value)}
                        className="w-full pl-3 pr-8 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none appearance-none"
                    >
                        <option value="All">ທັງໝົດ (All Employers)</option>
                        {employers.map(e => <option key={e.id} value={e.companyName}>{e.companyName}</option>)}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4" />
                </div>
            </div>

            {/* 2. District Filter */}
            <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1">
                    <MapPin size={12} /> ເມືອງ (District)
                </label>
                <div className="relative">
                    <select 
                        value={filterDistrict} 
                        onChange={(e) => { setFilterDistrict(e.target.value); setFilterVillage('All'); }}
                        className="w-full pl-3 pr-8 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none appearance-none"
                    >
                        <option value="All">ທັງໝົດ (All Districts)</option>
                        {districts.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4" />
                </div>
            </div>

             {/* 3. Village Filter */}
             <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1">
                    <MapPin size={12} /> ບ້ານ/ສະຖານທີ່ (Village)
                </label>
                <div className="relative">
                    <select 
                        value={filterVillage} 
                        onChange={(e) => setFilterVillage(e.target.value)}
                        className="w-full pl-3 pr-8 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none appearance-none"
                    >
                        <option value="All">ທັງໝົດ (All Villages)</option>
                        {villages.map(v => <option key={v} value={v}>{v}</option>)}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4" />
                </div>
            </div>

            {/* 4. Nationality Filter */}
            <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1">
                    <Globe size={12} /> ສັນຊາດ (Nationality)
                </label>
                <div className="relative">
                    <select 
                        value={filterNationality} 
                        onChange={(e) => setFilterNationality(e.target.value)}
                        className="w-full pl-3 pr-8 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none appearance-none"
                    >
                        <option value="All">ທັງໝົດ (All Nationalities)</option>
                        {nationalities.map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4" />
                </div>
            </div>

            {/* 5. Status Filter */}
            <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1">
                    <CheckCircle2 size={12} /> ສະຖານະ (Status)
                </label>
                <div className="relative">
                    <select 
                        value={filterStatus} 
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className="w-full pl-3 pr-8 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none appearance-none"
                    >
                        <option value="All">ທັງໝົດ (All Status)</option>
                        <option value="Active">Active (ປົກກະຕິ)</option>
                        <option value="Expired">Expired (ໝົດອາຍຸ)</option>
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4" />
                </div>
            </div>
        </div>
      </div>

      {/* SUMMARY STATS CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center justify-center text-center">
             <p className="text-xs text-gray-500 font-bold uppercase">ຜົນການຄົ້ນຫາ (Total Found)</p>
             <p className="text-3xl font-black text-gray-800 mt-1">{totalCount}</p>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center justify-center text-center border-b-4 border-pink-400">
             <p className="text-xs text-gray-500 font-bold uppercase">ຍິງ (Female)</p>
             <p className="text-3xl font-black text-pink-600 mt-1">{femaleCount}</p>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center justify-center text-center border-b-4 border-blue-400">
             <p className="text-xs text-gray-500 font-bold uppercase">ຊາຍ (Male)</p>
             <p className="text-3xl font-black text-blue-600 mt-1">{maleCount}</p>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col justify-center text-xs">
            <span className="font-bold text-gray-500 mb-2 border-b block pb-1">ສັນຊາດ (Top Nationalities):</span>
            <div className="space-y-1">
                {Object.entries(nationalityStats).slice(0, 3).map(([nat, count]) => (
                    <div key={nat} className="flex justify-between">
                        <span>{nat}</span>
                        <span className="font-bold">{count}</span>
                    </div>
                ))}
            </div>
        </div>
      </div>

      {/* PRINTER STATS TABLE (UI) */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b bg-gray-50 flex justify-between items-center">
            <h3 className="font-bold text-gray-700 flex items-center gap-2">
                <Users size={18} />
                ສະຖິຕິການພິມບັດ (Printer Statistics)
            </h3>
        </div>
        <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
                <thead className="bg-white border-b border-gray-100 text-gray-500 text-xs uppercase">
                    <tr>
                        <th className="px-4 py-3 font-medium">ຊື່ຜູ້ພິມ (Technician)</th>
                        <th className="px-4 py-3 font-medium">ຕຳແໜ່ງ</th>
                        <th className="px-4 py-3 font-medium text-center">ຈຳນວນພິມ (Prints)</th>
                        <th className="px-4 py-3 font-medium text-center">ຈຳນວນພິມຄືນ (Reprints)</th>
                        <th className="px-4 py-3 font-medium text-right">ລວມຍອດເງິນ (Total Amount)</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                    {printerStats.length > 0 ? (
                        printerStats.map((p, i) => (
                            <tr key={i} className="hover:bg-blue-50/30">
                                <td className="px-4 py-3 font-medium text-gray-900">{p.name}</td>
                                <td className="px-4 py-3 text-xs text-gray-500">{p.role}</td>
                                <td className="px-4 py-3 text-center font-bold">{p.totalPrints}</td>
                                <td className="px-4 py-3 text-center text-orange-600">{p.totalReprints}</td>
                                <td className="px-4 py-3 text-right font-mono font-bold text-emerald-600">
                                    {(p.totalOfficialFee + p.totalServiceFee).toLocaleString()}
                                </td>
                            </tr>
                        ))
                    ) : (
                        <tr>
                            <td colSpan={5} className="px-4 py-8 text-center text-gray-400">ຍັງບໍ່ມີຂໍ້ມູນການພິມ (No print records found)</td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
      </div>

      {/* PREVIEW TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b bg-gray-50 flex justify-between items-center">
            <h3 className="font-bold text-gray-700">ຕົວຢ່າງຂໍ້ມູນ (Data Preview)</h3>
            <span className="text-xs text-gray-500">Showing {filteredWorkers.length} records</span>
        </div>
        <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
                <thead className="bg-white border-b border-gray-100 text-gray-500 text-xs uppercase">
                    <tr>
                        <th className="px-4 py-3 font-medium">Card ID</th>
                        <th className="px-4 py-3 font-medium">ຊື່ ແລະ ນາມສະກຸນ</th>
                        <th className="px-4 py-3 font-medium">ສັນຊາດ</th>
                        <th className="px-4 py-3 font-medium">ແຂວງເກີດ</th>
                        <th className="px-4 py-3 font-medium">ນາຍຈ້າງ</th>
                        <th className="px-4 py-3 font-medium text-center">ເຈົ້າຂອງສະຖານທີ່</th>
                        <th className="px-4 py-3 font-medium text-right">ໝົດອາຍຸ</th>
                         <th className="px-4 py-3 font-medium">ຜູ້ພິມ</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                    {filteredWorkers.length > 0 ? (
                        filteredWorkers.map(worker => (
                            <tr key={worker.id} className="hover:bg-blue-50/30">
                                <td className="px-4 py-3 font-mono text-gray-600">{worker.id}</td>
                                <td className="px-4 py-3 font-medium text-gray-900">{worker.fullName}</td>
                                <td className="px-4 py-3">{worker.nationality}</td>
                                <td className="px-4 py-3">{worker.birthProvince || '-'}</td>
                                <td className="px-4 py-3 truncate max-w-[150px]">{worker.employer}</td>
                                <td className="px-4 py-3 text-center">{worker.lessorName || '-'}</td>
                                <td className={`px-4 py-3 text-right font-bold ${worker.status === 'Active' ? 'text-green-600' : 'text-red-600'}`}>
                                    {worker.expiryDate}
                                </td>
                                <td className="px-4 py-3 text-xs text-gray-500">{getIssuer(worker.id)}</td>
                            </tr>
                        ))
                    ) : (
                        <tr>
                            <td colSpan={8} className="px-4 py-8 text-center text-gray-400">ບໍ່ພົບຂໍ້ມູນຕາມເງື່ອນໄຂ (No records found)</td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
      </div>
    </div>
  );
};