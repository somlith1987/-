import React, { useState } from 'react';
import { ShieldCheck, Lock, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { Register } from './Register';

export const Login: React.FC = () => {
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      await login();
    } catch (err) {
      setError('ເຂົ້າສູ່ລະບົບດ້ວຍ Google ບໍ່ສຳເລັດ');
    } finally {
      setLoading(false);
    }
  };

  if (isRegistering) {
    return <Register onBack={() => setIsRegistering(false)} />;
  }

  return (
    <div className="w-full h-full min-h-[600px] flex items-center justify-center bg-slate-100/50 p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden animate-fade-in border border-slate-200">
          <div className="bg-gradient-to-br from-blue-700 to-blue-600 p-8 text-center text-white relative overflow-hidden">
            <div className="absolute -top-10 -right-10 p-4 opacity-10 rotate-12">
              <ShieldCheck size={180} />
            </div>
            <div className="relative z-10 flex flex-col items-center">
              <div className="bg-white/20 p-4 rounded-2xl mb-4 backdrop-blur-md shadow-inner border border-white/30">
                <Lock size={32} />
              </div>
              <h1 className="text-2xl font-bold tracking-tight">ລະບົບອອກບັດແຮງງານ</h1>
              <p className="text-blue-100 text-xs mt-1 uppercase tracking-widest font-bold opacity-80">Work Permit Card Issuance</p>
            </div>
          </div>

          <div className="p-8 space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-100 text-red-600 p-3 rounded-xl text-xs flex items-center gap-2 animate-shake">
                <AlertCircle size={16} />
                <span className="font-bold">{error}</span>
              </div>
            )}

            <div className="space-y-4">
              <button
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 py-3 rounded-xl font-bold shadow-sm transition transform active:scale-95"
              >
                {loading ? <Loader2 size={20} className="animate-spin" /> : (
                  <>
                    <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
                    <span>ເຂົ້າສູ່ລະບົບດ້ວຍ Google</span>
                  </>
                )}
              </button>
              <button
                onClick={() => setIsRegistering(true)}
                className="w-full text-blue-600 text-sm font-bold hover:underline"
              >
                ລົງທະບຽນຜູ້ໃຊ້ໃໝ່
              </button>
            </div>
          </div>
        </div>
        
        <p className="text-center text-slate-400 text-[10px] mt-8 uppercase tracking-widest font-medium">
          ພັດທະນາໂດຍ: ພະແນກເຕັກໂນໂລຊີ ແລະ ສື່ສານ © 2024
        </p>
      </div>
    </div>
  );
};
