import React, { useState, useRef, useEffect } from 'react';
import { Worker, User } from '../types';
import { X, CreditCard, ShieldCheck, QrCode, Loader2, Upload, Receipt, CheckCircle2, Printer, AlertTriangle, ScanEye } from 'lucide-react';
import { verifyPaymentSlip } from '../services/geminiService';
import { compressImage } from '../utils/imageUtils';

// Default values to initialize inputs (can be changed by user)
const DEFAULT_OFFICIAL_FEE = 100000;
const DEFAULT_SERVICE_FEE = 50000;

interface PaymentModalProps {
  worker: Worker;
  currentUser: User | null;
  onClose: () => void;
  onConfirm: (proofUrl?: string, officialFee?: number, serviceFee?: number) => void;
  onPrintCard?: (worker: Worker) => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({ worker, currentUser, onClose, onConfirm, onPrintCard }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [proofImage, setProofImage] = useState<string | null>(null);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  
  // State for editable fees - initialized from worker data if available
  const [officialFee, setOfficialFee] = useState<number>(worker.paidOfficialFee || DEFAULT_OFFICIAL_FEE);
  const [serviceFee, setServiceFee] = useState<number>(worker.paidServiceFee || DEFAULT_SERVICE_FEE);

  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const totalAmount = Number(officialFee) + Number(serviceFee);
  const receiptNo = `RCP-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
  const dateStr = new Date().toLocaleString('lo-LA');

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        const compressed = await compressImage(base64String, 800, 800, 0.7);
        setProofImage(compressed);
        setVerificationError(null); // Reset error on new upload
      };
      reader.readAsDataURL(file);
    }
  };

  const handleConfirm = async () => {
    if (!proofImage) return;

    setIsProcessing(true);
    setVerificationError(null);

    try {
        // AI Verification Step
        const result = await verifyPaymentSlip(proofImage);
        
        // 1. Check if it's a slip
        if (!result.isPaymentSlip) {
            setVerificationError("ຮູບພາບນີ້ບໍ່ແມ່ນໃບບິນໂອນເງິນທີ່ຖືກຕ້ອງ (Invalid Payment Slip)");
            setIsProcessing(false);
            return;
        }

        // 2. Check Amount vs Dynamically entered total
        // Strict check: Amount must match exactly
        if (result.detectedAmount !== totalAmount) {
            setVerificationError(`ຍອດເງິນໃນບິນ (${result.detectedAmount.toLocaleString()}) ບໍ່ກົງກັບຍອດທີ່ຕ້ອງຊຳລະ (${totalAmount.toLocaleString()}). ຕ້ອງກົງກັນທຸກປະການ.`);
            setIsProcessing(false);
            return;
        }

        // If checks pass
        setIsSuccess(true);
        onConfirm(proofImage || undefined, officialFee, serviceFee);

    } catch (error) {
        console.error("Verification failed", error);
        setVerificationError("ເກີດຂໍ້ຜິດພາດໃນການກວດສອບ. ກະລຸນາລອງໃໝ່ ຫຼື ຕິດຕໍ່ເຈົ້າໜ້າທີ່.");
    } finally {
        setIsProcessing(false);
    }
  };

  const handlePrintReceipt = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="lo">
      <head>
          <meta charset="UTF-8">
          <title>Receipt - ${worker.fullName}</title>
          <style>
              @import url('https://fonts.googleapis.com/css2?family=Noto+Serif+Lao:wght@400;700&display=swap');
              body { 
                  font-family: 'Noto Serif Lao', serif; 
                  padding: 20px;
                  width: 80mm; /* Standard Receipt Width */
                  margin: 0 auto;
              }
              .header { text-align: center; border-bottom: 2px dashed #000; padding-bottom: 10px; margin-bottom: 10px; }
              .title { font-size: 18px; font-weight: bold; }
              .subtitle { font-size: 12px; }
              .info-row { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 5px; }
              .table { width: 100%; font-size: 12px; border-collapse: collapse; margin-top: 10px; }
              .table th { text-align: left; border-bottom: 1px solid #000; }
              .table td { padding: 4px 0; }
              .total-row { border-top: 2px dashed #000; font-weight: bold; font-size: 14px; }
              .footer { text-align: center; font-size: 10px; margin-top: 20px; border-top: 1px solid #ccc; padding-top: 10px; }
              @media print {
                  body { margin: 0; }
                  button { display: none; }
              }
          </style>
      </head>
      <body>
          <div class="header">
              <div class="title">ໃບບິນຮັບເງິນ</div>
              <div class="subtitle">RECEIPT / TAX INVOICE</div>
              <div style="font-size: 10px; margin-top: 5px;">${receiptNo}</div>
          </div>
          
          <div class="info-row">
              <span>ວັນທີ (Date):</span>
              <span>${dateStr}</span>
          </div>
          <div class="info-row">
              <span>ຜູ້ຊຳລະ (Payer):</span>
              <span style="font-weight:bold; text-transform:uppercase;">${worker.fullName}</span>
          </div>
          <div class="info-row">
              <span>ID:</span>
              <span>${worker.id}</span>
          </div>
          <div class="info-row">
              <span>Passport:</span>
              <span>${worker.passportNumber}</span>
          </div>

          <table class="table">
              <thead>
                  <tr>
                      <th>ລາຍການ (Description)</th>
                      <th style="text-align:right">ຈຳນວນເງິນ</th>
                  </tr>
              </thead>
              <tbody>
                  <tr>
                      <td>ຄ່າທຳນຽມບັດ (Official Fee)</td>
                      <td style="text-align:right">${officialFee.toLocaleString()}</td>
                  </tr>
                  <tr>
                      <td>ຄ່າບໍລິການ (Service Fee)</td>
                      <td style="text-align:right">${serviceFee.toLocaleString()}</td>
                  </tr>
              </tbody>
              <tfoot>
                   <tr>
                      <td colspan="2" style="padding: 10px 0;"></td>
                   </tr>
                   <tr class="total-row">
                      <td style="padding-top: 10px;">ລວມທັງໝົດ (Total)</td>
                      <td style="text-align:right; padding-top: 10px;">${totalAmount.toLocaleString()} LAK</td>
                   </tr>
              </tfoot>
          </table>

          <div style="margin-top: 15px; font-size: 11px;">
              <div>Cashier: <b>${currentUser?.name || 'Admin'}</b></div>
              <div>Payment Method: <b>QR / Transfer</b></div>
          </div>

          <div class="footer">
              ຂອບໃຈທີ່ໃຊ້ບໍລິການ<br/>Thank you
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
    <div className="fixed inset-0 bg-black/60 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-sm">
      <div className="bg-white rounded-t-[2.5rem] sm:rounded-3xl shadow-2xl w-full max-w-md max-h-[92vh] flex flex-col overflow-hidden animate-slide-up sm:animate-fade-in border border-white/20">
        {/* Drag Handle for Mobile feel */}
        <div className="w-full flex justify-center pt-3 pb-2 bg-blue-600 cursor-grab active:cursor-grabbing">
          <div className="w-16 h-1.5 bg-white/40 rounded-full shadow-inner"></div>
        </div>

        {/* Header - More Compact */}
        <div className="bg-blue-600 px-6 pb-3 flex justify-between items-center text-white">
          <div className="flex items-center gap-2">
            <CreditCard size={18} className="opacity-90" />
            <h2 className="font-bold text-base">ຊຳລະຄ່າທຳນຽມ (Payment)</h2>
          </div>
          <button onClick={onClose} className="hover:bg-white/20 rounded-full p-1 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-5 space-y-4">
          {!isSuccess ? (
            <>
              {/* Worker Info - Ultra compact */}
              <div className="bg-slate-50 p-2.5 rounded-2xl border border-slate-100 flex items-center gap-3">
                <div className="relative">
                    <img src={worker.photoUrl} alt="" className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm" />
                    <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-white p-0.5 rounded-full border border-white">
                        <CheckCircle2 size={10} />
                    </div>
                </div>
                <div className="min-w-0">
                    <h3 className="font-bold text-gray-900 truncate text-sm leading-tight">{worker.fullName}</h3>
                    <p className="text-[10px] text-blue-600 font-mono">ID: {worker.id}</p>
                </div>
              </div>

              {/* Payment Details - Compact inputs */}
              <div className="space-y-2 p-3.5 bg-blue-50/50 rounded-2xl border border-blue-100/50">
                 <div className="flex justify-between items-center text-xs">
                    <label className="text-gray-600 font-medium">ຄ່າທຳນຽມບັດ (Official):</label>
                    <div className="flex items-center gap-2">
                        <input 
                            type="number" 
                            value={officialFee}
                            onChange={(e) => setOfficialFee(Number(e.target.value))}
                            className="w-20 text-right px-2 py-1 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-900 bg-white text-sm"
                        />
                        <span className="text-[9px] text-gray-400 font-bold w-6">LAK</span>
                    </div>
                 </div>
                 <div className="flex justify-between items-center text-xs border-b border-dashed border-gray-200 pb-2">
                    <label className="text-gray-600 font-medium">ຄ່າບໍລິການ (Service):</label>
                    <div className="flex items-center gap-2">
                        <input 
                            type="number" 
                            value={serviceFee}
                            onChange={(e) => setServiceFee(Number(e.target.value))}
                            className="w-20 text-right px-2 py-1 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-900 bg-white text-sm"
                        />
                        <span className="text-[9px] text-gray-400 font-bold w-6">LAK</span>
                    </div>
                 </div>
                 <div className="flex justify-between items-center pt-1">
                    <span className="font-bold text-blue-900 text-xs">ລວມທັງໝົດ (Total)</span>
                    <span className="text-base font-black text-blue-600">{totalAmount.toLocaleString()} LAK</span>
                 </div>
              </div>

              {/* QR Upload Section - Compact */}
              <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                      <QrCode size={12} className="text-blue-500" />
                      ຫຼັກຖານການໂອນເງິນ (Payment Slip)
                  </label>
                  
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-2xl p-2 flex flex-col items-center justify-center cursor-pointer transition-all relative overflow-hidden h-32
                        ${verificationError ? 'border-red-300 bg-red-50/50' : proofImage ? 'border-emerald-300 bg-emerald-50/50' : 'border-gray-200 bg-gray-50/30 hover:border-blue-300 hover:bg-blue-50/30'}`}
                  >
                      {proofImage ? (
                          <img src={proofImage} alt="Proof" className="w-full h-full object-contain" />
                      ) : (
                          <>
                              <div className="bg-white p-2 rounded-xl shadow-sm mb-1.5">
                                  <Upload size={18} className="text-blue-500" />
                              </div>
                              <p className="text-[10px] text-gray-500 font-bold">ຄິກເພື່ອອັບໂຫຼດຮູບ ຫຼື ສະແກນ</p>
                              <p className="text-[8px] text-gray-400 mt-0.5">JPG, PNG (Max 5MB)</p>
                          </>
                      )}
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        className="hidden" 
                        accept="image/*" 
                        onChange={handleFileUpload} 
                      />
                  </div>

                  {verificationError && (
                      <div className="flex items-start gap-2 text-[10px] text-red-600 bg-red-50 p-2 rounded-xl border border-red-100 animate-shake">
                          <AlertTriangle size={12} className="shrink-0 mt-0.5" />
                          <span className="font-medium">{verificationError}</span>
                      </div>
                  )}
              </div>

              {/* Actions */}
              <div className="pt-1">
                <button
                    onClick={handleConfirm}
                    disabled={isProcessing || !proofImage}
                    className={`w-full py-3 rounded-2xl font-bold shadow-lg transition-all flex items-center justify-center gap-2 active:scale-[0.98]
                        ${isProcessing || !proofImage 
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed shadow-none' 
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-900/20'}`}
                >
                    {isProcessing ? (
                        <>
                            <Loader2 size={16} className="animate-spin" />
                            <span className="text-sm">ກຳລັງກວດສອບ...</span>
                        </>
                    ) : (
                        <>
                            <ShieldCheck size={16} />
                            ຢືນຢັນການຊຳລະ (Confirm)
                        </>
                    )}
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center text-center py-2 space-y-4">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center animate-bounce-short">
                    <CheckCircle2 size={32} />
                </div>
                <div>
                    <h3 className="text-lg font-bold text-gray-800 uppercase tracking-tight">ຊຳລະເງິນສຳເລັດ!</h3>
                    <p className="text-gray-400 text-[10px] mt-0.5">Payment Verified & Successful</p>
                    <div className="mt-2.5 bg-emerald-50 px-4 py-1.5 rounded-full inline-block border border-emerald-100">
                        <span className="text-xs text-emerald-700 font-black">
                            {totalAmount.toLocaleString()} LAK
                        </span>
                    </div>
                </div>
                
                <div className="flex flex-col w-full gap-2">
                    {onPrintCard && (
                        <button
                            onClick={() => onPrintCard(worker)}
                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-2xl font-bold shadow-lg transition-all flex items-center justify-center gap-2 text-sm"
                        >
                            <Printer size={16} />
                            ພິມບັດ (Print Card)
                        </button>
                    )}
                    <button
                        onClick={handlePrintReceipt}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-2xl font-bold shadow-lg transition-all flex items-center justify-center gap-2 text-sm"
                    >
                        <Receipt size={16} />
                        ພິມໃບບິນ (Print Receipt)
                    </button>
                    <button
                        onClick={onClose}
                        className="w-full bg-gray-50 hover:bg-gray-100 text-gray-500 py-2.5 rounded-2xl font-bold transition-all border border-gray-100 text-sm"
                    >
                        ປິດ (Close)
                    </button>
                </div>
            </div>
          )}
        </div>

        {/* Security Badge */}
        <div className="bg-slate-50 py-2.5 px-6 border-t border-slate-100 flex items-center justify-center gap-2">
            <ShieldCheck size={12} className="text-emerald-500" />
            <span className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">AI Secure Payment v2.5</span>
        </div>
      </div>
    </div>
  );
};