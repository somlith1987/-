import React, { useState, useRef, useEffect } from 'react';
import { SystemSettings } from '../types';
import { Save, Upload, Image as ImageIcon, PenTool, Stamp, Settings2, Database, Download, FileJson, AlertTriangle, X, Check, Bell, FolderSync } from 'lucide-react';
import { notifyAdmin } from '../services/notificationService';
import { dbService } from '../services/database';
import { compressImage, removeBackground } from '../utils/imageUtils';

interface SettingsProps {
  settings: SystemSettings;
  onSave: (settings: SystemSettings) => void;
  onExport?: () => void;
  onImport?: (file: File) => void;
  stationName: string;
  onStationNameChange: (name: string) => void;
}

export const Settings: React.FC<SettingsProps> = ({ settings, onSave, onExport, onImport, stationName, onStationNameChange }) => {
  const [formData, setFormData] = useState<SystemSettings>(settings);
  const [localStationName, setLocalStationName] = useState(stationName);
  const [showImportModal, setShowImportModal] = useState(false);
  const [hasBackupFolder, setHasBackupFolder] = useState(false);
  
  const emblemRef = useRef<HTMLInputElement>(null);
  const watermarkRef = useRef<HTMLInputElement>(null);
  const signatureRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Check if we already have a backup folder handle
    if ('showDirectoryPicker' in window) {
      import('idb-keyval').then(({ get }) => {
        get('backup_dir_handle').then(handle => {
          setHasBackupFolder(!!handle);
        });
      });
    } else {
      // If not supported, we just rely on the autoBackupEnabled flag for the fallback
      setHasBackupFolder(settings.autoBackupEnabled || false);
    }
  }, [settings.autoBackupEnabled]);

  const handleSetupAutoBackup = async () => {
    const success = await dbService.setupAutoBackupFolder();
    if (success) {
      import('idb-keyval').then(({ get }) => {
        get('backup_dir_handle').then(handle => {
          setHasBackupFolder(!!handle);
          setFormData(prev => ({ ...prev, autoBackupEnabled: true }));
          if (handle) {
            alert("ຕັ້ງຄ່າໂຟນເດີສຳຮອງຂໍ້ມູນສຳເລັດແລ້ວ! (Auto Backup Folder Setup Successful!)");
          } else {
            alert("ເປີດໃຊ້ງານລະບົບສຳຮອງຂໍ້ມູນແບບດາວໂຫລດອັດຕະໂນມັດແລ້ວ! (Auto-download backup enabled!)");
          }
        });
      });
    }
  };

  const handleToggleAutoBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const isEnabled = e.target.checked;
    
    if (isEnabled && !hasBackupFolder) {
      const success = await dbService.setupAutoBackupFolder();
      if (success) {
        import('idb-keyval').then(({ get }) => {
          get('backup_dir_handle').then(handle => {
            setHasBackupFolder(!!handle);
            setFormData(prev => ({ ...prev, autoBackupEnabled: true }));
            if (handle) {
              alert("ຕັ້ງຄ່າໂຟນເດີສຳຮອງຂໍ້ມູນສຳເລັດແລ້ວ! (Auto Backup Folder Setup Successful!)");
            } else {
              alert("ເປີດໃຊ້ງານລະບົບສຳຮອງຂໍ້ມູນແບບດາວໂຫລດອັດຕະໂນມັດແລ້ວ! (Auto-download backup enabled!)");
            }
          });
        });
      }
    } else {
      setFormData(prev => ({ ...prev, autoBackupEnabled: isEnabled }));
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, field: keyof SystemSettings) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        let processed = await compressImage(base64String, 800, 800, 0.7);
        if (field === 'signatureUrl') {
            processed = await removeBackground(processed);
        }
        setFormData(prev => ({ ...prev, [field]: processed }));
      };
      reader.readAsDataURL(file);
    }
  };

  // 1. Triggered when file is actually selected
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file && onImport) {
          onImport(file); // Process the file
          setShowImportModal(false); // Close modal if open
      }
      // Reset input to allow selecting the same file again if needed
      if (importInputRef.current) importInputRef.current.value = '';
  };

  // 2. Triggered when clicking "Confirm" in the modal
  const handleConfirmImport = () => {
      importInputRef.current?.click();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onStationNameChange(localStationName);
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto relative">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Settings2 className="text-blue-600" />
            ຕັ້ງຄ່າລະບົບ (System Settings)
          </h2>
          <p className="text-sm text-gray-500 mt-1">ປັບແຕ່ງໜ້າບັດ ແລະ ຈັດການຖານຂໍ້ມູນ</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Station Configuration */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-6 md:col-span-2">
            <h3 className="text-lg font-bold text-gray-800 border-b pb-3 mb-4 flex items-center gap-2">
                <Settings2 size={20} className="text-blue-600" />
                ຕັ້ງຄ່າຈຸດບໍລິການ (Station Configuration)
            </h3>
            <div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
                <label className="block text-sm font-bold text-blue-800 mb-2">ຊື່ຈຸດບໍລິການ / ເຄື່ອງຄອມພິວເຕີ (Station Name / Device ID)</label>
                <input 
                    type="text" 
                    value={localStationName}
                    onChange={(e) => setLocalStationName(e.target.value)}
                    className="w-full px-4 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="e.g. Counter-1, Mobile-Unit-A, Admin-PC"
                />
                <p className="text-xs text-blue-600 mt-2">
                    * ຊື່ນີ້ຈະຖືກບັນທຶກລົງໃນປະຫວັດການພິມບັດ ເພື່ອໃຫ້ຮູ້ວ່າພິມອອກມາຈາກເຄື່ອງໃດ.
                </p>
            </div>
        </div>
        
        {/* Database Management Section */}
        {onExport && onImport && (
             <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-6 md:col-span-2">
                 <h3 className="text-lg font-bold text-gray-800 border-b pb-3 mb-4 flex items-center gap-2">
                    <Database size={20} className="text-emerald-600" />
                    ຈັດການຖານຂໍ້ມູນ (Database Management)
                 </h3>

                 {/* Auto Backup Feature */}
                 <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200 mb-4">
                     <div className="flex items-center justify-between mb-2">
                         <div className="flex items-center gap-2 text-emerald-800 font-bold">
                             <FolderSync size={18} />
                             <span>ສຳຮອງຂໍ້ມູນອັດຕະໂນມັດ (Auto DB Backup)</span>
                         </div>
                         <label className="relative inline-flex items-center cursor-pointer">
                             <input 
                                 type="checkbox" 
                                 className="sr-only peer" 
                                 checked={formData.autoBackupEnabled || false}
                                 onChange={handleToggleAutoBackup}
                             />
                             <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-emerald-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                         </label>
                     </div>
                     <p className="text-xs text-emerald-700 mb-3">
                         ເປີດໃຊ້ງານເພື່ອບັນທຶກຂໍ້ມູນທັງໝົດລົງໃນເຄື່ອງອັດຕະໂນມັດ (ປ້ອງກັນຂໍ້ມູນສູນຫາຍໂດຍບໍ່ຕ້ອງອັບໂຫລດຂຶ້ນເຊີບເວີ້).
                     </p>
                     
                     {formData.autoBackupEnabled && (
                         <div className="flex items-center gap-3 mt-3 pt-3 border-t border-emerald-200/50">
                             {'showDirectoryPicker' in window ? (
                                 <button 
                                     type="button"
                                     onClick={handleSetupAutoBackup}
                                     className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white py-1.5 px-3 rounded-lg font-medium transition"
                                 >
                                     {hasBackupFolder ? 'ປ່ຽນໂຟນເດີເກັບຂໍ້ມູນ (Change Folder)' : 'ເລືອກໂຟນເດີເກັບຂໍ້ມູນ (Select Folder)'}
                                 </button>
                             ) : (
                                 <span className="text-xs text-emerald-700 bg-emerald-100 py-1.5 px-3 rounded-lg">
                                     ລະບົບຈະດາວໂຫລດໄຟລ໌ສຳຮອງອັດຕະໂນມັດມື້ລະ 1 ຄັ້ງ (Auto-download once a day)
                                 </span>
                             )}
                             {hasBackupFolder && (
                                 <>
                                     <button 
                                         type="button"
                                         onClick={async () => {
                                             // For fallback, we temporarily clear the date to force a download
                                             if (!('showDirectoryPicker' in window)) {
                                                 localStorage.removeItem('lastAutoDownloadDate');
                                             }
                                             const success = await dbService.performAutoBackup(true);
                                             if (success) alert("ສຳຮອງຂໍ້ມູນສຳເລັດ! (Backup Successful!)");
                                             else alert("ເກີດຂໍ້ຜິດພາດ ຫຼື ບໍ່ໄດ້ຮັບອະນຸຍາດ (Backup Failed or Permission Denied)");
                                         }}
                                         className="text-xs bg-emerald-100 hover:bg-emerald-200 text-emerald-800 py-1.5 px-3 rounded-lg font-medium transition flex items-center gap-1"
                                     >
                                         <FolderSync size={14} /> ທົດສອບສຳຮອງຂໍ້ມູນ (Test Backup)
                                     </button>
                                     {'showDirectoryPicker' in window && (
                                         <span className="text-xs text-emerald-600 flex items-center gap-1 ml-auto">
                                             <Check size={14} /> ຕັ້ງຄ່າໂຟນເດີແລ້ວ
                                         </span>
                                     )}
                                 </>
                             )}
                         </div>
                     )}
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     {/* Export */}
                     <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col gap-3">
                         <div className="flex items-center gap-2 text-slate-700 font-bold">
                             <Download size={18} />
                             <span>ສຳຮອງຂໍ້ມູນ (Backup / Export)</span>
                         </div>
                         <p className="text-xs text-gray-500">
                             ດາວໂຫລດຂໍ້ມູນທັງໝົດໃນລະບົບ (ແຮງງານ, ຜູ້ໃຊ້, ປະຫວັດ) ເປັນໄຟລ໌ JSON ເພື່ອນຳໄປໃຊ້ຢູ່ເຄື່ອງອື່ນ ຫຼື ເກັບຮັກສາໄວ້.
                         </p>
                         <button 
                            type="button"
                            onClick={onExport}
                            className="bg-slate-800 hover:bg-slate-900 text-white py-2 px-4 rounded-lg font-medium text-sm transition flex items-center justify-center gap-2 mt-auto shadow-sm"
                         >
                             <Download size={16} />
                             ດາວໂຫລດຖານຂໍ້ມູນ (Download DB)
                         </button>
                     </div>

                     {/* Import Trigger */}
                     <div className="bg-blue-50 p-4 rounded-xl border border-blue-200 flex flex-col gap-3">
                         <div className="flex items-center gap-2 text-blue-700 font-bold">
                             <Upload size={18} />
                             <span>ນຳເຂົ້າຂໍ້ມູນ (Restore / Import)</span>
                         </div>
                         <p className="text-xs text-blue-800/70">
                             ນຳຂໍ້ມູນຈາກເຄື່ອງອື່ນເຂົ້າມາໃນລະບົບ. ລະບົບຈະທຳການ <b>ລວມຂໍ້ມູນ (Merge)</b> ໂດຍອັດຕະໂນມັດ.
                         </p>
                         <button 
                            type="button"
                            onClick={() => setShowImportModal(true)}
                            className="bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-medium text-sm transition flex items-center justify-center gap-2 mt-auto shadow-sm"
                         >
                             <FileJson size={16} />
                             ກູ້ຄືນຂໍ້ມູນ (Restore Data)
                         </button>
                         {/* Hidden Input */}
                         <input 
                            type="file" 
                            accept=".json" 
                            ref={importInputRef} 
                            onChange={handleFileChange} 
                            className="hidden" 
                         />
                     </div>
                 </div>
             </div>
        )}

        {/* Notification System */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-6 md:col-span-2">
             <h3 className="text-lg font-bold text-gray-800 border-b pb-3 mb-4 flex items-center gap-2">
                <Bell size={20} className="text-amber-500" />
                ລະບົບແຈ້ງເຕືອນ (Notification System)
             </h3>
             <div className="bg-amber-50 p-4 rounded-xl border border-amber-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                 <div>
                     <p className="text-sm font-bold text-amber-800">ທົດສອບການສົ່ງແຈ້ງເຕືອນ (Test Notification)</p>
                     <p className="text-xs text-amber-700 mt-1">
                         ລະບົບຈະສົ່ງຂໍ້ຄວາມທົດສອບໄປຍັງ Email ແລະ WhatsApp ຂອງຜູ້ດູແລລະບົບ.
                         <br/>(ໝາຍເຫດ: ຖ້າບໍ່ໄດ້ຕັ້ງຄ່າ API Key, ລະບົບຈະທຳການຈຳລອງການສົ່ງ - Simulation Mode)
                     </p>
                 </div>
                 <button 
                    type="button"
                    onClick={async () => {
                        try {
                            await notifyAdmin('UPDATE', { fullName: 'TEST WORKER', id: 'TEST-001', status: 'Active' });
                            alert('ສົ່ງແຈ້ງເຕືອນທົດສອບສຳເລັດ! (Test Notification Sent)');
                        } catch (error) {
                            alert('ການສົ່ງແຈ້ງເຕືອນຜິດພາດ (Failed to send notification)');
                        }
                    }}
                    className="bg-amber-600 hover:bg-amber-700 text-white py-2 px-6 rounded-lg font-medium text-sm transition shadow-sm whitespace-nowrap"
                 >
                     <Bell size={16} className="inline mr-2" />
                     ສົ່ງຂໍ້ຄວາມທົດສອບ
                 </button>
             </div>
        </div>

        {/* Assets Section */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-6 md:col-span-2">
           <h3 className="text-lg font-bold text-gray-800 border-b pb-3 mb-4 flex items-center gap-2">
             <ImageIcon size={20} className="text-gray-500" />
             ຊັບພະຍາກອນ ແລະ ຮູບພາບ (Assets)
           </h3>
           <p className="text-sm text-gray-500 -mt-2 mb-4 bg-yellow-50 p-3 rounded-lg border border-yellow-100">
              ໝາຍເຫດ: ຮູບພາບທີ່ອັບໂຫລດຢູ່ນີ້ຈະຖືກນຳໄປໃຊ້ທັງໃນ <b>ໜ້າບັດແຮງງານ</b> ແລະ <b>ຫົວບົດລາຍງານ</b> ໂດຍອັດຕະໂນມັດ.
           </p>

           <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Emblem */}
              <div className="flex flex-col items-center gap-3">
                  <label className="text-sm font-bold text-gray-700">ກາຊາດ (Emblem)</label>
                  <div 
                    onClick={() => emblemRef.current?.click()}
                    className="w-40 h-40 bg-gray-50 border-2 border-dashed border-gray-300 rounded-full flex items-center justify-center cursor-pointer hover:bg-gray-100 hover:border-blue-400 transition overflow-hidden relative"
                  >
                      {formData.nationalEmblemUrl ? (
                          <img src={formData.nationalEmblemUrl} alt="Emblem" className="w-full h-full object-contain p-2" />
                      ) : (
                          <div className="text-center text-gray-400">
                             <Upload className="w-8 h-8 mx-auto mb-1" />
                             <span className="text-xs">Upload</span>
                          </div>
                      )}
                      <input type="file" ref={emblemRef} className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'nationalEmblemUrl')} />
                  </div>
                  <span className="text-xs text-gray-400">ສະແດງໃນບັດ ແລະ ຫົວບົດລາຍງານ</span>
              </div>

              {/* Watermark */}
              <div className="flex flex-col items-center gap-3">
                  <label className="text-sm font-bold text-gray-700">ລາຍນ້ຳ (Watermark)</label>
                  <div 
                    onClick={() => watermarkRef.current?.click()}
                    className="w-40 h-40 bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center cursor-pointer hover:bg-gray-100 hover:border-blue-400 transition overflow-hidden relative"
                  >
                      {formData.watermarkUrl ? (
                          <img src={formData.watermarkUrl} alt="Watermark" className="w-full h-full object-contain p-2 opacity-50" />
                      ) : (
                          <div className="text-center text-gray-400">
                             <Stamp className="w-8 h-8 mx-auto mb-1" />
                             <span className="text-xs">Upload</span>
                          </div>
                      )}
                      <input type="file" ref={watermarkRef} className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'watermarkUrl')} />
                  </div>
                  <span className="text-xs text-gray-400">ພື້ນຫຼັງຈາງໆໃນບັດ</span>
              </div>

              {/* Signature */}
              <div className="flex flex-col items-center gap-3">
                  <label className="text-sm font-bold text-gray-700">ລາຍເຊັນ/ກາຈ້ຳ (Sign/Stamp)</label>
                  <div 
                    onClick={() => signatureRef.current?.click()}
                    className="w-40 h-40 bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center cursor-pointer hover:bg-gray-100 hover:border-blue-400 transition overflow-hidden relative"
                  >
                      {formData.signatureUrl ? (
                          <img src={formData.signatureUrl} alt="Signature" className="w-full h-full object-contain p-2" />
                      ) : (
                          <div className="text-center text-gray-400">
                             <PenTool className="w-8 h-8 mx-auto mb-1" />
                             <span className="text-xs">Upload</span>
                          </div>
                      )}
                      <input type="file" ref={signatureRef} className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'signatureUrl')} />
                  </div>
                  <span className="text-xs text-gray-400">ລາຍເຊັນຫົວໜ້າພະແນກ (ຫຼັງບັດ)</span>
              </div>
           </div>
        </div>

        {/* Text Configuration */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-6 md:col-span-2">
            <h3 className="text-lg font-bold text-gray-800 border-b pb-3 mb-4">ຂໍ້ຄວາມຫົວບັດ (Card Header Text)</h3>
            <div className="grid grid-cols-1 gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ແຖວທີ 1 (Lao)</label>
                    <input 
                        type="text" 
                        value={formData.cardHeaderTitle}
                        onChange={(e) => setFormData({...formData, cardHeaderTitle: e.target.value})}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ແຖວທີ 2 (English)</label>
                    <input 
                        type="text" 
                        value={formData.cardHeaderSubtitle}
                        onChange={(e) => setFormData({...formData, cardHeaderSubtitle: e.target.value})}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                </div>
            </div>
        </div>

        <div className="md:col-span-2 flex justify-end pt-4">
            <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white py-3 px-8 rounded-xl font-bold shadow-lg shadow-blue-200 transition flex items-center gap-2"
            >
                <Save size={20} />
                ບັນທຶກການຕັ້ງຄ່າ (Save Settings)
            </button>
        </div>
      </form>

      {/* --- RESTORE CONFIRMATION MODAL --- */}
      {showImportModal && (
        <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-t-[2rem] sm:rounded-2xl shadow-2xl w-full max-w-md border border-gray-200 overflow-hidden animate-slide-up sm:animate-fade-in">
            {/* Drag Handle */}
            <div className="w-full flex justify-center pt-3 pb-1 sm:hidden">
              <div className="w-12 h-1.5 bg-gray-200 rounded-full"></div>
            </div>
            
            <div className="px-6 py-3 border-b flex justify-between items-center bg-gray-50/50">
              <h3 className="text-base font-black text-gray-900 flex items-center gap-2">
                <AlertTriangle size={18} className="text-amber-600" />
                ຢືນຢັນການກູ້ຂໍ້ມູນ (Confirm Restore)
              </h3>
              <button onClick={() => setShowImportModal(false)} className="text-gray-400 hover:text-gray-600 p-1">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-4 sm:p-6">
              <p className="text-sm text-gray-700 font-medium mb-3">
                ທ່ານຕ້ອງການນຳເຂົ້າຂໍ້ມູນຈາກໄຟລ໌ສຳຮອງ (Backup File) ແມ່ນບໍ່?
              </p>
              <div className="bg-blue-50 p-3 rounded-xl border border-blue-100 text-[11px] text-blue-800 space-y-1.5 mb-6">
                <p className="flex items-start gap-2">
                  <Check size={14} className="mt-0.5 shrink-0" />
                  <span>ຂໍ້ມູນຈະຖືກ <b>ລວມເຂົ້າກັນ (Merge)</b> ກັບຂໍ້ມູນທີ່ມີຢູ່.</span>
                </p>
                <p className="flex items-start gap-2">
                  <Check size={14} className="mt-0.5 shrink-0" />
                  <span>ຖ້າຂໍ້ມູນຊ້ຳກັນ (ID ດຽວກັນ), ລະບົບຈະອັບເດດເປັນຂໍ້ມູນໃໝ່ຈາກໄຟລ໌.</span>
                </p>
                <p className="flex items-start gap-2">
                  <Check size={14} className="mt-0.5 shrink-0" />
                  <span>ຂໍ້ມູນເກົ່າທີ່ບໍ່ກ່ຽວຂ້ອງຈະບໍ່ຖືກລຶບ.</span>
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button 
                  onClick={() => setShowImportModal(false)}
                  className="flex-1 py-3 border border-gray-200 rounded-xl text-gray-600 font-bold hover:bg-gray-50 transition active:scale-95 order-2 sm:order-1"
                >
                  ຍົກເລີກ
                </button>
                <button 
                  onClick={handleConfirmImport}
                  className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition shadow-lg shadow-blue-900/20 active:scale-95 order-1 sm:order-2"
                >
                  ຢືນຢັນ ແລະ ເລືອກໄຟລ໌
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};