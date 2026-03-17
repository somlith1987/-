import React, { useState, useEffect } from 'react';
import { Employer } from '../types';
import { X, Building2, Save } from 'lucide-react';
import { auth, db } from '../firebase';
import { doc, getDoc, setDoc, updateDoc, deleteField } from 'firebase/firestore';
import { useAuth } from '../AuthContext';
import { stripUndefined } from '../services/firebaseService';

interface EmployerFormProps {
  initialData?: Employer | null;
  onSubmit: (employer: Employer) => void;
  onCancel: () => void;
}

export const EmployerForm: React.FC<EmployerFormProps> = ({ initialData, onSubmit, onCancel }) => {
  const { currentUser } = useAuth();
  const [isDraftLoading, setIsDraftLoading] = useState(!initialData);
  const [formData, setFormData] = useState<Employer>({
    id: initialData?.id || '',
    companyName: initialData?.companyName || '',
    registrationNumber: initialData?.registrationNumber || '',
    address: initialData?.address || '',
    contactPerson: initialData?.contactPerson || '',
    phoneNumber: initialData?.phoneNumber || '',
    totalWorkers: initialData?.totalWorkers || 0,
    status: initialData?.status || 'Active'
  });

  // Load draft from Firestore
  useEffect(() => {
    const loadDraft = async () => {
      if (initialData) return;
      const uid = currentUser?.uid;
      if (!uid) {
        return; // Wait for auth to initialize
      }
      try {
        const docRef = doc(db, 'drafts', uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists() && docSnap.data().employer) {
          setFormData(docSnap.data().employer);
        }
      } catch (e) {
        console.error("Error loading draft", e);
      } finally {
        setIsDraftLoading(false);
      }
    };
    loadDraft();
  }, [initialData, currentUser]);

  // Auto-save draft to Firestore
  useEffect(() => {
    if (initialData || isDraftLoading) return;
    const uid = currentUser?.uid;
    if (!uid) return;

    const saveDraft = async () => {
      try {
        const docRef = doc(db, 'drafts', uid);
        await setDoc(docRef, stripUndefined({ employer: formData }), { merge: true });
      } catch (e) {
        console.error("Error saving draft", e);
      }
    };

    const timeoutId = setTimeout(saveDraft, 1000); // 1s debounce
    return () => clearTimeout(timeoutId);
  }, [formData, initialData, isDraftLoading, currentUser]);

  useEffect(() => {
    if (initialData) {
      setFormData({
        id: initialData.id,
        companyName: initialData.companyName,
        registrationNumber: initialData.registrationNumber,
        address: initialData.address,
        contactPerson: initialData.contactPerson,
        phoneNumber: initialData.phoneNumber,
        totalWorkers: initialData.totalWorkers,
        status: initialData.status
      });
    }
  }, [initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!initialData) {
      const uid = currentUser?.uid;
      if (uid) {
        try {
          const docRef = doc(db, 'drafts', uid);
          await updateDoc(docRef, { employer: deleteField() });
        } catch (e) {
          console.error("Error clearing draft", e);
        }
      }
      // Pass formData without id, App.tsx will generate it
      const { id, ...newEmployer } = formData;
      onSubmit(newEmployer as Employer);
    } else {
      onSubmit(formData);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end md:items-center justify-center p-0 md:p-4 overflow-y-auto animate-fade-in">
      <div className="bg-white rounded-t-2xl md:rounded-xl shadow-2xl w-full max-w-lg animate-slide-up">
        {/* Mobile Drag Handle */}
        <div className="md:hidden w-full pt-3 pb-1">
          <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto"></div>
        </div>

        <div className="flex justify-between items-center p-4 md:p-5 border-b">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <Building2 className="text-blue-600" size={20} />
            {initialData ? 'ແກ້ໄຂຂໍ້ມູນຫົວໜ່ວຍ (Edit)' : 'ເພີ່ມຫົວໜ່ວຍໃໝ່ (New)'}
          </h2>
          <button onClick={onCancel} className="text-gray-400 hover:text-gray-600 transition p-1">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 md:p-5 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="md:col-span-2">
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">ຊື່ບໍລິສັດ/ຫົວໜ່ວຍ (Company Name)</label>
                    <input
                        required
                        name="companyName"
                        value={formData.companyName}
                        onChange={handleChange}
                        type="text"
                        className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                        placeholder="e.g. LAO-VIET CONSTRUCTION CO."
                    />
                </div>

                <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">ເລກທະບຽນວິສາຫະກິດ (Reg. No)</label>
                    <input
                        required
                        name="registrationNumber"
                        value={formData.registrationNumber}
                        onChange={handleChange}
                        type="text"
                        className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    />
                </div>

                <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">ສະຖານະ (Status)</label>
                    <select
                        name="status"
                        value={formData.status}
                        onChange={handleChange}
                        className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    >
                        <option value="Active">Active (ເຄື່ອນໄຫວ)</option>
                        <option value="Inactive">Inactive (ຢຸດຊົ່ວຄາວ)</option>
                    </select>
                </div>

                <div className="md:col-span-2">
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">ທີ່ຢູ່ (Address)</label>
                    <input
                        required
                        name="address"
                        value={formData.address}
                        onChange={handleChange}
                        type="text"
                        className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    />
                </div>

                <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">ຜູ້ຕິດຕໍ່ (Contact Person)</label>
                    <input
                        required
                        name="contactPerson"
                        value={formData.contactPerson}
                        onChange={handleChange}
                        type="text"
                        className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    />
                </div>

                <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">ເບີໂທ (Phone Number)</label>
                    <input
                        required
                        name="phoneNumber"
                        value={formData.phoneNumber}
                        onChange={handleChange}
                        type="text"
                        className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    />
                </div>
            </div>

            <div className="flex gap-3 pt-3 mt-3 border-t">
                <button
                    type="submit"
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg text-sm font-bold shadow-sm transition flex items-center justify-center gap-2"
                >
                    <Save size={18} />
                    {initialData ? 'ອັບເດດ (Update)' : 'ບັນທຶກ (Save)'}
                </button>
                <button
                    type="button"
                    onClick={onCancel}
                    className="px-6 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 font-bold hover:bg-gray-50 transition"
                >
                    ຍົກເລີກ
                </button>
            </div>
        </form>
      </div>
    </div>
  );
};