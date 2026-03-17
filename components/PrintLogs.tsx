import React, { useState } from 'react';
import { PrintLog, User, SystemSettings } from '../types';
import { History, Search, ShieldCheck, Calendar, CheckCircle, Clock, AlertCircle, Banknote, TrendingUp, Printer, Trash2, Edit, X, Save, AlertTriangle, FileText, XCircle, Send, Sparkles, Bot, Mail, MessageCircle } from 'lucide-react';
import { notifyAdmin, sendEmail, sendWhatsApp } from '../services/notificationService';
import { GoogleGenAI } from "@google/genai";
import { ConfirmModal } from './ConfirmModal';

interface PrintLogsProps {
  logs: PrintLog[];
  currentUser: User;
  onVerify: (logId: string, status: 'Passed' | 'Rejected', note?: string) => void;
  onDelete?: (logId: string) => void;
  onEdit?: (log: PrintLog) => void;
  systemSettings?: SystemSettings;
}

export const PrintLogs: React.FC<PrintLogsProps> = ({ logs, currentUser, onVerify, onDelete, onEdit, systemSettings }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [editingLog, setEditingLog] = useState<PrintLog | null>(null);
  const [verifyingLog, setVerifyingLog] = useState<PrintLog | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  
  // AI Report State
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [aiReportContent, setAiReportContent] = useState<string | null>(null);

  // Verification Modal State
  const [verificationStatus, setVerificationStatus] = useState<'Passed' | 'Rejected'>('Passed');
  const [verificationNote, setVerificationNote] = useState('');

  // Custom Print Message State
  const [customPrintMessage, setCustomPrintMessage] = useState('');
  // Report Title State
  const [reportTitle, setReportTitle] = useState('ບົດລາຍງານສະຫຼຸບການອອກບັດອະນຸຍາດແຮງງານ');
  
  // Status Message State
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error' | 'info', text: string } | null>(null);

  // Confirmation States
  const [confirmWhatsApp, setConfirmWhatsApp] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState(false);

  const handleSendWhatsApp = async () => {
    setConfirmWhatsApp(false);
    setStatusMessage({ type: 'info', text: 'ກຳລັງສົ່ງ WhatsApp... (Sending WhatsApp...)' });
    
    try {
        const dateStr = new Date().toLocaleDateString();
        const message = `Daily Report: ${dateStr}\nTotal Prints: ${filteredLogs.length}\nTotal Revenue: ${(totalGrand || 0).toLocaleString()} LAK`;
        
        const result = await sendWhatsApp('+8562078938888', message);
        
        if (result.simulated) {
            setStatusMessage({ type: 'success', text: 'ສົ່ງ WhatsApp ສຳເລັດ! (Simulation Mode) - ລະບົບຈຳລອງການສົ່ງ' });
        } else {
            setStatusMessage({ type: 'success', text: 'ສົ່ງ WhatsApp ສຳເລັດ! (WhatsApp Sent)' });
        }
    } catch (error: any) {
        console.error('WhatsApp Error:', error);
        setStatusMessage({ type: 'error', text: 'ສົ່ງ WhatsApp ບໍ່ສຳເລັດ: ' + (error.message || error) });
    }
  };

  const handleSendEmailReport = async () => {
    setConfirmEmail(false);
    setStatusMessage({ type: 'info', text: 'ກຳລັງສົ່ງ Email... (Sending Email...)' });

    try {
        const dateStr = new Date().toLocaleDateString();
        const subject = `Daily Report: ${dateStr}`;
        const message = `Daily Report Generated.\nTotal Prints: ${filteredLogs.length}\nTotal Revenue: ${(totalGrand || 0).toLocaleString()} LAK`;
        
        const result = await sendEmail('sonata2bit@gmail.com', subject, message);
        
        if (result.simulated) {
            setStatusMessage({ type: 'success', text: 'ສົ່ງ Email ສຳເລັດ! (Simulation Mode) - ລະບົບຈຳລອງການສົ່ງ' });
        } else {
            setStatusMessage({ type: 'success', text: 'ສົ່ງ Email ສຳເລັດ! (Email Sent)' });
        }
    } catch (error: any) {
        console.error('Email Error:', error);
        setStatusMessage({ type: 'error', text: 'ສົ່ງ Email ບໍ່ສຳເລັດ: ' + (error.message || error) });
    }
  };

  const isManagement = currentUser.role !== 'Technician';

  const filteredLogs = logs.filter(log => 
    log.workerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.workerId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.technicianName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Financial Summary Calculation
  const totalOfficial = filteredLogs.reduce((sum, log) => sum + Number(log.officialFee || 0), 0);
  const totalService = filteredLogs.reduce((sum, log) => sum + Number(log.serviceFee || 0), 0);
  const totalGrand = totalOfficial + totalService;

  const handleAIReport = async () => {
    setIsGeneratingReport(true);
    setStatusMessage({ type: 'info', text: 'ກຳລັງວິເຄາະຂໍ້ມູນດ້ວຍ AI... (Analyzing data with AI...)' });
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const prompt = `
            Act as a professional secretary for the Lao Ministry of Labor.
            Write a formal daily summary report based on the following data:
            - Date: ${new Date().toLocaleDateString('lo-LA')}
            - Total Cards Issued: ${filteredLogs.length}
            - Total Official Fee Revenue: ${totalOfficial.toLocaleString()} LAK
            - Total Service Fee Revenue: ${totalService.toLocaleString()} LAK
            - Total Revenue: ${totalGrand.toLocaleString()} LAK
            
            The report should be in Lao language (Lao PDR), formal tone.
            Structure:
            1. Headline
            2. Summary of Activities
            3. Financial Breakdown
            4. Conclusion/Recommendations (Keep it brief and positive)
        `;

        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: prompt,
        });

        setAiReportContent(response.text);
        setStatusMessage({ type: 'success', text: 'ສ້າງບົດລາຍງານ AI ສຳເລັດ! (AI Report Generated)' });
    } catch (error: any) {
        console.error("AI Generation Error:", error);
        setStatusMessage({ type: 'error', text: 'ບໍ່ສາມາດສ້າງບົດລາຍງານດ້ວຍ AI ໄດ້: ' + (error.message || 'Unknown Error') });
    } finally {
        setIsGeneratingReport(false);
        // Clear status after 5 seconds
        setTimeout(() => setStatusMessage(null), 5000);
    }
  };

  const handleSendAIReport = async () => {
      if (!aiReportContent) return;
      try {
          await notifyAdmin('REPORT', { 
              totalPrints: filteredLogs.length, 
              totalRevenue: totalGrand,
              aiSummary: aiReportContent 
          });
          alert('ສົ່ງບົດລາຍງານ AI ສຳເລັດ! (AI Report Sent - Simulation Mode)');
          setAiReportContent(null);
      } catch (error) {
          alert('Failed to send report');
      }
  };

  const handleOpenVerifyModal = (log: PrintLog) => {
      setVerifyingLog(log);
      setVerificationStatus(log.auditStatus === 'Rejected' ? 'Rejected' : 'Passed');
      setVerificationNote(log.auditNote || '');
  };

  const submitVerification = () => {
      if (verifyingLog) {
          onVerify(verifyingLog.id, verificationStatus, verificationNote);
          setVerifyingLog(null);
      }
  };

  const handleOpenEdit = (log: PrintLog) => {
      setEditingLog({ ...log }); // Clone to edit
  };

  const submitEdit = () => {
      if (editingLog && onEdit) {
          const updated = {
              ...editingLog,
              totalAmount: Number(editingLog.officialFee || 0) + Number(editingLog.serviceFee || 0)
          };
          onEdit(updated);
          setEditingLog(null);
      }
  };

  const confirmDelete = () => {
      if (deleteId && onDelete) {
          onDelete(deleteId);
          setDeleteId(null);
      }
  };

  const handlePrintReport = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const dateStr = new Date().toLocaleString('lo-LA');
    const totalWorkers = filteredLogs.length;
    const maleCount = filteredLogs.filter(l => l.workerGender === 'Male').length;
    const femaleCount = filteredLogs.filter(l => l.workerGender === 'Female').length;
    
    // Group by Nationality
    const natStats = filteredLogs.reduce((acc, log) => {
        const nat = log.workerNationality || 'Unknown';
        acc[nat] = (acc[nat] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const natRows = Object.entries(natStats).map(([nat, count]) => `
        <tr>
            <td class="border border-gray-300 px-2 py-1">${nat}</td>
            <td class="border border-gray-300 px-2 py-1 text-center">${count}</td>
        </tr>
    `).join('');

    const emblemSrc = systemSettings?.nationalEmblemUrl || "https://upload.wikimedia.org/wikipedia/commons/thumb/4/46/Emblem_of_Laos.svg/250px-Emblem_of_Laos.svg.png";

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="lo">
      <head>
        <meta charset="UTF-8">
        <title>ບົດລາຍງານສະຫຼຸບ - Work Permit Report</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://fonts.googleapis.com/css2?family=Noto+Serif+Lao:wght@100..900&display=swap" rel="stylesheet">
        <style>
          body { font-family: 'Noto Serif Lao', serif; background: white; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          @media print {
            @page { size: A4; margin: 20mm; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body class="p-8 max-w-[210mm] mx-auto text-black">
        
        <div class="text-center mb-8">
          <img src="${emblemSrc}" class="h-16 mx-auto mb-2 opacity-90 object-contain" />
          <h1 class="text-sm font-bold">ສາທາລະນະລັດ ປະຊາທິປະໄຕ ປະຊາຊົນລາວ</h1>
          <p class="text-xs">ສັນຕິພາບ ເອກະລາດ ປະຊາທິປະໄຕ ເອກະພາບ ວັດທະນະຖາວອນ</p>
          <div class="border-b border-black w-32 mx-auto my-2"></div>
          <h2 class="text-xl font-bold mt-6 underline decoration-double underline-offset-4">${reportTitle}</h2>
          <p class="text-sm mt-1 text-gray-600">ປະຈຳວັນທີ: ${dateStr}</p>
        </div>

        ${customPrintMessage ? `
        <div class="mb-6 border border-gray-300 rounded p-4 bg-gray-50">
            <h3 class="font-bold border-b border-gray-300 pb-2 mb-2 text-sm">ໝາຍເຫດເພີ່ມເຕີມ (Note)</h3>
            <p class="text-sm whitespace-pre-wrap">${customPrintMessage}</p>
        </div>
        ` : ''}

        <div class="mb-6 flex gap-6">
            <div class="flex-1 border border-gray-300 rounded p-4 bg-gray-50">
                <h3 class="font-bold border-b border-gray-300 pb-2 mb-2">ຂໍ້ມູນລວມ (Summary)</h3>
                <div class="grid grid-cols-2 gap-y-2 text-sm">
                    <span class="text-gray-600">ຈຳນວນບັດທັງໝົດ:</span>
                    <span class="font-bold text-right">${totalWorkers}</span>
                    <span class="text-gray-600">ຍິງ (Female):</span>
                    <span class="font-bold text-right text-pink-700">${femaleCount}</span>
                    <span class="text-gray-600">ຊາຍ (Male):</span>
                    <span class="font-bold text-right text-blue-700">${maleCount}</span>
                </div>
            </div>
            <div class="flex-1 border border-gray-300 rounded p-4 bg-gray-50">
                <h3 class="font-bold border-b border-gray-300 pb-2 mb-2">ລາຍຮັບ (Revenue)</h3>
                <div class="grid grid-cols-2 gap-y-2 text-sm">
                    <span class="text-gray-600">ຄ່າທຳນຽມ (Official):</span>
                    <span class="font-bold text-right">${totalOfficial.toLocaleString()}</span>
                    <span class="text-gray-600">ຄ່າບໍລິການ (Service):</span>
                    <span class="font-bold text-right">${totalService.toLocaleString()}</span>
                    <span class="text-gray-600 font-bold border-t pt-1 mt-1">ລວມທັງໝົດ:</span>
                    <span class="font-bold text-right border-t pt-1 mt-1 border-gray-400">${totalGrand.toLocaleString()}</span>
                </div>
            </div>
            <div class="w-1/3 border border-gray-300 rounded p-4 bg-gray-50">
                <h3 class="font-bold border-b border-gray-300 pb-2 mb-2">ແຍກຕາມສັນຊາດ</h3>
                <table class="w-full text-xs">
                    <thead>
                        <tr class="bg-gray-200">
                            <th class="text-left px-2 py-1">ສັນຊາດ</th>
                            <th class="text-center px-2 py-1">ຈຳນວນ</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${natRows}
                    </tbody>
                </table>
            </div>
        </div>

        <table class="w-full text-left border-collapse border border-gray-300 text-[10px] mb-8">
          <thead>
            <tr class="bg-gray-100">
              <th class="border border-gray-300 px-2 py-2 w-8">ລ/ດ</th>
              <th class="border border-gray-300 px-2 py-2">ວັນທີ & ເວລາ</th>
              <th class="border border-gray-300 px-2 py-2">ຊື່ແຮງງານ (Worker Name)</th>
              <th class="border border-gray-300 px-2 py-2">ເພດ</th>
              <th class="border border-gray-300 px-2 py-2">ສັນຊາດ</th>
              <th class="border border-gray-300 px-2 py-2">ລະຫັດ (ID)</th>
              <th class="border border-gray-300 px-2 py-2">ຜູ້ອອກບັດ (Issuer) / ຈຸດບໍລິການ (Station)</th>
              <th class="border border-gray-300 px-2 py-2 text-right">ຄ່າທຳນຽມ</th>
              <th class="border border-gray-300 px-2 py-2 text-right">ຄ່າບໍລິການ</th>
              <th class="border border-gray-300 px-2 py-2 text-right">ລວມ</th>
            </tr>
          </thead>
          <tbody>
            ${filteredLogs.map((log, index) => `
              <tr>
                <td class="border border-gray-300 px-2 py-1 text-center">${index + 1}</td>
                <td class="border border-gray-300 px-2 py-1">${log.printDate}</td>
                <td class="border border-gray-300 px-2 py-1 font-bold uppercase">${log.workerName}</td>
                <td class="border border-gray-300 px-2 py-1 text-center">${log.workerGender === 'Male' ? 'ຊາຍ' : 'ຍິງ'}</td>
                <td class="border border-gray-300 px-2 py-1 uppercase">${log.workerNationality}</td>
                <td class="border border-gray-300 px-2 py-1 font-mono">${log.workerId}</td>
                <td class="border border-gray-300 px-2 py-1">
                    <div>${log.technicianName}</div>
                    ${log.stationName ? `<div class="text-[9px] text-gray-500 font-bold">@ ${log.stationName}</div>` : ''}
                </td>
                <td class="border border-gray-300 px-2 py-1 text-right">${log.officialFee?.toLocaleString() ?? '-'}</td>
                <td class="border border-gray-300 px-2 py-1 text-right">${log.serviceFee?.toLocaleString() ?? '-'}</td>
                <td class="border border-gray-300 px-2 py-1 text-right font-bold">${(Number(log.officialFee || 0) + Number(log.serviceFee || 0)).toLocaleString()}</td>
              </tr>
            `).join('')}
            <tr class="bg-gray-100 font-bold">
              <td colspan="7" class="border border-gray-300 px-2 py-1 text-right">ລວມທັງໝົດ (Grand Total)</td>
              <td class="border border-gray-300 px-2 py-1 text-right">${totalOfficial.toLocaleString()}</td>
              <td class="border border-gray-300 px-2 py-1 text-right">${totalService.toLocaleString()}</td>
              <td class="border border-gray-300 px-2 py-1 text-right underline decoration-double">${totalGrand.toLocaleString()}</td>
            </tr>
          </tbody>
        </table>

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
             <p class="text-sm font-bold">${currentUser.name}</p>
             <p class="text-xs text-gray-500">${currentUser.position}</p>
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
    <div className="space-y-4 animate-fade-in">
                {/* Status Message Display */}
                {statusMessage && (
                    <div className={`fixed top-4 right-4 z-50 px-6 py-4 rounded-xl shadow-2xl border flex items-center gap-3 animate-fade-in ${
                        statusMessage.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' :
                        statusMessage.type === 'error' ? 'bg-red-50 border-red-200 text-red-800' :
                        'bg-blue-50 border-blue-200 text-blue-800'
                    }`}>
                        {statusMessage.type === 'success' ? <CheckCircle size={24} /> :
                         statusMessage.type === 'error' ? <AlertTriangle size={24} /> :
                         <Clock size={24} className="animate-spin" />}
                        <div>
                            <p className="font-bold">{statusMessage.type === 'success' ? 'ສຳເລັດ (Success)' : statusMessage.type === 'error' ? 'ຜິດພາດ (Error)' : 'ກຳລັງປະມວນຜົນ (Processing)'}</p>
                            <p className="text-sm">{statusMessage.text}</p>
                        </div>
                        <button onClick={() => setStatusMessage(null)} className="ml-4 text-gray-400 hover:text-gray-600">
                            <X size={18} />
                        </button>
                    </div>
                )}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-blue-200 flex flex-col gap-4">
        
        {/* Header Title */}
        <div className="flex justify-between items-start">
            <div>
                <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                    <History className="text-blue-600" size={20} />
                    ລາຍງານ ແລະ ການຕິດຕາມ (Audit & Reports)
                </h2>
                <p className="text-[10px] text-gray-500 mt-0.5">ຕິດຕາມການພິມບັດ ແລະ ສະຫຼຸບລາຍຮັບຄ່າທຳນຽມຕ່າງໆ</p>
            </div>
             {isManagement && (
              <div className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-lg border border-emerald-100 flex items-center gap-1.5 font-bold text-[10px] whitespace-nowrap hidden md:flex">
                <ShieldCheck size={14} />
                ADMIN VIEW
              </div>
            )}
        </div>

        {/* Controls Toolbar */}
        <div className="flex flex-col xl:flex-row gap-3 justify-between items-start xl:items-center">
            
            {/* Inputs Group */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 w-full xl:w-auto flex-1">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input 
                        type="text" 
                        placeholder="ຄົ້ນຫາ..." 
                        className="w-full pl-9 pr-4 py-1.5 border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                
                <div>
                    <input 
                        type="text" 
                        placeholder="ຫົວຂໍ້ບົດລາຍງານ..." 
                        className="w-full px-3 py-1.5 border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs font-bold text-gray-700"
                        value={reportTitle}
                        onChange={(e) => setReportTitle(e.target.value)}
                    />
                </div>

                <div>
                    <input 
                        type="text" 
                        placeholder="ໝາຍເຫດ..." 
                        className="w-full px-3 py-1.5 border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs"
                        value={customPrintMessage}
                        onChange={(e) => setCustomPrintMessage(e.target.value)}
                    />
                </div>
            </div>

            {/* Actions Group */}
            <div className="flex flex-wrap gap-2 w-full xl:w-auto justify-end">
                <button 
                    onClick={handlePrintReport}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg font-medium shadow-sm transition flex items-center gap-2 whitespace-nowrap text-sm"
                    title="Print Report"
                >
                    <Printer size={16} />
                    <span className="hidden sm:inline">ພິມ</span>
                </button>

                {currentUser.role === 'Committee' && (
                <button 
                    onClick={handleAIReport}
                    disabled={isGeneratingReport}
                    className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-1.5 rounded-lg font-medium shadow-sm transition flex items-center gap-2 whitespace-nowrap disabled:opacity-50 border-2 border-purple-400 text-sm"
                    title="Generate AI Report"
                >
                    {isGeneratingReport ? <Clock size={16} className="animate-spin" /> : <Sparkles size={16} />}
                    <span className="hidden sm:inline">ວິເຄາະ AI</span>
                    <span className="sm:hidden">AI</span>
                </button>
                )}

                <div className="h-6 w-px bg-gray-300 mx-1 hidden sm:block"></div>

                <button 
                    type="button"
                    onClick={() => setConfirmWhatsApp(true)}
                    className="bg-green-600 hover:bg-green-700 text-white px-2.5 py-1.5 rounded-lg font-medium shadow-sm transition flex items-center gap-1.5 whitespace-nowrap text-sm"
                    title="Send via WhatsApp"
                >
                    <MessageCircle size={16} />
                    <span className="hidden sm:inline">WhatsApp</span>
                </button>

                <button 
                    type="button"
                    onClick={() => setConfirmEmail(true)}
                    className="bg-red-500 hover:bg-red-600 text-white px-2.5 py-1.5 rounded-lg font-medium shadow-sm transition flex items-center gap-1.5 whitespace-nowrap text-sm"
                    title="Send via Email"
                >
                    <Mail size={16} />
                    <span className="hidden sm:inline">Email</span>
                </button>
            </div>
        </div>
      </div>

      {isManagement && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            <div className="bg-white p-4 rounded-xl border border-blue-200 shadow-sm flex flex-col">
                <div className="flex items-center gap-2 text-gray-500 mb-1">
                    <Banknote size={16} />
                    <span className="text-[10px] font-bold uppercase">ຄ່າທຳນຽມບັດ (Official)</span>
                </div>
                <div className="text-xl font-black text-gray-800">{totalOfficial.toLocaleString()} <span className="text-xs font-medium text-gray-400">LAK</span></div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-blue-200 shadow-sm flex flex-col">
                <div className="flex items-center gap-2 text-blue-600 mb-1">
                    <TrendingUp size={16} />
                    <span className="text-[10px] font-bold uppercase">ຄ່າບໍລິການ (Service)</span>
                </div>
                <div className="text-xl font-black text-blue-600">{totalService.toLocaleString()} <span className="text-xs font-medium text-blue-300">LAK</span></div>
            </div>
            <div className="bg-gradient-to-r from-emerald-600 to-emerald-500 p-4 rounded-xl border border-emerald-500 shadow-md flex flex-col text-white sm:col-span-2 md:col-span-1">
                <div className="flex items-center gap-2 text-emerald-100 mb-1">
                    <ShieldCheck size={16} />
                    <span className="text-[10px] font-bold uppercase">ລວມທັງໝົດ (Total Revenue)</span>
                </div>
                <div className="text-xl font-black">{totalGrand.toLocaleString()} <span className="text-xs font-medium text-emerald-200">LAK</span></div>
            </div>
        </div>
      )}

      {/* Mobile Card View (Visible only on small screens) */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {filteredLogs.map(log => (
            <div key={log.id} className="bg-white p-4 rounded-xl shadow-sm border border-blue-100 relative group">
                <div className="flex justify-between items-start mb-3">
                    <div className="flex flex-col">
                        <div className="flex items-center gap-1.5 text-[10px] text-gray-500 font-medium">
                            <Calendar size={12} className="text-gray-400" />
                            {log.printDate}
                        </div>
                        <h3 className="font-bold text-gray-900 uppercase text-xs mt-1">{log.workerName}</h3>
                        <p className="text-[9px] text-blue-600 font-mono">ID: {log.workerId} | {log.workerNationality}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                        {log.auditStatus === 'Passed' ? (
                            <span className="flex items-center gap-1 text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full text-[8px] font-black uppercase">
                                <CheckCircle size={10} /> Passed
                            </span>
                        ) : log.auditStatus === 'Rejected' ? (
                            <span className="flex items-center gap-1 text-red-600 bg-red-50 px-2 py-0.5 rounded-full text-[8px] font-black uppercase">
                                <XCircle size={10} /> Rejected
                            </span>
                        ) : (
                            <span className="text-[8px] text-amber-500 font-bold uppercase flex items-center gap-1">
                                <Clock size={10} /> Pending
                            </span>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 py-3 border-y border-gray-50">
                    <div className="flex flex-col">
                        <span className="text-[9px] text-gray-400 font-bold uppercase">ຜູ້ພິມ (Issuer)</span>
                        <div className="flex items-center gap-2 mt-1">
                            <div className="w-6 h-6 bg-amber-100 rounded-full flex items-center justify-center text-[8px] font-bold text-amber-600 border border-amber-200">
                                {log.technicianName.charAt(0)}
                            </div>
                            <span className="text-[10px] font-bold text-gray-700 truncate">{log.technicianName}</span>
                        </div>
                    </div>
                    <div className="flex flex-col items-end">
                        <span className="text-[9px] text-gray-400 font-bold uppercase">ຄ່າບໍລິການ</span>
                        <span className="text-xs font-black text-blue-600 mt-1">{log.serviceFee?.toLocaleString()} LAK</span>
                    </div>
                </div>

                <div className="mt-3 flex justify-between items-center">
                    <div className="flex gap-1">
                        {isManagement && (
                            <>
                                <button onClick={() => handleOpenVerifyModal(log)} className="p-1.5 bg-blue-50 text-blue-600 rounded-lg border border-blue-100" title="Verify">
                                    <ShieldCheck size={14} />
                                </button>
                                <button onClick={() => handleOpenEdit(log)} className="p-1.5 bg-gray-50 text-gray-600 rounded-lg border border-gray-100" title="Edit">
                                    <Edit size={14} />
                                </button>
                                <button onClick={() => setDeleteId(log.id)} className="p-1.5 bg-red-50 text-red-600 rounded-lg border border-red-100" title="Delete">
                                    <Trash2 size={14} />
                                </button>
                            </>
                        )}
                    </div>
                    <div className="text-right">
                        <span className="text-[9px] text-gray-400 block">ຄ່າທຳນຽມ</span>
                        <span className="text-[10px] font-bold text-gray-600">{log.officialFee?.toLocaleString()} LAK</span>
                    </div>
                </div>
            </div>
        ))}
      </div>

      {/* Desktop Table View (Hidden on small screens) */}
      <div className="hidden md:block bg-white rounded-xl shadow-sm border border-blue-200 overflow-hidden">
        <div className="overflow-x-auto">
            <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-blue-200">
                    <tr>
                        <th className="py-3 px-4 text-[9px] font-bold text-slate-500 uppercase tracking-wider">ວັນທີ (Date)</th>
                        <th className="py-3 px-4 text-[9px] font-bold text-slate-500 uppercase tracking-wider">ແຮງງານ (Worker)</th>
                        <th className="py-3 px-4 text-[9px] font-bold text-slate-500 uppercase tracking-wider">ຜູ້ພິມ (Issuer)</th>
                        <th className="py-3 px-4 text-[9px] font-bold text-slate-500 uppercase tracking-wider text-right">ຄ່າທຳນຽມ (Fee)</th>
                        <th className="py-3 px-4 text-[9px] font-bold text-slate-500 uppercase tracking-wider text-right">ຄ່າບໍລິການ (Service)</th>
                        <th className="py-3 px-4 text-[9px] font-bold text-slate-500 uppercase tracking-wider text-center">ສະຖານະ (Audit)</th>
                        {isManagement && <th className="py-3 px-4 text-[9px] font-bold text-slate-500 uppercase tracking-wider text-right">ຈັດການ (Action)</th>}
                    </tr>
                </thead>
                <tbody className="divide-y divide-blue-100">
                    {filteredLogs.map(log => (
                        <tr key={log.id} className="hover:bg-blue-50/20 transition group">
                            <td className="py-3 px-4">
                                <div className="flex flex-col">
                                    <div className="flex items-center gap-1.5 text-xs text-gray-700 font-medium">
                                        <Calendar size={12} className="text-gray-400" />
                                        {log.printDate.split(',')[0]}
                                    </div>
                                    <span className="text-[9px] text-gray-400 pl-4">{log.printDate.split(',')[1]}</span>
                                </div>
                            </td>
                            <td className="py-3 px-4">
                                <div className="font-bold text-gray-900 uppercase text-xs">{log.workerName}</div>
                                <div className="text-[9px] text-blue-600 font-mono">
                                    ID: {log.workerId} 
                                    <span className="text-gray-400 mx-1">|</span> 
                                    {log.workerNationality}
                                </div>
                            </td>
                            <td className="py-3 px-4">
                                <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 bg-amber-100 rounded-full flex items-center justify-center text-[9px] font-bold text-amber-600 border border-amber-200">
                                        {log.technicianName.charAt(0)}
                                    </div>
                                    <div>
                                        <div className="text-xs font-bold text-gray-700">{log.technicianName}</div>
                                        <div className="text-[8px] text-gray-400 uppercase tracking-tighter">{log.technicianRole}</div>
                                        {log.stationName && (
                                            <div className="text-[8px] text-blue-500 font-bold flex items-center gap-0.5 mt-0.5">
                                                <Printer size={8} />
                                                {log.stationName}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-[10px] text-gray-600">
                                {log.officialFee ? log.officialFee.toLocaleString() : '-'}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-[10px] text-blue-600 font-bold">
                                {log.serviceFee ? log.serviceFee.toLocaleString() : '-'}
                            </td>
                            <td className="py-3 px-4 text-center">
                                {log.auditStatus === 'Passed' ? (
                                    <button onClick={() => isManagement && handleOpenVerifyModal(log)} className="flex items-center justify-center gap-1 text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full w-full">
                                        <CheckCircle size={12} />
                                        <span className="text-[9px] font-black uppercase">Passed</span>
                                    </button>
                                ) : log.auditStatus === 'Rejected' ? (
                                    <button onClick={() => isManagement && handleOpenVerifyModal(log)} className="flex items-center justify-center gap-1 text-red-600 bg-red-50 px-2 py-0.5 rounded-full w-full">
                                        <XCircle size={12} />
                                        <span className="text-[9px] font-black uppercase">Rejected</span>
                                    </button>
                                ) : (
                                    <div className="flex flex-col items-center gap-1">
                                        {isManagement ? (
                                            <button 
                                                onClick={() => handleOpenVerifyModal(log)}
                                                className="text-[9px] bg-blue-600 text-white px-2 py-0.5 rounded shadow-sm hover:bg-blue-700 transition"
                                            >
                                                ກວດສອບ
                                            </button>
                                        ) : (
                                            <span className="text-[8px] text-amber-500 font-bold uppercase flex items-center gap-1">
                                                <Clock size={10} /> Pending
                                            </span>
                                        )}
                                    </div>
                                )}
                            </td>
                            {isManagement && (
                                <td className="py-3 px-4 text-right">
                                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button 
                                            onClick={() => handleOpenEdit(log)}
                                            className="p-1 bg-gray-100 text-gray-600 rounded hover:bg-blue-50 hover:text-blue-600 transition"
                                            title="Edit Log"
                                        >
                                            <Edit size={12} />
                                        </button>
                                        <button 
                                            onClick={() => setDeleteId(log.id)}
                                            className="p-1 bg-gray-100 text-gray-600 rounded hover:bg-red-50 hover:text-red-600 transition"
                                            title="Delete Log"
                                        >
                                            <Trash2 size={12} />
                                        </button>
                                    </div>
                                </td>
                            )}
                        </tr>
                    ))}
                    {filteredLogs.length === 0 && (
                        <tr>
                            <td colSpan={7} className="py-16 text-center">
                                <div className="flex flex-col items-center gap-3">
                                    <History size={48} className="text-gray-200" />
                                    <p className="text-gray-400 italic text-sm">ບໍ່ມີປະຫວັດການພິມບັດ (No print history recorded)</p>
                                </div>
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
      </div>
      
      {/* Verify Modal */}
      {verifyingLog && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white rounded-t-2xl sm:rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-slide-up sm:animate-fade-in">
                <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto mt-3 mb-1 sm:hidden"></div>
                <div className="bg-slate-50 px-4 py-3 border-b flex justify-between items-center">
                    <h3 className="text-base font-bold text-gray-800 flex items-center gap-2">
                        <ShieldCheck size={18} className="text-blue-600" />
                        ກວດສອບລາຍການ (Audit Log)
                    </h3>
                    <button onClick={() => setVerifyingLog(null)} className="text-gray-400 hover:text-gray-600">
                        <X size={20} />
                    </button>
                </div>
                <div className="p-4 space-y-3">
                    <div>
                        <p className="text-[10px] text-gray-500 uppercase font-bold mb-0.5">ແຮງງານ (Worker)</p>
                        <p className="font-bold text-gray-800 text-sm">{verifyingLog.workerName} (ID: {verifyingLog.workerId})</p>
                    </div>
                    
                    <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1.5">ຜົນການກວດສອບ (Result)</label>
                        <div className="flex gap-3">
                            <button 
                                onClick={() => setVerificationStatus('Passed')}
                                className={`flex-1 py-2 rounded-xl border-2 flex flex-col items-center gap-1 transition ${verificationStatus === 'Passed' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-gray-200 hover:border-emerald-200'}`}
                            >
                                <CheckCircle size={20} className={verificationStatus === 'Passed' ? 'text-emerald-600' : 'text-gray-300'} />
                                <span className="font-bold text-xs">ຜ່ານ (Passed)</span>
                            </button>
                            <button 
                                onClick={() => setVerificationStatus('Rejected')}
                                className={`flex-1 py-2 rounded-xl border-2 flex flex-col items-center gap-1 transition ${verificationStatus === 'Rejected' ? 'border-red-500 bg-red-50 text-red-700' : 'border-gray-200 hover:border-red-200'}`}
                            >
                                <XCircle size={20} className={verificationStatus === 'Rejected' ? 'text-red-600' : 'text-gray-300'} />
                                <span className="font-bold text-xs">ບໍ່ຜ່ານ (Rejected)</span>
                            </button>
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">ໝາຍເຫດ (Audit Note)</label>
                        <textarea 
                            value={verificationNote}
                            onChange={(e) => setVerificationNote(e.target.value)}
                            className="w-full px-3 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-xs h-20"
                            placeholder="ລະບຸເຫດຜົນ ຫຼື ໝາຍເຫດເພີ່ມເຕີມ..."
                        ></textarea>
                    </div>

                    <button 
                        onClick={submitVerification}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl font-bold shadow-lg mt-1 text-sm"
                    >
                        ບັນທຶກຜົນການກວດສອບ (Save)
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* Edit Log Modal */}
      {editingLog && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white rounded-t-2xl sm:rounded-xl shadow-2xl w-full max-w-md animate-slide-up sm:animate-fade-in">
                <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto mt-3 mb-1 sm:hidden"></div>
                <div className="px-4 py-3 border-b flex justify-between items-center bg-gray-50">
                    <h3 className="text-base font-bold text-gray-800 flex items-center gap-2">
                        <Edit size={18} className="text-blue-600" />
                        ແກ້ໄຂບັນທຶກ (Edit Log)
                    </h3>
                    <button onClick={() => setEditingLog(null)} className="text-gray-400 hover:text-gray-600">
                        <X size={20} />
                    </button>
                </div>
                <div className="p-4 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                        <div className="col-span-2">
                             <label className="block text-xs font-medium text-gray-700 mb-1">ຊື່ແຮງງານ (Worker Name)</label>
                             <input type="text" className="w-full px-3 py-1.5 border rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed text-xs" 
                                value={editingLog.workerName} disabled />
                        </div>
                        <div>
                             <label className="block text-xs font-medium text-gray-700 mb-1">ຄ່າທຳນຽມ (Fee)</label>
                             <input type="number" className="w-full px-3 py-1.5 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-xs" 
                                value={editingLog.officialFee} onChange={e => setEditingLog({...editingLog, officialFee: Number(e.target.value)})} />
                        </div>
                        <div>
                             <label className="block text-xs font-medium text-gray-700 mb-1">ຄ່າບໍລິການ (Service)</label>
                             <input type="number" className="w-full px-3 py-1.5 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-xs" 
                                value={editingLog.serviceFee} onChange={e => setEditingLog({...editingLog, serviceFee: Number(e.target.value)})} />
                        </div>
                         <div className="col-span-2">
                             <label className="block text-xs font-medium text-gray-700 mb-1">ຊື່ວິຊາການ (Technician)</label>
                             <input type="text" className="w-full px-3 py-1.5 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-xs" 
                                value={editingLog.technicianName} onChange={e => setEditingLog({...editingLog, technicianName: e.target.value})} />
                        </div>
                    </div>
                    <button onClick={submitEdit} className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg font-bold shadow-sm mt-1 text-sm">
                        ບັນທຶກການແກ້ໄຂ (Update)
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* AI Report Modal */}
      {aiReportContent && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-t-2xl sm:rounded-xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh] animate-slide-up sm:animate-fade-in">
                <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto mt-3 mb-1 sm:hidden"></div>
                <div className="p-4 border-b flex justify-between items-center bg-purple-50">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center text-purple-600">
                            <Bot size={20} />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-gray-800">ບົດລາຍງານອັດສະລິຍະ (AI Report)</h3>
                            <p className="text-[10px] text-purple-600 font-medium">Generated by Gemini 2.5 Flash</p>
                        </div>
                    </div>
                    <button onClick={() => setAiReportContent(null)} className="text-gray-400 hover:text-gray-600">
                        <X size={20} />
                    </button>
                </div>
                
                <div className="p-4 overflow-y-auto flex-1 bg-gray-50">
                    <div className="prose prose-sm max-w-none p-4 bg-white rounded-xl shadow-sm border border-gray-100 whitespace-pre-wrap font-['Phetsarath_OT'] text-xs">
                        {aiReportContent}
                    </div>
                </div>

                <div className="p-3 border-t bg-white flex justify-end gap-2 rounded-b-xl">
                    <button 
                        onClick={() => setAiReportContent(null)}
                        className="px-3 py-1.5 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition text-sm"
                    >
                        ປິດ (Close)
                    </button>
                    <button 
                        onClick={handleSendAIReport}
                        className="px-4 py-1.5 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition shadow-lg shadow-purple-900/20 flex items-center gap-2 text-sm"
                    >
                        <Send size={16} />
                        ສົ່ງລາຍງານ (Send Report)
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* Confirmation Modals */}
      <ConfirmModal
        isOpen={confirmWhatsApp}
        title="ຢືນຢັນການສົ່ງ WhatsApp"
        message="ທ່ານຕ້ອງການສົ່ງລາຍງານສະຫຼຸບປະຈຳວັນຜ່ານ WhatsApp ຫາຜູ້ບໍລິຫານ ຫຼື ບໍ່?"
        onConfirm={handleSendWhatsApp}
        onCancel={() => setConfirmWhatsApp(false)}
        type="info"
      />

      <ConfirmModal
        isOpen={confirmEmail}
        title="ຢືນຢັນການສົ່ງ Email"
        message="ທ່ານຕ້ອງການສົ່ງລາຍງານສະຫຼຸບປະຈຳວັນຜ່ານ Email ຫາຜູ້ບໍລິຫານ ຫຼື ບໍ່?"
        onConfirm={handleSendEmailReport}
        onCancel={() => setConfirmEmail(false)}
        type="info"
      />

      <ConfirmModal
        isOpen={!!deleteId}
        title="ຢືນຢັນການລຶບ"
        message="ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບລາຍການນີ້? ການກະທຳນີ້ບໍ່ສາມາດຍົກເລີກໄດ້."
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
        type="danger"
      />
    </div>
  );
};
