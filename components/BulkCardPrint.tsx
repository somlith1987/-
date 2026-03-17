import React from 'react';
import { Worker, SystemSettings, User } from '../types';
import { X, Printer, AlertCircle } from 'lucide-react';

interface BulkCardPrintProps {
  workers: Worker[];
  settings: SystemSettings;
  currentUser: User | null;
  onClose: () => void;
  onPrintSuccess: (workerIds: string[]) => void;
}

const CARD_LAYOUT = {
  width: '100mm',
  height: '70mm',
  pageWidth: '210mm',
  pageHeight: '297mm',
  name: 'A4 - 8 Cards per Page (Multiple Workers)'
};

export const BulkCardPrint: React.FC<BulkCardPrintProps> = ({ 
  workers, 
  settings, 
  currentUser, 
  onClose, 
  onPrintSuccess 
}) => {
  const getDurationText = (worker: Worker) => {
    if (!worker.issueDate || !worker.expiryDate) return "";
    const start = new Date(worker.issueDate);
    const end = new Date(worker.expiryDate);
    const diffMonths = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
    if (diffMonths >= 11 && diffMonths <= 13) return "1 ປີ";
    if (diffMonths >= 5 && diffMonths <= 7) return "6 ເດືອນ";
    if (diffMonths >= 2 && diffMonths <= 4) return "3 ເດືອນ";
    return `${diffMonths} ເດືອນ`;
  };

  const executePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    // Group workers into pages of 8
    const pages: Worker[][] = [];
    for (let i = 0; i < workers.length; i += 8) {
      pages.push(workers.slice(i, i + 8));
    }

    let pagesHtml = '';

    pages.forEach((pageWorkers, pageIdx) => {
      // Front Page for this group of 8
      pagesHtml += `
        <div class="print-page">
          <div class="grid-container">
            ${pageWorkers.map(worker => `
              <div class="card-face">
                ${document.getElementById(`bulk-front-${worker.id}`)?.innerHTML || ''}
                <div class="crop-mark cm-tl"></div>
                <div class="crop-mark cm-tr"></div>
                <div class="crop-mark cm-bl"></div>
                <div class="crop-mark cm-br"></div>
              </div>
            `).join('')}
            ${Array(8 - pageWorkers.length).fill(0).map(() => `<div class="card-face empty"></div>`).join('')}
          </div>
        </div>
      `;

      // Back Page for this group of 8 (Mirrored for duplex)
      // For manual duplex, if we flip the paper horizontally:
      // Front: [1, 2]  Back: [2, 1]
      //        [3, 4]        [4, 3]
      //        [5, 6]        [6, 5]
      //        [7, 8]        [8, 7]
      
      const mirroredWorkers = [...pageWorkers];
      // Mirror each row
      for (let r = 0; r < 4; r++) {
        const idx1 = r * 2;
        const idx2 = r * 2 + 1;
        if (idx2 < mirroredWorkers.length) {
          [mirroredWorkers[idx1], mirroredWorkers[idx2]] = [mirroredWorkers[idx2], mirroredWorkers[idx1]];
        }
      }

      pagesHtml += `
        <div class="print-page">
          <div class="grid-container">
            ${mirroredWorkers.map(worker => `
              <div class="card-face">
                ${document.getElementById(`bulk-back-${worker.id}`)?.innerHTML || ''}
                <div class="crop-mark cm-tl"></div>
                <div class="crop-mark cm-tr"></div>
                <div class="crop-mark cm-bl"></div>
                <div class="crop-mark cm-br"></div>
              </div>
            `).join('')}
            ${Array(8 - mirroredWorkers.length).fill(0).map(() => `<div class="card-face empty"></div>`).join('')}
          </div>
        </div>
      `;
    });

    printWindow.document.write(`
      <html>
        <head>
          <title>Bulk Print Cards - ${workers.length} Workers</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <link href="https://fonts.googleapis.com/css2?family=Noto+Serif+Lao:wght@100;200;300;400;500;600;700;800;900&display=swap" rel="stylesheet">
          <style>
            @page {
              size: A4;
              margin: 0;
            }
            html, body {
              width: 210mm;
              height: 297mm;
              margin: 0;
              padding: 0;
              background: white;
              font-family: 'Phetsarath OT', 'Saysettha OT', 'Noto Serif Lao', serif;
            }
            .print-page {
              width: 210mm;
              height: 297mm;
              page-break-after: always;
              display: flex;
              align-items: center;
              justify-content: center;
              position: relative;
              overflow: hidden;
            }
            .grid-container {
              display: grid;
              grid-template-columns: repeat(2, 100mm);
              grid-template-rows: repeat(4, 70mm);
              gap: 0;
              border: 0.2mm solid #999;
            }
            .card-face {
              width: 100mm;
              height: 70mm;
              position: relative;
              overflow: hidden;
              box-sizing: border-box;
              border: 0.2mm solid #999; /* Visible border for cutting guide */
            }
            .card-face.empty {
              border: none;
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

            @media print {
              body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
              .grid-container { border: 0.3mm solid #000; }
              .card-face { border: 0.2mm solid #000 !important; overflow: visible !important; }
              .crop-mark { border-color: #000 !important; border-width: 0.5mm !important; display: block !important; }
            }
            /* Quality enhancements */
            img { image-rendering: -webkit-optimize-contrast; }
            .enhance-photo { filter: contrast(1.1) brightness(1.02); }
            .enhance-signature { filter: contrast(1.2) saturate(1.2); mix-blend-mode: multiply; }
          </style>
        </head>
        <body>
          ${pagesHtml}
          <script>
            window.onload = () => {
              setTimeout(() => {
                window.print();
                // window.close(); // Optional: close after print
              }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
    onPrintSuccess(workers.map(w => w.id));
  };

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

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4 overflow-y-auto animate-fade-in">
      <div className="bg-white rounded-t-2xl md:rounded-2xl shadow-2xl w-full max-w-5xl max-h-[95vh] flex flex-col animate-slide-up">
        {/* Mobile Drag Handle */}
        <div className="md:hidden w-full pt-3 pb-1">
          <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto"></div>
        </div>

        <div className="flex items-center justify-between p-4 md:p-6 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <Printer size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-800">ພິມບັດຫຼາຍລາຍການ (Bulk Print)</h2>
              <p className="text-[10px] text-gray-500 uppercase font-medium">ເລືອກແລ້ວ {workers.length} ລາຍການ • {CARD_LAYOUT.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition">
            <X size={20} className="text-gray-400" />
          </button>
        </div>

        <div className="p-4 md:p-6 bg-gray-50 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8 justify-items-center">
            {workers.map(worker => (
              <div key={worker.id} className="space-y-3 p-3 bg-white rounded-xl shadow-sm border border-gray-200 w-full max-w-[130mm]">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-gray-400">ID: {worker.id}</span>
                  <span className="text-[10px] font-bold text-blue-600 uppercase">{worker.fullName}</span>
                </div>
                
                {/* Hidden containers for print content generation */}
                <div className="hidden">
                  <div id={`bulk-front-${worker.id}`}>
                    <div className="w-[100mm] h-[70mm] bg-slate-50 relative overflow-hidden border border-gray-100">
                      {/* Header */}
                      <div className="h-[24%] bg-[#004d40] w-full flex items-center justify-between px-4 pt-1 relative overflow-hidden shrink-0">
                        <div className="absolute inset-0 opacity-30 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] mix-blend-overlay"></div>
                        <div className="flex items-center gap-4 z-10 w-full">
                          <div className="w-[12mm] h-[12mm] flex items-center justify-center shrink-0 bg-white/10 rounded-full p-0.5">
                            <img src={settings.nationalEmblemUrl} alt="Emblem" className="w-full h-full object-contain drop-shadow-md enhance-emblem" />
                          </div>
                          <div className="text-white flex-1 text-center pr-8 flex flex-col justify-center">
                            <h1 className="text-[12px] leading-tight font-bold tracking-wide">{settings.cardHeaderTitle}</h1>
                            <p className="text-[7px] font-light tracking-wide my-[1px] opacity-90">{settings.cardHeaderSubtitle}</p>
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
                        {settings.watermarkUrl && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.08] z-0">
                            <img src={settings.watermarkUrl} className="w-[80%] h-[80%] object-contain grayscale" alt="Watermark" />
                          </div>
                        )}

                        {/* Left: Photo */}
                        <div className="w-[24mm] flex flex-col gap-1.5 z-10 pt-1">
                          <div className="w-full h-[30mm] bg-gray-100 rounded-sm overflow-hidden shadow-sm border border-gray-300 relative">
                            <img src={worker.photoUrl} alt="Worker" className="w-full h-full object-cover object-top enhance-photo" />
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
                          {/* Signature & Stamp - Moved to background */}
                          {settings.signatureUrl && (
                            <div className="absolute -right-8 bottom-4 w-[40mm] h-[24mm] z-20 pointer-events-none">
                              <img src={settings.signatureUrl} className="w-full h-full object-contain enhance-signature opacity-90 mix-blend-multiply" alt="Signature" />
                            </div>
                          )}

                          <div className="relative z-10 text-center border-b border-gray-200 pb-1 mb-1.5">
                            <h2 className="text-[#004d40] font-black text-[11px] uppercase leading-none tracking-tight">ບັດອະນຸຍາດເຮັດວຽກຊົ່ວຄາວ</h2>
                            <h3 className="text-[7px] font-bold text-gray-500 uppercase leading-none mt-[1px] tracking-wide">Temporary Work Permit</h3>
                          </div>

                          <div className="relative z-10 grid grid-cols-[auto,1fr] gap-x-2 gap-y-[1px] text-[8px] leading-tight mt-0.5">
                            <span className="text-gray-500 font-bold uppercase text-[6.5px]">Name (ຊື່):</span>
                            <span className="font-bold text-gray-900 uppercase truncate tracking-tight text-[8px]">{worker.fullName}</span>
                            <span className="text-gray-500 font-bold uppercase text-[6.5px]">Nationality (ສັນຊາດ):</span>
                            <span className="font-bold text-gray-900 uppercase text-[8px]">{worker.nationality}</span>
                            <span className="text-gray-500 font-bold uppercase text-[6.5px]">Birth Place (ແຂວງເກີດ):</span>
                            <span className="font-bold text-gray-900 uppercase truncate text-[8px]">{worker.birthProvince || 'N/A'}</span>
                            <span className="text-gray-500 font-bold uppercase text-[6.5px]">Occupation (ອາຊີບ):</span>
                            <span className="font-bold text-gray-900 uppercase truncate text-[8px]">{worker.occupation || 'N/A'}</span>
                            <span className="text-gray-500 font-bold uppercase text-[6.5px]">Position (ຕຳແໜ່ງ):</span>
                            <span className="font-bold text-gray-900 uppercase truncate text-[8px]">{worker.position}</span>
                            <span className="text-gray-500 font-bold uppercase text-[6.5px]">Employer (ນາຍຈ້າງ):</span>
                            <span className="font-bold text-gray-900 truncate text-[8px]">{worker.employer}</span>
                            <span className="text-gray-500 font-bold uppercase text-[6.5px]">Duty Station (ປະຈຳຢູ່):</span>
                            <span className="font-bold text-[#004d40] uppercase text-[8px]">{formatDutyStation(worker.workPlace || '', worker.district || '')}</span>
                          </div>

                          {/* Dates Footer */}
                          <div className="relative z-10 mt-auto pt-1 flex justify-between items-end border-t border-dashed border-gray-300 relative">
                            <div className="flex flex-col leading-none">
                              <span className="text-[6px] text-green-600 uppercase">Issue Date (ວັນອອກບັດ)</span>
                              <span className="text-[9px] font-bold text-green-600">{worker.issueDate}</span>
                            </div>
                            <div className="absolute left-1/2 -translate-x-1/2 bottom-1 flex flex-col items-center">
                              <span className="text-[6px] text-blue-600 uppercase tracking-wide">Validity (ອາຍຸບັດ)</span>
                              <span className="text-[8px] font-black text-blue-600 bg-blue-50 px-1.5 rounded">{getDurationText(worker)}</span>
                            </div>
                            <div className="flex flex-col leading-none text-right">
                              <span className="text-[6px] text-red-600 uppercase">Expiry Date (ວັນໝົດອາຍຸ)</span>
                              <span className={`text-[11px] font-bold text-red-600`}>{worker.expiryDate}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div id={`bulk-back-${worker.id}`}>
                    <div className="w-[100mm] h-[70mm] bg-white relative overflow-hidden border border-gray-100">
                      {/* Magnetic Stripe Simulation */}
                      <div className="h-[12mm] bg-[#1a1a1a] w-full mt-[5mm] shrink-0"></div>

                      <div className="flex-1 px-4 py-2 relative z-10 flex flex-col h-[45mm]">
                        <div className="flex gap-3 flex-1">
                          {/* LEFT COLUMN: NOTICE LIST */}
                          <div className="flex-1">
                            <h3 className="text-[11px] font-bold text-[#004d40] uppercase mb-1">ຄຳແນະນຳ (Notice)</h3>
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
                            <div className="flex flex-col items-center">
                              <div className="w-16 h-16 bg-white border border-gray-200 p-1 mb-1.5">
                                <img src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${worker.id}|${worker.passportNumber}`} alt="QR" className="w-full h-full" />
                              </div>
                              <span className="text-[5px] text-gray-400 uppercase">Scan to Verify</span>
                              <span className="text-[8px] font-mono text-gray-800 font-bold">{worker.id}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="h-[6mm] bg-[#004d40] w-full mt-auto flex items-center justify-center">
                        <span className="text-[6px] text-white/80 tracking-widest uppercase font-bold">Official Document • Do not copy</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Visual Preview in Modal */}
                <div className="flex gap-4 scale-[0.6] origin-top-left h-[50mm] w-[130mm]">
                  <div className="w-[100mm] h-[70mm] border border-gray-200 rounded shadow-sm overflow-hidden flex-shrink-0">
                    <div dangerouslySetInnerHTML={{ __html: document.getElementById(`bulk-front-${worker.id}`)?.innerHTML || '' }} />
                  </div>
                  <div className="w-[100mm] h-[70mm] border border-gray-200 rounded shadow-sm overflow-hidden flex-shrink-0">
                    <div dangerouslySetInnerHTML={{ __html: document.getElementById(`bulk-back-${worker.id}`)?.innerHTML || '' }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 md:p-6 border-t border-gray-100 flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-100">
            <AlertCircle size={16} />
            <p className="text-[10px] md:text-xs font-medium">
              ກະລຸນາກວດສອບຂໍ້ມູນໃຫ້ຖືກຕ້ອງກ່ອນສັ່ງພິມ. ລະບົບຈະຈັດວາງ 8 ບັດຕໍ່ໜ້າ A4.
            </p>
          </div>
          <div className="flex gap-2 w-full md:w-auto">
            <button
              onClick={onClose}
              className="flex-1 md:flex-none px-4 py-1.5 border border-gray-300 rounded-xl text-xs text-gray-700 font-bold hover:bg-gray-50 transition"
            >
              ຍົກເລີກ
            </button>
            <button
              onClick={executePrint}
              className="flex-1 md:flex-none px-6 py-1.5 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition shadow-lg shadow-blue-900/20 flex items-center justify-center gap-2"
            >
              <Printer size={16} />
              ຢືນຢັນການພິມ ({workers.length} ບັດ)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
