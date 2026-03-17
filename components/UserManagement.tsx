import React, { useState } from 'react';
import { User } from '../types';
import { ShieldCheck, UserCheck, UserX, Settings2, Trash2, Mail, Edit, X, Save, AlertTriangle, UserPlus, Key, Lock } from 'lucide-react';

interface UserManagementProps {
  users: User[];
  onUpdateStatus: (userId: string, status: User['status']) => void;
  onEditUser: (user: User) => void;
  onDeleteUser: (userId: string) => void;
  onAddUser?: (user: User) => void;
  onChangePassword?: (userId: string, newPass: string) => void;
}

export const UserManagement: React.FC<UserManagementProps> = ({ users, onUpdateStatus, onEditUser, onDeleteUser, onAddUser, onChangePassword }) => {
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [changePasswordUserId, setChangePasswordUserId] = useState<string | null>(null);

  // States for Add User Form
  const [newUser, setNewUser] = useState({
      name: '',
      username: '',
      email: '',
      password: '',
      role: 'Technician' as User['role'],
      position: ''
  });

  // State for Change Password
  const [newPassword, setNewPassword] = useState('');

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingUser) {
        onEditUser(editingUser);
        setEditingUser(null);
    }
  };

  const handleAddUserSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!onAddUser) return;
      
      // Basic validation for email
      if (!newUser.email.includes('@')) {
          alert("ກະລຸນາໃສ່ອີເມວໃຫ້ຖືກຕ້ອງ");
          return;
      }

      const userToAdd: User = {
          id: Math.random().toString(36).substr(2, 9),
          name: newUser.name,
          username: newUser.username,
          email: newUser.email,
          password: newUser.password,
          role: newUser.role,
          position: newUser.position,
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(newUser.name)}&background=random`,
          status: 'Active' // Admins create Active users directly
      };
      onAddUser(userToAdd);
      setShowAddUserModal(false);
      setNewUser({ name: '', username: '', email: '', password: '', role: 'Technician', position: '' });
  };

  const handleChangePasswordSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (changePasswordUserId && onChangePassword) {
          onChangePassword(changePasswordUserId, newPassword);
          setChangePasswordUserId(null);
          setNewPassword('');
      }
  };

  const confirmDelete = () => {
    if (deleteId) {
        onDeleteUser(deleteId);
        setDeleteId(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-t-[2rem] sm:rounded-2xl shadow-2xl w-full max-w-sm border border-gray-200 overflow-hidden animate-slide-up sm:animate-fade-in">
                {/* Drag Handle */}
                <div className="w-full flex justify-center pt-3 pb-1 sm:hidden">
                    <div className="w-12 h-1 bg-gray-200 rounded-full"></div>
                </div>
                
                <div className="p-6 flex flex-col items-center text-center gap-4">
                    <div className="w-14 h-14 bg-red-100 text-red-600 rounded-full flex items-center justify-center animate-pulse">
                        <AlertTriangle size={28} />
                    </div>
                    <div>
                        <h3 className="text-xl font-black text-gray-900">ຢືນຢັນການລຶບ?</h3>
                        <p className="text-sm text-gray-500 mt-2 leading-relaxed">
                            ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບຜູ້ໃຊ້ນີ້? <br/>
                            <span className="text-red-600 font-bold">ຂໍ້ມູນຈະຖືກລຶບຖາວອນ!</span>
                        </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3 w-full mt-4">
                        <button 
                            type="button"
                            onClick={() => setDeleteId(null)}
                            className="flex-1 px-6 py-3 border border-gray-200 rounded-xl text-gray-600 font-bold hover:bg-gray-50 transition active:scale-95 order-2 sm:order-1"
                        >
                            ຍົກເລີກ
                        </button>
                        <button 
                            type="button"
                            onClick={confirmDelete}
                            className="flex-1 px-6 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition shadow-lg shadow-red-900/20 active:scale-95 order-1 sm:order-2"
                        >
                            ຢືນຢັນລຶບ
                        </button>
                    </div>
                </div>
            </div>
        </div>
      )}

      <div className="flex justify-between items-center bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <ShieldCheck className="text-blue-600" />
            ຄຸ້ມຄອງຜູ້ໃຊ້ລະບົບ (User Management)
          </h2>
          <p className="text-sm text-gray-500 mt-1">ຈັດການສິດທິ ແລະ ການເຂົ້າເຖິງຂອງພະນັກງານທັງໝົດ</p>
        </div>
        <div className="flex items-center gap-3">
             <div className="bg-blue-50 px-4 py-2 rounded-lg border border-blue-100 text-blue-700 text-xs font-bold">
              TOTAL: {users.length}
            </div>
            {onAddUser && (
                <button 
                    onClick={() => setShowAddUserModal(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm"
                >
                    <UserPlus size={18} />
                    ເພີ່ມຜູ້ໃຊ້ (Add User)
                </button>
            )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-gray-100">
            <tr>
              <th className="py-4 px-6 text-[10px] font-bold text-slate-500 uppercase">ພະນັກງານ (Staff)</th>
              <th className="py-4 px-6 text-[10px] font-bold text-slate-500 uppercase">ຊື່ຜູ້ໃຊ້ (Username)</th>
              <th className="py-4 px-6 text-[10px] font-bold text-slate-500 uppercase">ສິດການນຳໃຊ້ (Role)</th>
              <th className="py-4 px-6 text-[10px] font-bold text-slate-500 uppercase">ສະຖານະ (Status)</th>
              <th className="py-4 px-6 text-[10px] font-bold text-slate-500 uppercase text-right">ຈັດການ (Action)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map(user => (
              <tr key={user.id} className="hover:bg-slate-50/50 transition">
                <td className="py-4 px-6">
                  <div className="flex items-center gap-3">
                    <img src={user.avatar} className="w-9 h-9 rounded-full border border-gray-200" alt="" />
                    <div>
                      <div className="text-sm font-bold text-gray-800">{user.name}</div>
                      <div className="text-[10px] text-gray-500 uppercase tracking-tighter">{user.position}</div>
                    </div>
                  </div>
                </td>
                <td className="py-4 px-6 text-sm text-slate-600 font-mono">{user.username}</td>
                <td className="py-4 px-6">
                  <span className={`text-[10px] font-black px-2 py-1 rounded-md uppercase border 
                    ${user.role === 'Committee' ? 'bg-purple-50 text-purple-700 border-purple-100' : 
                      user.role === 'HeadOfSector' ? 'bg-blue-50 text-blue-700 border-blue-100' : 
                      'bg-slate-50 text-slate-600 border-slate-200'}`}>
                    {user.role}
                  </span>
                </td>
                <td className="py-4 px-6">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase
                    ${user.status === 'Active' ? 'bg-emerald-50 text-emerald-600' : 
                      user.status === 'Pending' ? 'bg-amber-50 text-amber-600 animate-pulse' : 
                      'bg-red-50 text-red-600'}`}>
                    {user.status === 'Active' ? <UserCheck size={12}/> : user.status === 'Pending' ? <Settings2 size={12}/> : <UserX size={12}/>}
                    {user.status}
                  </span>
                </td>
                <td className="py-4 px-6 text-right">
                  <div className="flex items-center justify-end gap-2">
                     <button 
                        onClick={() => setEditingUser(user)}
                        className="bg-blue-50 text-blue-600 p-2 rounded-lg hover:bg-blue-100 transition border border-blue-200"
                        title="Edit User"
                      >
                        <Edit size={16} />
                      </button>

                      {onChangePassword && (
                          <button 
                            onClick={() => setChangePasswordUserId(user.id)}
                            className="bg-gray-100 text-gray-600 p-2 rounded-lg hover:bg-gray-200 transition border border-gray-300"
                            title="Change Password"
                          >
                            <Key size={16} />
                          </button>
                      )}

                    {user.status === 'Pending' && (
                      <button 
                        onClick={() => onUpdateStatus(user.id, 'Active')}
                        className="bg-emerald-600 text-white p-2 rounded-lg hover:bg-emerald-700 transition"
                        title="Approve User"
                      >
                        <UserCheck size={16} />
                      </button>
                    )}
                    {user.status === 'Active' && user.role !== 'Committee' && (
                       <button 
                        onClick={() => onUpdateStatus(user.id, 'Disabled')}
                        className="bg-amber-500 text-white p-2 rounded-lg hover:bg-amber-600 transition"
                        title="Disable User"
                      >
                        <UserX size={16} />
                      </button>
                    )}
                    {user.status === 'Disabled' && (
                       <button 
                        onClick={() => onUpdateStatus(user.id, 'Active')}
                        className="bg-emerald-500 text-white p-2 rounded-lg hover:bg-emerald-600 transition"
                        title="Activate User"
                      >
                        <UserCheck size={16} />
                      </button>
                    )}
                    {user.role !== 'Committee' && (
                      <button 
                        type="button"
                        onClick={() => {
                          setDeleteId(user.id);
                        }}
                        className="bg-red-100 text-red-600 p-2 rounded-lg hover:bg-red-200 transition-colors shadow-sm"
                        title="Delete User"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="p-6 bg-slate-900 rounded-2xl text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10">
          <ShieldCheck size={120} />
        </div>
        <div className="relative z-10 flex items-start gap-4">
           <div className="bg-blue-600 p-3 rounded-xl">
             <Mail size={24} />
           </div>
           <div>
             <h4 className="font-bold text-lg">ລະບຽບການຄຸ້ມຄອງສິດ</h4>
             <p className="text-sm text-slate-400 mt-1 max-w-2xl leading-relaxed">
               ສະເພາະຫົວໜ້າພະແນກ (Committee) ເທົ່ານັ້ນທີ່ມີສິດໃນການອະນຸມັດພະນັກງານໃໝ່. ກະລຸນາກວດສອບຕົວຕົນຂອງຜູ້ລົງທະບຽນໃຫ້ລະອຽດກ່ອນທຳການກົດ Active ເພື່ອຄວາມປອດໄພຂອງຂໍ້ມູນແຮງງານຕ່າງປະເທດ.
             </p>
           </div>
        </div>
      </div>

      {/* Add User Modal */}
      {showAddUserModal && (
          <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4 backdrop-blur-sm animate-fade-in">
             <div className="bg-white rounded-t-[2rem] sm:rounded-2xl shadow-2xl w-full max-w-lg animate-slide-up sm:animate-fade-in overflow-hidden">
                {/* Drag Handle */}
                <div className="w-full flex justify-center pt-3 pb-1 sm:hidden">
                    <div className="w-12 h-1.5 bg-gray-200 rounded-full"></div>
                </div>
                
                <div className="px-6 py-3 border-b flex justify-between items-center bg-gray-50/50">
                    <h3 className="text-base font-black text-gray-900 flex items-center gap-2">
                        <UserPlus size={18} className="text-blue-600" />
                        ເພີ່ມຜູ້ໃຊ້ລະບົບໃໝ່ (Add User)
                    </h3>
                    <button onClick={() => setShowAddUserModal(false)} className="text-gray-400 hover:text-gray-600 p-1">
                        <X size={20} />
                    </button>
                </div>
                <form onSubmit={handleAddUserSubmit} className="p-4 sm:p-6 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                        <div className="col-span-2">
                             <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1 tracking-wider">ຊື່ ແລະ ນາມສະກຸນ (Full Name)</label>
                             <input type="text" required className="w-full px-4 py-2 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50/50" 
                                value={newUser.name} onChange={e => setNewUser({...newUser, name: e.target.value})} />
                        </div>
                         <div>
                             <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1 tracking-wider">ຊື່ຜູ້ໃຊ້ (Username)</label>
                             <input type="text" required className="w-full px-4 py-2 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50/50" 
                                value={newUser.username} onChange={e => setNewUser({...newUser, username: e.target.value})} />
                        </div>
                         <div>
                             <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1 tracking-wider">ອີເມວ (Email)</label>
                             <input type="email" required className="w-full px-4 py-2 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50/50" 
                                value={newUser.email} onChange={e => setNewUser({...newUser, email: e.target.value})} />
                        </div>
                         <div>
                             <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1 tracking-wider">ລະຫັດຜ່ານ (Password)</label>
                             <input type="password" required className="w-full px-4 py-2 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50/50" 
                                value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} />
                        </div>
                        <div>
                            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1 tracking-wider">ຕຳແໜ່ງ (Position)</label>
                            <input type="text" required className="w-full px-4 py-2 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50/50" 
                                value={newUser.position} onChange={e => setNewUser({...newUser, position: e.target.value})} />
                        </div>
                        <div className="col-span-2">
                             <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1 tracking-wider">ສິດ (Role)</label>
                             <select className="w-full px-4 py-2 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50/50 appearance-none" 
                                value={newUser.role} onChange={e => setNewUser({...newUser, role: e.target.value as User['role']})}>
                                <option value="Technician">Technician</option>
                                <option value="HeadOfSector">HeadOfSector</option>
                                <option value="Committee">Committee</option>
                             </select>
                        </div>
                    </div>
                    <div className="pt-2">
                        <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-black shadow-lg shadow-blue-900/20 transition active:scale-95">
                            ເພີ່ມຜູ້ໃຊ້ (Create User)
                        </button>
                    </div>
                </form>
             </div>
          </div>
      )}

      {/* Change Password Modal */}
      {changePasswordUserId && (
          <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4 backdrop-blur-sm animate-fade-in">
             <div className="bg-white rounded-t-[2rem] sm:rounded-2xl shadow-2xl w-full max-w-sm animate-slide-up sm:animate-fade-in overflow-hidden">
                {/* Drag Handle */}
                <div className="w-full flex justify-center pt-3 pb-1 sm:hidden">
                    <div className="w-12 h-1.5 bg-gray-200 rounded-full"></div>
                </div>

                <div className="px-6 py-3 border-b flex justify-between items-center bg-gray-50/50">
                    <h3 className="text-base font-black text-gray-900 flex items-center gap-2">
                        <Lock size={18} className="text-orange-600" />
                        ປ່ຽນລະຫັດຜ່ານ
                    </h3>
                    <button onClick={() => setChangePasswordUserId(null)} className="text-gray-400 hover:text-gray-600 p-1">
                        <X size={20} />
                    </button>
                </div>
                <form onSubmit={handleChangePasswordSubmit} className="p-6 space-y-4">
                    <div>
                         <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1 tracking-wider">ລະຫັດຜ່ານໃໝ່ (New Password)</label>
                         <input 
                            type="text" 
                            required 
                            className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none font-mono text-sm bg-gray-50/50" 
                            value={newPassword} 
                            onChange={e => setNewPassword(e.target.value)} 
                            placeholder="Type new password..."
                         />
                    </div>
                    <button type="submit" className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-xl font-black shadow-lg shadow-orange-900/20 transition active:scale-95">
                        ອັບເດດລະຫັດຜ່ານ (Update)
                    </button>
                </form>
             </div>
          </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-t-[2rem] sm:rounded-2xl shadow-2xl w-full max-w-lg animate-slide-up sm:animate-fade-in overflow-hidden">
                {/* Drag Handle */}
                <div className="w-full flex justify-center pt-3 pb-1 sm:hidden">
                    <div className="w-12 h-1.5 bg-gray-200 rounded-full"></div>
                </div>

                <div className="px-6 py-3 border-b flex justify-between items-center bg-gray-50/50">
                    <h3 className="text-base font-black text-gray-900 flex items-center gap-2">
                        <Edit size={18} className="text-blue-600" />
                        ແກ້ໄຂຂໍ້ມູນຜູ້ໃຊ້ (Edit User)
                    </h3>
                    <button onClick={() => setEditingUser(null)} className="text-gray-400 hover:text-gray-600 p-1">
                        <X size={20} />
                    </button>
                </div>
                <form onSubmit={handleSaveEdit} className="p-4 sm:p-6 space-y-4">
                    <div className="space-y-3">
                        <div>
                            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1 tracking-wider">ຊື່ ແລະ ນາມສະກຸນ</label>
                            <input 
                                type="text" 
                                required
                                value={editingUser.name}
                                onChange={(e) => setEditingUser({...editingUser, name: e.target.value})}
                                className="w-full px-4 py-2 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50/50"
                            />
                        </div>
                        <div>
                            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1 tracking-wider">ຕຳແໜ່ງ (Position)</label>
                            <input 
                                type="text" 
                                required
                                value={editingUser.position}
                                onChange={(e) => setEditingUser({...editingUser, position: e.target.value})}
                                className="w-full px-4 py-2 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50/50"
                            />
                        </div>
                        <div>
                            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1 tracking-wider">ສິດການນຳໃຊ້ (Role)</label>
                            <select 
                                value={editingUser.role}
                                onChange={(e) => setEditingUser({...editingUser, role: e.target.value as User['role']})}
                                className="w-full px-4 py-2 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50/50 appearance-none"
                            >
                                <option value="Technician">ວິຊາການ (Technician)</option>
                                <option value="HeadOfSector">ຫົວໜ້າຂະແໜງ (Head of Sector)</option>
                                <option value="Committee">ຫົວໜ້າພະແນກ (Committee)</option>
                            </select>
                            <p className="text-[10px] text-gray-400 mt-1 italic">
                                * Committee ມີສິດຄຸ້ມຄອງຜູ້ໃຊ້, HeadOfSector ອະນຸມັດການພິມ, Technician ລົງທະບຽນ.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t">
                         <button
                            type="submit"
                            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 px-4 rounded-xl font-black shadow-lg shadow-blue-900/20 transition flex items-center justify-center gap-2 active:scale-95"
                        >
                            <Save size={18} />
                            ບັນທຶກ (Save)
                        </button>
                        <button
                            type="button"
                            onClick={() => setEditingUser(null)}
                            className="px-6 py-3 border border-gray-200 rounded-xl text-gray-600 font-bold hover:bg-gray-50 transition active:scale-95"
                        >
                            ຍົກເລີກ
                        </button>
                    </div>
                </form>
            </div>
        </div>
      )}
    </div>
  );
};