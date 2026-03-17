import React, { useState } from 'react';
import { ShieldCheck, UserPlus, Loader2, AlertCircle, ArrowLeft } from 'lucide-react';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { auth } from '../firebase';
import { firebaseService } from '../services/firebaseService';

interface RegisterProps {
  onBack: () => void;
}

export const Register: React.FC<RegisterProps> = ({ onBack }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    position: ''
  });

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
      await updateProfile(userCredential.user, { displayName: formData.name });
      
      await firebaseService.saveUser({
        id: userCredential.user.uid,
        name: formData.name,
        username: formData.username,
        email: formData.email,
        password: formData.password,
        role: 'Technician',
        position: formData.position,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(formData.name)}&background=random`,
        status: 'Pending'
      });
      alert("ລົງທະບຽນສຳເລັດ! ກະລຸນາລໍຖ້າການອະນຸມັດຈາກຫົວໜ້າພະແນກ.");
      onBack();
    } catch (err) {
      setError('ລົງທະບຽນບໍ່ສຳເລັດ: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-200">
      <div className="bg-gradient-to-br from-blue-700 to-blue-600 p-8 text-center text-white">
        <h1 className="text-2xl font-bold">ລົງທະບຽນຜູ້ໃຊ້ໃໝ່</h1>
      </div>
      <form onSubmit={handleRegister} className="p-8 space-y-4">
        {error && <div className="text-red-500 text-xs">{error}</div>}
        <input type="text" placeholder="ຊື່ ແລະ ນາມສະກຸນ" required className="w-full p-3 border rounded-xl" onChange={e => setFormData({...formData, name: e.target.value})} />
        <input type="text" placeholder="ຊື່ຜູ້ໃຊ້" required className="w-full p-3 border rounded-xl" onChange={e => setFormData({...formData, username: e.target.value})} />
        <input type="email" placeholder="ອີເມວ" required className="w-full p-3 border rounded-xl" onChange={e => setFormData({...formData, email: e.target.value})} />
        <input type="password" placeholder="ລະຫັດຜ່ານ" required className="w-full p-3 border rounded-xl" onChange={e => setFormData({...formData, password: e.target.value})} />
        <input type="text" placeholder="ຕຳແໜ່ງ" required className="w-full p-3 border rounded-xl" onChange={e => setFormData({...formData, position: e.target.value})} />
        <button type="submit" disabled={loading} className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold">
          {loading ? <Loader2 className="animate-spin mx-auto" /> : 'ລົງທະບຽນ'}
        </button>
        <button type="button" onClick={onBack} className="w-full text-slate-500 text-sm flex items-center justify-center gap-2">
          <ArrowLeft size={16} /> ກັບໄປໜ້າເຂົ້າສູ່ລະບົບ
        </button>
      </form>
    </div>
  );
};
