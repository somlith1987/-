import React, { useState } from 'react';
import { Worker, SystemSettings, PrintLog } from '../types';
import { Printer, X, CreditCard, AlertTriangle, RefreshCw, RefreshCcw, Check, Download, FileText } from 'lucide-react';
import html2pdf from 'html2pdf.js';

interface CardPreviewProps {
  worker: Worker;
  onClose?: () => void;
  onRecordPrint?: (worker: Worker, cardSize: string, actionType?: 'Print' | 'Reprint') => void;
  onRenew?: (worker: Worker) => void; 
  onPrintReport?: (worker: Worker) => void;
  printMode?: boolean;
  systemSettings?: SystemSettings;
  printLogs?: PrintLog[];
}

// A4 Standard (210 x 297 mm)
// We fit 8 cards per page (2x4 grid)
// Card size: 100 x 70 mm
const CARD_LAYOUT = {
  name: 'A4 - 8 Cards per Page',
  width: '100mm',
  height: '70mm',
  pageW: '210mm',
  pageH: '297mm'
};

export const CardPreview: React.FC<CardPreviewProps> = ({ worker, onClose, onRecordPrint, onRenew, onPrintReport, printMode = false, systemSettings, printLogs = [] }) => {
  const [confirmAction, setConfirmAction] = useState<'reprint' | 'warn_printed' | null>(null);
  
  const isExpired = worker.status === 'Expired';
  const printCount = printLogs.filter(l => l.workerId === worker.id).length;

  const initiatePrint = () => {
      if (printCount > 0) {
          setConfirmAction('warn_printed');
      } else {
          executePrint('Print');
      }
  };

  const initiateReprint = () => {
      setConfirmAction('reprint');
  };

  const executePrint = (actionType: 'Print' | 'Reprint', side: 'both' | 'front' | 'back' = 'both') => {
    // Close modal if open
    setConfirmAction(null);

    const printContent = document.getElementById('printable-area-wrapper');
    if (!printContent) return;

    // Record the print action
    if (onRecordPrint) {
        onRecordPrint(worker, CARD_LAYOUT.name, actionType);
    }

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
        alert("Please allow popups to print (ກະລຸນາເປີດອະນຸຍາດ Popup)");
        return;
    }

    const showFront = side === 'both' || side === 'front';
    const showBack = side === 'both' || side === 'back';

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="lo">
      <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Print Work Permit - ${worker.fullName}</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <link href="https://fonts.googleapis.com/css2?family=Noto+Serif+Lao:wght@100;200;300;400;500;600;700;800;900&display=swap" rel="stylesheet">
          <style>
              @page {
                  size: ${CARD_LAYOUT.pageW} ${CARD_LAYOUT.pageH}; 
                  margin: 0;
                  padding: 0;
              }
              html, body {
                  width: ${CARD_LAYOUT.pageW};
                  height: ${CARD_LAYOUT.pageH};
                  margin: 0;
                  padding: 0;
                  overflow: hidden;
              }
              body { 
                font-family: 'Phetsarath OT', 'Saysettha OT', 'Noto Serif Lao', serif; 
                background-color: white; 
              }
              
              .print-page {
                width: ${CARD_LAYOUT.pageW};
                height: ${CARD_LAYOUT.pageH};
                display: flex;
                align-items: center;
                justify-content: center;
                page-break-after: always;
                overflow: hidden;
              }

              .grid-container {
                display: flex;
                justify-content: center;
                align-items: center;
              }

              .card-face {
                width: ${CARD_LAYOUT.width}; 
                height: ${CARD_LAYOUT.height};
                box-sizing: border-box; 
                position: relative;
                background: white;
                overflow: hidden;
                border: 0.2mm solid #999; /* Visible border for cutting guide */
              }

              /* Crop Marks */
              .crop-mark {
                position: absolute;
                width: 8mm;
                height: 8mm;
                z-index: 999;
                pointer-events: none;
                border: 0.5mm solid #000;
              }
              .cm-tl { top: 0; left: 0; border-right: 0; border-bottom: 0; }
              .cm-tr { top: 0; right: 0; border-left: 0; border-bottom: 0; }
              .cm-bl { bottom: 0; left: 0; border-right: 0; border-top: 0; }
              .cm-br { bottom: 0; right: 0; border-left: 0; border-top: 0; }
              
              /* HIGH QUALITY PRINT SETTINGS */
              img {
                  image-rendering: -webkit-optimize-contrast;
                  image-rendering: high-quality;
                  -ms-interpolation-mode: bicubic;
              }

              .enhance-photo { filter: contrast(1.1) brightness(1.02); }
              .enhance-signature { filter: contrast(1.2) saturate(1.2); mix-blend-mode: multiply; }
              
              @media print {
                  body { background: none; }
                  * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                  .no-print { display: none !important; }
                  .card-face { border: 0.2mm solid #000 !important; overflow: visible !important; }
                  .crop-mark { border-color: #000 !important; border-width: 0.5mm !important; display: block !important; }
              }
          </style>
      </head>
      <body>
          ${showFront ? `
          <!-- Front Page -->
          <div class="print-page">
              <div class="grid-container">
                  <div class="card-face">${document.getElementById('card-front-content')?.innerHTML}</div>
              </div>
          </div>
          ` : ''}
          
          ${showBack ? `
          <!-- Back Page -->
          <div class="print-page">
              <div class="grid-container">
                  <div class="card-face">${document.getElementById('card-back-content')?.innerHTML}</div>
              </div>
          </div>
          ` : ''}

          <script>
              window.onload = function() {
                  setTimeout(function() {
                      window.print();
                      window.close();
                  }, 1000);
              };
          </script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  const handlePrintReportInternal = () => {
    if (onPrintReport) {
        onPrintReport(worker);
        return;
    }
    
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
        alert("Please allow popups to print (ກະລຸນາເປີດອະນຸຍາດ Popup)");
        return;
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="lo">
      <head>
          <meta charset="UTF-8">
          <title>Worker Report - ${worker.fullName}</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <link href="https://fonts.googleapis.com/css2?family=Noto+Serif+Lao:wght@100;200;300;400;500;600;700;800;900&display=swap" rel="stylesheet">
          <style>
              @page { size: A4; margin: 20mm; }
              body { 
                font-family: 'Phetsarath OT', 'Saysettha OT', 'Noto Serif Lao', serif; 
                line-height: 1.6;
                color: #333;
              }
              .report-header { text-align: center; margin-bottom: 30px; }
              .emblem { width: 80px; margin: 0 auto 10px; }
              .section-title { 
                font-size: 18px; 
                font-weight: bold; 
                border-bottom: 2px solid #333; 
                margin-top: 20px; 
                margin-bottom: 15px;
                padding-bottom: 5px;
              }
              .info-grid { display: grid; grid-template-columns: 150px 1fr; gap: 10px; margin-bottom: 10px; }
              .label { font-weight: bold; color: #555; }
              .photo-box { width: 120px; height: 150px; border: 1px solid #ccc; float: right; margin-left: 20px; }
              @media print {
                  .no-print { display: none; }
              }
          </style>
      </head>
      <body class="p-10">
          <div class="report-header">
              <img src="${systemSettings?.nationalEmblemUrl || 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/46/Emblem_of_Laos.svg/250px-Emblem_of_Laos.svg.png'}" class="emblem" />
              <h1 class="text-xl font-bold uppercase">${systemSettings?.cardHeaderTitle || 'ສາທາລະນະລັດ ປະຊາທິປະໄຕ ປະຊາຊົນລາວ'}</h1>
              <p class="text-sm">${systemSettings?.cardHeaderSubtitle || 'Peace Independence Democracy Unity Prosperity'}</p>
              <div class="mt-6">
                <h2 class="text-2xl font-bold">ບົດລາຍງານຂໍ້ມູນແຮງງານ (Worker Information Report)</h2>
                <p class="text-gray-600">ວັນທີພິມ: ${new Date().toLocaleString('lo-LA')}</p>
              </div>
          </div>

          <div class="photo-box">
              <img src="${worker.photoUrl}" class="w-full h-full object-cover" />
          </div>

          <div class="section-title">ຂໍ້ມູນສ່ວນຕົວ (Personal Information)</div>
          <div class="info-grid">
              <div class="label">ລະຫັດແຮງງານ:</div>
              <div>${worker.id}</div>
              <div class="label">ຊື່ ແລະ ນາມສະກຸນ:</div>
              <div class="font-bold uppercase">${worker.fullName}</div>
              <div class="label">ເພດ:</div>
              <div>${worker.gender === 'Male' ? 'ຊາຍ (Male)' : 'ຍິງ (Female)'}</div>
              <div class="label">ສັນຊາດ:</div>
              <div>${worker.nationality}</div>
              <div class="label">ເລກພາສປອດ:</div>
              <div>${worker.passportNumber}</div>
              <div class="label">ແຂວງເກີດ:</div>
              <div>${worker.birthProvince || '-'}</div>
          </div>

          <div class="section-title">ຂໍ້ມູນການເຮັດວຽກ (Employment Information)</div>
          <div class="info-grid">
              <div class="label">ນາຍຈ້າງ:</div>
              <div class="font-bold">${worker.employer}</div>
              <div class="label">ອາຊີບ:</div>
              <div>${worker.occupation || '-'}</div>
              <div class="label">ຕຳແໜ່ງ:</div>
              <div>${worker.position}</div>
              <div class="label">ສະຖານທີ່ເຮັດວຽກ:</div>
              <div>${worker.workPlace || '-'}, ${worker.district || '-'}</div>
          </div>

          <div class="section-title">ສະຖານະບັດ (Permit Status)</div>
          <div class="info-grid">
              <div class="label">ສະຖານະ:</div>
              <div class="font-bold ${worker.status === 'Active' ? 'text-green-600' : 'text-red-600'}">${worker.status}</div>
              <div class="label">ວັນອອກບັດ:</div>
              <div>${worker.issueDate}</div>
              <div class="label">ວັນໝົດອາຍຸ:</div>
              <div>${worker.expiryDate}</div>
              <div class="label">ການຊຳລະເງິນ:</div>
              <div>${worker.paymentStatus === 'Paid' ? 'ຊຳລະແລ້ວ (Paid)' : 'ຍັງບໍ່ຊຳລະ (Unpaid)'}</div>
          </div>

          <div class="mt-20 flex justify-between">
              <div class="text-center">
                  <p>ລາຍເຊັນແຮງງານ</p>
                  <div class="h-20"></div>
                  <p>(....................................)</p>
              </div>
              <div class="text-center">
                  <p>ລາຍເຊັນເຈົ້າໜ້າທີ່</p>
                  <div class="h-20"></div>
                  <p>(....................................)</p>
              </div>
          </div>

          <script>
              window.onload = function() {
                  setTimeout(function() {
                      window.print();
                      // window.close(); // Optional: keep open to see the report
                  }, 1000);
              };
          </script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  const handleSavePdf = () => {
    const element = document.getElementById('printable-area-wrapper');
    if (!element) return;
    
    // Clone the element to render it for PDF without affecting the UI
    const pdfElement = element.cloneNode(true) as HTMLElement;
    
    // Temporarily remove the expired overlay if it exists
    const overlay = pdfElement.querySelector('.bg-gray-900\\/50');
    if (overlay) {
      (overlay as HTMLElement).style.display = 'none';
    }

    const opt = {
      margin:       0,
      filename:     `WorkPermit_${worker.id}.pdf`,
      image:        { type: 'jpeg', quality: 1 },
      html2canvas:  { scale: 4, useCORS: true, logging: false },
      jsPDF:        { unit: 'mm', format: [100, 140], orientation: 'portrait' } // 100x70 per card, 2 cards = 100x140
    };

    html2pdf().set(opt as any).from(pdfElement).save().then(() => {
      if (onRecordPrint) {
        onRecordPrint(worker, CARD_LAYOUT.name, 'Print');
      }
    });
  };

  const handleRenewClick = () => {
    if (onRenew) {
        onRenew(worker);
    }
  };

  // Helper to calculate duration text
  const getDurationText = () => {
    if (!worker.issueDate || !worker.expiryDate) return "";
    
    const start = new Date(worker.issueDate);
    const end = new Date(worker.expiryDate);
    
    // Calculate difference in months roughly
    const diffMonths = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
    
    // Round to common permit durations
    if (diffMonths >= 11 && diffMonths <= 13) return "1 ປີ";
    if (diffMonths >= 5 && diffMonths <= 7) return "6 ເດືອນ";
    if (diffMonths >= 2 && diffMonths <= 4) return "3 ເດືອນ";
    
    return `${diffMonths} ເດືອນ`;
  };

  const getCardTheme = () => {
    return {
        bg: 'bg-[#004d40]', // Deep Teal / Official Government Green
        bgLight: 'bg-slate-50',
        border: 'border-slate-200',
        text: 'text-[#004d40]',
    };
  };

  const theme = getCardTheme();
  const emblemUrl = systemSettings?.nationalEmblemUrl || worker.nationalEmblemUrl;
  const watermarkUrl = systemSettings?.watermarkUrl || worker.watermarkUrl;
  const signatureUrl = systemSettings?.signatureUrl || worker.signatureUrl;

  // Helper to clean and format duty station
  const formatDutyStation = (village: string, district: string) => {
    // Remove common prefixes and trim
    const cleanVillage = village ? village.replace(/^(ບ້ານ|ບ\.|ບ)/, '').trim() : '';
    const cleanDistrict = district ? district.replace(/^(ເມືອງ|ມ\.|ມ)/, '').trim() : '';
    
    // Remove trailing dots or ellipsis
    const finalVillage = cleanVillage.replace(/\.*$/, '');
    const finalDistrict = cleanDistrict.replace(/\.*$/, '');
    
    let districtDisplay = finalDistrict || 'Unknown';
    // Shorten common long names if needed for space
    if (districtDisplay.includes('ສາລະວັນ')) districtDisplay = districtDisplay.replace('ສາລະວັນ', 'ສ/ວ');
    if (districtDisplay.includes('ວາປີ')) districtDisplay = districtDisplay.replace('ວາປີ', 'ວ/ປ');

    const villagePart = finalVillage ? `ບ. ${finalVillage}` : '';
    const districtPart = `ມ. ${districtDisplay}`;
    
    return `${villagePart}${villagePart ? ', ' : ''}${districtPart}`;
  };

  // Format Duty Station text
  const dutyStationText = formatDutyStation(worker.workPlace || '', worker.district || '');

  const DetailItem = ({ label, value, highlight = false, mono = false, badge = null }: { label: string, value?: string, highlight?: boolean, mono?: boolean, badge?: 'blue' | 'red' | 'green' | 'amber' | null }) => (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">{label}</span>
      {badge ? (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold w-fit
          ${badge === 'blue' ? 'bg-blue-100 text-blue-700' : 
            badge === 'red' ? 'bg-red-100 text-red-700' : 
            badge === 'green' ? 'bg-emerald-100 text-emerald-700' : 
            'bg-amber-100 text-amber-700'}`}>
          {value || '-'}
        </span>
      ) : (
        <span className={`${highlight ? 'text-sm font-bold text-slate-900' : 'text-sm text-slate-700'} ${mono ? 'font-mono' : ''}`}>
          {value || '-'}
        </span>
      )}
    </div>
  );

  return (
    <div className={`flex flex-col items-center justify-center ${printMode ? 'w-full h-full' : 'fixed inset-0 bg-black/80 z-50 p-4 overflow-y-auto backdrop-blur-sm'}`}>
      
      {!printMode && (
        <div className="absolute top-4 right-4 z-[100] flex gap-3 no-print items-center">
            
            {/* Warning if expired */}
            {isExpired && (
                 <div className="bg-red-600 text-white px-4 py-2 rounded-lg text-xs font-bold shadow-lg flex items-center gap-2 animate-pulse">
                    <AlertTriangle size={16} />
                    <span>ບັດໝົດອາຍຸ (EXPIRED)</span>
                </div>
            )}

            {!isExpired && printCount > 0 && (
                <div className="bg-yellow-500 text-white px-4 py-2 rounded-lg text-xs font-bold shadow-lg flex items-center gap-2">
                    <Printer size={16} />
                    <span>ພິມແລ້ວ {printCount} ຄັ້ງ</span>
                </div>
            )}

            <div className="bg-white/10 text-white px-4 py-2 rounded-lg text-xs font-medium backdrop-blur-md flex items-center gap-2 border border-white/20">
               <CreditCard size={16} />
               <span>{CARD_LAYOUT.name}</span>
            </div>

            <button 
                onClick={() => document.getElementById('worker-details-section')?.scrollIntoView({ behavior: 'smooth' })}
                className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 border border-white/20 no-print"
            >
                <FileText size={16} />
                <span>ເບິ່ງລາຍລະອຽດ</span>
            </button>

            {isExpired ? (
                <button 
                    onClick={handleRenewClick} 
                    className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2 rounded-lg font-bold shadow-lg shadow-emerald-900/50 transition flex items-center gap-2 cursor-pointer z-[101]"
                >
                    <RefreshCw size={20} />
                    <span>ຕໍ່ອາຍຸບັດ (Renew Card)</span>
                </button>
            ) : (
                <>
                    {/* Single Side Print Buttons Group */}
                    <div className="flex gap-1 bg-white/10 p-1 rounded-lg border border-white/20 backdrop-blur-md no-print">
                        <button 
                            onClick={() => executePrint('Print', 'front')} 
                            className="hover:bg-white/20 text-white px-3 py-1.5 rounded-md text-xs font-bold transition flex items-center gap-1.5"
                            title="ພິມສະເພາະດ້ານໜ້າ"
                        >
                            <Printer size={14} />
                            <span>ດ້ານໜ້າ (Front)</span>
                        </button>
                        <div className="w-px h-4 bg-white/20 self-center"></div>
                        <button 
                            onClick={() => executePrint('Print', 'back')} 
                            className="hover:bg-white/20 text-white px-3 py-1.5 rounded-md text-xs font-bold transition flex items-center gap-1.5"
                            title="ພິມສະເພາະດ້ານຫຼັງ"
                        >
                            <Printer size={14} />
                            <span>ດ້ານຫຼັງ (Back)</span>
                        </button>
                    </div>

                    {/* Normal Print Button */}
                    {printCount === 0 && (
                         <button 
                            onClick={initiatePrint} 
                            className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-lg font-bold shadow-lg shadow-blue-900/50 transition flex items-center gap-2"
                        >
                            <Printer size={20} />
                            <span>ສັ່ງພິມ (Print)</span>
                        </button>
                    )}

                    {/* Reprint Button (Show only if printed before) */}
                    {printCount > 0 && (
                         <button 
                            onClick={initiateReprint} 
                            className="bg-orange-600 hover:bg-orange-500 text-white px-6 py-2 rounded-lg font-bold shadow-lg shadow-orange-900/50 transition flex items-center gap-2"
                        >
                            <RefreshCcw size={20} />
                            <span>ພິມຄືນ (Reprint)</span>
                        </button>
                    )}

                    {/* Save as PDF Button */}
                    <button 
                        onClick={handleSavePdf} 
                        className="bg-green-600 hover:bg-green-500 text-white px-6 py-2 rounded-lg font-bold shadow-lg shadow-green-900/50 transition flex items-center gap-2"
                    >
                        <Download size={20} />
                        <span>ບັນທຶກເປັນ PDF</span>
                    </button>

                    {/* Print Report Button */}
                    <button 
                        onClick={handlePrintReportInternal} 
                        className="bg-slate-700 hover:bg-slate-600 text-white px-6 py-2 rounded-lg font-bold shadow-lg shadow-slate-900/50 transition flex items-center gap-2"
                    >
                        <FileText size={20} />
                        <span>ພິມລາຍງານ (Report)</span>
                    </button>
                </>
            )}

            <button onClick={onClose} className="bg-white/10 hover:bg-white/20 text-white p-2 rounded-full transition backdrop-blur-md">
                <X size={24} />
            </button>
        </div>
      )}

      {/* Confirmation Modal Overlay */}
      {confirmAction && (
        <div className="absolute inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center animate-fade-in border-4 border-white/20">
                 {confirmAction === 'reprint' ? (
                     <>
                        <div className="w-16 h-16 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-orange-50">
                            <RefreshCcw size={32} />
                        </div>
                        <h3 className="text-xl font-bold text-gray-800">ຢືນຢັນການພິມຄືນ?</h3>
                        <p className="text-sm text-gray-500 mb-6 mt-2">
                            ທ່ານຕ້ອງການພິມບັດນີ້ຄືນໃໝ່ (Reprint) ແມ່ນບໍ່? <br/>
                            <span className="text-xs text-orange-600 font-medium">ການພິມຄືນຈະຖືກບັນທຶກລົງໃນລະບົບກວດສອບ.</span>
                        </p>
                        <div className="flex gap-3">
                            <button 
                                onClick={() => setConfirmAction(null)}
                                className="flex-1 py-3 border border-gray-300 rounded-xl text-gray-700 font-bold hover:bg-gray-50 transition"
                            >
                                ຍົກເລີກ
                            </button>
                            <button 
                                onClick={() => executePrint('Reprint')}
                                className="flex-1 py-3 bg-orange-600 text-white rounded-xl font-bold hover:bg-orange-700 shadow-lg shadow-orange-200 transition"
                            >
                                ຢືນຢັນ (Confirm)
                            </button>
                        </div>
                     </>
                 ) : (
                     <>
                        <div className="w-16 h-16 bg-yellow-100 text-yellow-600 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-yellow-50">
                            <AlertTriangle size={32} />
                        </div>
                        <h3 className="text-xl font-bold text-gray-800">ແຈ້ງເຕືອນ: ພິມຊ້ຳ</h3>
                        <p className="text-sm text-gray-500 mb-6 mt-2">
                            ບັດນີ້ເຄີຍຖືກພິມອອກແລ້ວ <b>{printCount} ຄັ້ງ</b>.<br/>
                            ທ່ານຕ້ອງການພິມຊ້ຳ (Reprint) ແມ່ນບໍ່?
                        </p>
                        <div className="flex gap-3">
                            <button 
                                onClick={() => setConfirmAction(null)}
                                className="flex-1 py-3 border border-gray-300 rounded-xl text-gray-700 font-bold hover:bg-gray-50 transition"
                            >
                                ຍົກເລີກ
                            </button>
                            <button 
                                onClick={() => executePrint('Reprint')}
                                className="flex-1 py-3 bg-yellow-600 text-white rounded-xl font-bold hover:bg-yellow-700 shadow-lg shadow-yellow-200 transition"
                            >
                                ພິມຊ້ຳ (Continue)
                            </button>
                        </div>
                     </>
                 )}
            </div>
        </div>
      )}

      <div id="printable-area-wrapper" className="flex flex-col items-center gap-8 transition-all py-10 relative">
        
        {/* Expired Overlay for Preview */}
        {!printMode && isExpired && (
            <div className="absolute inset-0 z-20 bg-gray-900/50 backdrop-blur-[2px] flex flex-col items-center justify-center rounded-xl pointer-events-none">
                <div className="bg-white p-6 rounded-2xl shadow-2xl text-center transform scale-110">
                    <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                        <X size={32} />
                    </div>
                    <h3 className="text-xl font-bold text-gray-800 mb-2">ບັດນີ້ໝົດອາຍຸແລ້ວ</h3>
                    <p className="text-gray-500 text-sm">ກະລຸນາກົດປຸ່ມ <b>"ຕໍ່ອາຍຸບັດ"</b> ຢູ່ມຸມຂວາເທິງ<br/>ເພື່ອທຳການອອກບັດໃໝ່.</p>
                </div>
            </div>
        )}

        {/* FRONT SIDE */}
        <div 
            className="bg-white shadow-2xl rounded-lg overflow-hidden relative group"
            style={{ width: CARD_LAYOUT.width, height: CARD_LAYOUT.height }}
        >
            <div 
                id="card-front-content"
                className={`card-face relative flex flex-col ${theme.bgLight}`}
                style={{ width: CARD_LAYOUT.width, height: CARD_LAYOUT.height }}
            >
                {/* Crop Marks */}
                <div className="crop-mark cm-tl"></div>
                <div className="crop-mark cm-tr"></div>
                <div className="crop-mark cm-bl"></div>
                <div className="crop-mark cm-br"></div>

                {/* Header */}
                <div className={`h-[24%] ${theme.bg} w-full flex items-center justify-between px-4 pt-1 relative overflow-hidden shrink-0`}>
                    <div className="absolute inset-0 opacity-30 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] mix-blend-overlay"></div>
                    <div className="flex items-center gap-4 z-10 w-full">
                        {emblemUrl ? (
                            <div className="w-[12mm] h-[12mm] flex items-center justify-center shrink-0 bg-white/10 rounded-full p-0.5">
                                <img src={emblemUrl} alt="Emblem" className="w-full h-full object-contain drop-shadow-md enhance-emblem" />
                            </div>
                        ) : (
                            <div className="w-[12mm] h-[12mm] bg-white rounded-full flex items-center justify-center text-[8px] font-bold text-slate-800 border-2 border-yellow-400 shrink-0">
                                LAO
                            </div>
                        )}
                        <div className="text-white flex-1 text-center pr-8 flex flex-col justify-center">
                            <h1 className="text-[12px] leading-tight font-bold tracking-wide">{systemSettings?.cardHeaderTitle || 'ສາທາລະນະລັດ ປະຊາທິປະໄຕ ປະຊາຊົນລາວ'}</h1>
                            <p className="text-[7px] font-light tracking-wide my-[1px] opacity-90">{systemSettings?.cardHeaderSubtitle || 'Peace Independence Democracy Unity Prosperity'}</p>
                        </div>
                    </div>
                </div>

                {/* Sub-Header: Authority */}
                <div className="w-full text-center py-1 border-b border-gray-200 bg-white">
                     <p className="text-[10px] font-bold text-gray-700 leading-none">ພະແນກ ຮສສ ແຂວງສາລະວັນ</p>
                     <p className="text-[6px] text-black uppercase tracking-wider leading-none mt-[1px]">Dept. of Labour and Social Welfare, Saravan</p>
                </div>

                {/* Body */}
                <div className="flex-1 px-4 py-1.5 flex gap-4 relative min-h-0 h-[42mm]">
                    {/* Watermark Background */}
                    {watermarkUrl && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.08] z-0">
                            <img src={watermarkUrl} className="w-[80%] h-[80%] object-contain grayscale" alt="Watermark" />
                        </div>
                    )}

                    {/* Left: Photo */}
                    <div className="w-[24mm] flex flex-col gap-1.5 z-10 pt-1">
                        <div className="w-full h-[30mm] bg-gray-100 rounded-sm overflow-hidden shadow-sm border border-gray-300 relative">
                            <img 
                                src={worker.photoUrl || "https://picsum.photos/100/130"} 
                                alt="Worker" 
                                className="w-full h-full object-cover object-top enhance-photo" 
                            />
                        </div>
                        <div className="text-center">
                            <span className={`block text-[7px] font-bold ${worker.status === 'Active' ? 'text-white bg-green-600' : 'text-white bg-red-600'} rounded-sm py-0.5 shadow-sm uppercase tracking-wider`}>
                                {worker.status === 'Active' ? 'ACTIVE' : 'EXPIRED'}
                            </span>
                        </div>
                        <div className="mt-1 text-center bg-gray-100/80 rounded py-1 border border-gray-200">
                            <p className="text-[6px] text-gray-500 font-bold uppercase leading-none mb-0.5">ID / Passport</p>
                            <p className="text-[8px] font-black text-gray-900 leading-none">{worker.id}</p>
                            <p className="text-[8px] font-black text-gray-900 leading-none mt-0.5">{worker.passportNumber}</p>
                        </div>
                    </div>

                    {/* Right: Info */}
                    <div className="flex-1 flex flex-col z-10 min-w-0 relative">
                        {/* Signature & Stamp - Moved to background of this column */}
                        {signatureUrl && (
                            <div className="absolute -right-8 bottom-4 w-[40mm] h-[24mm] z-20 pointer-events-none">
                                <img 
                                    src={signatureUrl} 
                                    className="w-full h-full object-contain enhance-signature opacity-90 mix-blend-multiply" 
                                    alt="Signature & Stamp" 
                                />
                            </div>
                        )}

                        <div className="relative z-10 text-center border-b border-gray-200 pb-1 mb-1.5">
                             <h2 className={`${theme.text} font-black text-[11px] uppercase leading-none tracking-tight`}>
                                ບັດອະນຸຍາດເຮັດວຽກຊົ່ວຄາວ
                             </h2>
                             <h3 className="text-[7px] font-bold text-gray-500 uppercase leading-none mt-[1px] tracking-wide">
                                Temporary Work Permit
                             </h3>
                        </div>

                        {/* Bilingual Field Grid */}
                        <div className="relative z-10 grid grid-cols-[auto,1fr] gap-x-2 gap-y-[1px] text-[8px] leading-tight mt-0.5">
                            
                            {/* Name */}
                            <span className="text-gray-500 font-bold uppercase text-[6.5px]">Name (ຊື່):</span>
                            <span className="font-bold text-gray-900 uppercase truncate tracking-tight text-[8px]">{worker.fullName}</span>
                            
                            {/* Nationality */}
                            <span className="text-gray-500 font-bold uppercase text-[6.5px]">Nationality (ສັນຊາດ):</span>
                            <span className="font-bold text-gray-900 uppercase text-[8px]">{worker.nationality}</span>

                            {/* Birth Place */}
                            <span className="text-gray-500 font-bold uppercase text-[6.5px]">Birth Place (ແຂວງເກີດ):</span>
                            <span className="font-bold text-gray-900 uppercase truncate text-[8px]">{worker.birthProvince || 'N/A'}</span>

                            {/* Occupation */}
                            <span className="text-gray-500 font-bold uppercase text-[6.5px]">Occupation (ອາຊີບ):</span>
                            <span className="font-bold text-gray-900 uppercase truncate text-[8px]">{worker.occupation || 'N/A'}</span>

                            {/* Position */}
                            <span className="text-gray-500 font-bold uppercase text-[6.5px]">Position (ຕຳແໜ່ງ):</span>
                            <span className="font-bold text-gray-900 uppercase truncate text-[8px]">{worker.position}</span>
                            
                            {/* Employer */}
                            <span className="text-gray-500 font-bold uppercase text-[6.5px]">Employer (ນາຍຈ້າງ):</span>
                            <span className="font-bold text-gray-900 truncate text-[8px]">{worker.employer}</span>

                            {/* Duty Station */}
                            <span className="text-gray-500 font-bold uppercase text-[6.5px]">Duty Station (ປະຈຳຢູ່):</span>
                            <span className="font-bold text-[#004d40] uppercase text-[8px]">{dutyStationText}</span>
                        </div>

                        {/* Dates Footer */}
                        <div className="relative z-10 mt-auto pt-1 flex justify-between items-end border-t border-dashed border-gray-300 relative">
                             <div className="flex flex-col leading-none">
                                <span className="text-[6px] text-green-600 uppercase">Issue Date (ວັນອອກບັດ)</span>
                                <span className="text-[9px] font-bold text-green-600">{worker.issueDate}</span>
                             </div>
                             
                             {/* Duration Badge */}
                             <div className="absolute left-1/2 -translate-x-1/2 bottom-1 flex flex-col items-center">
                                 <span className="text-[6px] text-blue-600 uppercase tracking-wide">Validity (ອາຍຸບັດ)</span>
                                 <span className="text-[8px] font-black text-blue-600 bg-blue-50 px-1.5 rounded">{getDurationText()}</span>
                             </div>

                             <div className="flex flex-col leading-none text-right">
                                <span className="text-[6px] text-red-600 uppercase">Expiry Date (ວັນໝົດອາຍຸ)</span>
                                <span className={`text-[11px] font-bold text-red-600`}>{worker.expiryDate}</span>
                             </div>
                        </div>
                    </div>
                </div>
                
                {/* Holographic Strip Simulation */}
                <div className="absolute top-[35%] right-0 w-[5mm] h-[60%] bg-gradient-to-b from-transparent via-yellow-200/30 to-transparent mix-blend-color-dodge opacity-50 pointer-events-none"></div>
            </div>
             {!printMode && <div className="absolute -bottom-6 left-0 right-0 text-center text-white/50 text-xs">ດ້ານໜ້າ (Front)</div>}
        </div>

        {/* BACK SIDE */}
        <div 
            className="bg-white shadow-2xl rounded-lg overflow-hidden relative group"
            style={{ width: CARD_LAYOUT.width, height: CARD_LAYOUT.height }}
        >
            <div 
                id="card-back-content"
                className={`card-face bg-white relative flex flex-col`} 
                style={{ width: CARD_LAYOUT.width, height: CARD_LAYOUT.height }}
            >
                {/* Crop Marks */}
                <div className="crop-mark cm-tl"></div>
                <div className="crop-mark cm-tr"></div>
                <div className="crop-mark cm-bl"></div>
                <div className="crop-mark cm-br"></div>

                {/* Magnetic Stripe Simulation */}
                <div className="h-[12mm] bg-[#1a1a1a] w-full mt-[5mm] shrink-0"></div>

                <div className="flex-1 px-4 py-2 relative z-10 flex gap-3">
                     {/* LEFT COLUMN: NOTICE LIST */}
                     <div className="flex-1">
                        <h3 className={`text-[11px] font-bold ${theme.text} uppercase mb-1`}>ຄຳແນະນຳ (Notice)</h3>
                        <ol className="list-decimal pl-4 text-[8px] text-gray-900 space-y-0.5 leading-[1.1] font-bold text-justify">
                            <li>
                                ບັດອະນຸຍາດນີ້ ເປັນເອກະສານຢັ້ງຢືນການອະນຸຍາດໃຫ້ເຮັດວຽກ ຢູ່ ໃນສະຖານທີ່ເຮັດວຽກທີ່ໄດ້ກຳນົດໄວ້ໃນບັດນີ້.
                                <br/><span className="text-gray-500 text-[6px] italic font-medium">This card authorizes work only at the specified location.</span>
                            </li>
                            <li>
                                ຫ້າມ ດັດແປງເນື້ອໃນຂອງບັດ ແລະ ນຳໃຊ້ບັດນີ້ເຄື່ອນໄຫວເຮັດວຽກ ຈຸດປະສົງອື່ນທີ່ຂັດກັບລະບຽບກົດໝາຍ.
                                <br/><span className="text-gray-500 text-[6px] italic font-medium">Do not modify or use for unauthorized purposes.</span>
                            </li>
                            <li>
                                ຜູ້ຖືບັດ ຕ້ອງປະຕິບັດຕາມ ລະບຽບກົດໝາຍແຮງງານ ຂອງ ສປປ ລາວ ຢ່າງເຂັ້ມງວດ ແລະ ພົກພາບັດຕິດໂຕ ເພື່ອສະແດງຕໍ່ເຈົ້າໜ້າທີ່.
                                <br/><span className="text-gray-500 text-[6px] italic font-medium">Must strictly follow labor laws and carry this card at all times.</span>
                            </li>
                            <li>
                                ບັດນີ້ໃຊ້ໄດ້ສະເພາະພາຍໃນ <b>ແຂວງສາລະວັນ</b> ເທົ່ານັ້ນ.
                                <br/><span className="text-gray-500 text-[6px] italic font-medium">Valid for use within Saravan Province only.</span>
                            </li>
                            <li>
                                ເມື່ອບັດໝົດອາຍຸ ຫຼື ຍ້າຍບ່ອນເຮັດວຽກ ຕ້ອງແຈ້ງ ແລະ ສົ່ງບັດຄືນໃຫ້ ພະແນກ ຮສສ ແຂວງ.
                                <br/><span className="text-gray-500 text-[6px] italic font-medium">Return card upon expiry or change of workplace.</span>
                            </li>
                        </ol>
                     </div>

                     {/* RIGHT COLUMN: QR CODE */}
                     <div className="w-[32mm] flex flex-col items-center justify-center pt-1 relative">
                        {/* QR Code */}
                        <div className="flex flex-col items-center">
                            <div className="w-16 h-16 bg-white border border-gray-200 p-1 mb-1.5">
                                <img src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${worker.id}|${worker.passportNumber}`} alt="QR" className="w-full h-full" />
                            </div>
                            <span className="text-[5px] text-gray-400 uppercase">Scan to Verify</span>
                            <span className="text-[8px] font-mono text-gray-800 font-bold">{worker.id}</span>
                        </div>
                     </div>
                </div>

                <div className={`h-[6mm] ${theme.bg} w-full mt-auto flex items-center justify-center`}>
                    <span className="text-[6px] text-white/80 tracking-widest uppercase font-bold">Official Document • Do not copy</span>
                </div>
            </div>
            {!printMode && <div className="absolute -bottom-6 left-0 right-0 text-center text-white/50 text-xs">ດ້ານຫຼັງ (Back)</div>}
        </div>

        {/* Worker Details Section */}
        {!printMode && (
          <div id="worker-details-section" className="mt-8 mb-12 w-full max-w-4xl bg-white rounded-2xl shadow-xl overflow-hidden no-print animate-slide-up">
            <div className="bg-slate-800 px-6 py-4 flex justify-between items-center">
              <h2 className="text-white font-bold flex items-center gap-2">
                <FileText size={20} />
                ລາຍລະອຽດຂໍ້ມູນແຮງງານ (Worker Details)
              </h2>
              <div className="flex gap-2">
                 <button 
                   onClick={initiatePrint}
                   className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg text-sm font-bold transition flex items-center gap-2 shadow-lg shadow-emerald-900/20"
                 >
                   <Printer size={16} />
                   ພິມບັດ (Print Card)
                 </button>
                 <button 
                   onClick={handlePrintReportInternal}
                   className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-bold transition flex items-center gap-2 shadow-lg shadow-blue-900/20"
                 >
                   <Printer size={16} />
                   ພິມລາຍງານ (Print Report)
                 </button>
              </div>
            </div>
            
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {/* Personal Info */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-blue-600 border-b border-blue-50 pb-2 mb-4">
                   <Check size={16} />
                   <h3 className="text-xs font-bold uppercase tracking-wider">ຂໍ້ມູນສ່ວນຕົວ</h3>
                </div>
                <DetailItem label="ຊື່ ແລະ ນາມສະກຸນ" value={worker.fullName} highlight />
                <DetailItem label="ເພດ" value={worker.gender === 'Male' ? 'ຊາຍ (Male)' : 'ຍິງ (Female)'} />
                <DetailItem label="ສັນຊາດ" value={worker.nationality} />
                <DetailItem label="ວັນເດືອນປີເກີດ" value={worker.dateOfBirth} />
                <DetailItem label="ແຂວງເກີດ" value={worker.birthProvince} />
                <DetailItem label="ເລກພາສປອດ" value={worker.passportNumber} mono />
              </div>
              
              {/* Employment Info */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-blue-600 border-b border-blue-50 pb-2 mb-4">
                   <Check size={16} />
                   <h3 className="text-xs font-bold uppercase tracking-wider">ຂໍ້ມູນການເຮັດວຽກ</h3>
                </div>
                <DetailItem label="ນາຍຈ້າງ / ບໍລິສັດ" value={worker.employer} highlight />
                <DetailItem label="ອາຊີບ" value={worker.occupation} />
                <DetailItem label="ຕຳແໜ່ງ" value={worker.position} />
                <DetailItem label="ສະຖານທີ່ເຮັດວຽກ" value={worker.workPlace} />
                <DetailItem label="ເມືອງ" value={worker.district} />
              </div>
              
              {/* Permit & System Info */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-blue-600 border-b border-blue-50 pb-2 mb-4">
                   <Check size={16} />
                   <h3 className="text-xs font-bold uppercase tracking-wider">ຂໍ້ມູນບັດ ແລະ ລະບົບ</h3>
                </div>
                <DetailItem label="ລະຫັດແຮງງານ" value={worker.id} mono />
                <DetailItem label="ວັນອອກບັດ" value={worker.issueDate} />
                <DetailItem label="ວັນໝົດອາຍຸ" value={worker.expiryDate} />
                <DetailItem 
                  label="ສະຖານະບັດ" 
                  value={worker.status === 'Active' ? 'ປົກກະຕິ (Active)' : 'ໝົດອາຍຸ (Expired)'} 
                  badge={worker.status === 'Active' ? 'blue' : 'red'} 
                />
                <DetailItem 
                  label="ການຊຳລະເງິນ" 
                  value={worker.paymentStatus === 'Paid' ? 'ຊຳລະແລ້ວ (Paid)' : 'ລໍຖ້າຊຳລະ (Unpaid)'} 
                  badge={worker.paymentStatus === 'Paid' ? 'green' : 'amber'} 
                />
                <DetailItem label="ລົງທະບຽນໂດຍ" value={worker.registeredBy} />
              </div>
            </div>

            {/* Print Logs Section */}
            {printLogs.filter(l => l.workerId === worker.id).length > 0 && (
              <div className="bg-slate-50 border-t border-slate-100 p-6">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Printer size={14} />
                  ປະຫວັດການພິມບັດ (Print History)
                </h3>
                <div className="space-y-2">
                  {printLogs.filter(l => l.workerId === worker.id).sort((a, b) => b.createdAt - a.createdAt).map(log => (
                    <div key={log.id} className="bg-white p-3 rounded-lg border border-slate-200 flex justify-between items-center text-xs">
                      <div>
                        <span className="font-bold text-slate-700">{log.action}</span>
                        <span className="text-slate-400 mx-2">•</span>
                        <span className="text-slate-500">{log.printDate}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-500">ໂດຍ: <span className="font-medium">{log.technicianName}</span></span>
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                          log.auditStatus === 'Passed' ? 'bg-green-100 text-green-700' : 
                          log.auditStatus === 'Rejected' ? 'bg-red-100 text-red-700' : 
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {log.auditStatus}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};