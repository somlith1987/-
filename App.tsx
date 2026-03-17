import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { WorkerForm } from './components/WorkerForm';
import { WorkerList } from './components/WorkerList';
import { EmployerList } from './components/EmployerList';
import { CardPreview } from './components/CardPreview';
import { EmployerForm } from './components/EmployerForm';
import { PrintLogs } from './components/PrintLogs';
import { PaymentModal } from './components/PaymentModal';
import { BulkCardPrint } from './components/BulkCardPrint';
import { Login } from './components/Login';
import { UserManagement } from './components/UserManagement';
import { Settings } from './components/Settings';
import { Reports } from './components/Reports';
import { ConfirmModal } from './components/ConfirmModal';
import { Tab, Worker, Employer, PrintLog, User, SystemSettings, AppNotification } from './types';
import { Menu, X, ChevronDown, Shield, Loader2, Flag, LogOut } from 'lucide-react';
import { dbService } from './services/database';
import { firebaseService } from './services/firebaseService';
import { useAuth } from './AuthContext';
import { notifyAdmin } from './services/notificationService';
import { NotificationCenter } from './components/NotificationCenter';
import { compressWorkerImages } from './utils/imageUtils';

// FEE CONSTANTS (Used as defaults)
export const OFFICIAL_FEE = 100000;
export const SERVICE_FEE = 50000;

// Default Assets (Placeholders if not set)
const DEFAULT_SETTINGS: SystemSettings = {
    nationalEmblemUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/46/Emblem_of_Laos.svg/250px-Emblem_of_Laos.svg.png',
    watermarkUrl: '',
    signatureUrl: '',
    cardHeaderTitle: 'ສາທາລະນະລັດ ປະຊາທິປະໄຕ ປະຊາຊົນລາວ',
    cardHeaderSubtitle: 'Peace Independence Democracy Unity Prosperity'
};

// INITIAL PRODUCTION USER (Super Admin Only)
const INITIAL_USERS: User[] = [
  { 
    id: 'U001', 
    username: 'admin', 
    password: '123456', 
    name: 'ຜູ້ດູແລລະບົບ (Super Admin)', 
    role: 'Committee', 
    position: 'IT Support / Admin', 
    avatar: 'https://ui-avatars.com/api/?name=Admin&background=0D8ABC&color=fff', 
    status: 'Active' 
  },
  { 
    id: 'U002', 
    username: 'sonata2bit@gmail.com', 
    password: '123456', 
    name: 'Admin (sonata2bit)', 
    role: 'Committee', 
    position: 'Administrator', 
    avatar: 'https://ui-avatars.com/api/?name=Sonata&background=0D8ABC&color=fff', 
    status: 'Active' 
  }
];

const App: React.FC = () => {
  const { currentUser: fbUser, userProfile, loading: authLoading, logout: fbLogout } = useAuth();
  const [isInitializing, setIsInitializing] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isImporting, setIsImporting] = useState(false); // Add this
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  
  // Data State
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [systemSettings, setSystemSettings] = useState<SystemSettings>(DEFAULT_SETTINGS);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [employers, setEmployers] = useState<Employer[]>([]);
  const [printLogs, setPrintLogs] = useState<PrintLog[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  // Sync with AuthContext
  useEffect(() => {
    if (!authLoading) {
      if (fbUser && userProfile) {
        setCurrentUser(userProfile);
        setIsLoggedIn(true);
      } else {
        setCurrentUser(null);
        setIsLoggedIn(false);
      }
    }
  }, [fbUser, userProfile, authLoading]);

  // --- FIREBASE SUBSCRIPTIONS ---
  useEffect(() => {
    if (authLoading || isImporting) return; // Add isImporting

    if (!isLoggedIn) {
      setIsInitializing(false);
      return;
    }

    const unsubWorkers = firebaseService.subscribeWorkers(setWorkers);
    const unsubEmployers = firebaseService.subscribeEmployers(setEmployers);
    const unsubLogs = firebaseService.subscribeLogs(setPrintLogs);
    const unsubUsers = firebaseService.subscribeUsers(setUsers);
    const unsubSettings = firebaseService.subscribeSettings(setSystemSettings);
    const unsubNotifications = firebaseService.subscribeNotifications(setNotifications);

    setIsInitializing(false);

    return () => {
      unsubWorkers();
      unsubEmployers();
      unsubLogs();
      unsubUsers();
      unsubSettings();
      unsubNotifications();
    };
  }, [isLoggedIn, authLoading, isImporting]); // Add isImporting

  const [activeTab, setActiveTab] = useState<Tab>(Tab.DASHBOARD);
  
  const [selectedWorkerForCard, setSelectedWorkerForCard] = useState<Worker | null>(null);
  const [bulkWorkersForPrint, setBulkWorkersForPrint] = useState<Worker[] | null>(null);
  const [selectedWorkerForPayment, setSelectedWorkerForPayment] = useState<Worker | null>(null);
  const [editingWorker, setEditingWorker] = useState<Worker | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  const [showEmployerForm, setShowEmployerForm] = useState(false);
  const [editingEmployer, setEditingEmployer] = useState<Employer | null>(null);

  // Confirmation States
  const [duplicateWorkerConfirm, setDuplicateWorkerConfirm] = useState<{ worker: Omit<Worker, 'id' | 'status' | 'paymentStatus'>, message: string } | null>(null);
  const [duplicateEmployerConfirm, setDuplicateEmployerConfirm] = useState<{ employer: Employer, message: string } | null>(null);
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState<string[] | null>(null);

  // Station Name State (Persisted in LocalStorage)
  const [stationName, setStationName] = useState<string>(() => localStorage.getItem('stationName') || 'Unknown Station');

  // --- NOTIFICATION HANDLERS ---
  const handleNewNotification = async (type: AppNotification['type'], message: string, relatedId?: string) => {
      const newNotification: AppNotification = {
          id: Math.random().toString(36).substr(2, 9),
          type,
          message,
          timestamp: new Date().toLocaleString('lo-LA'),
          isRead: false,
          relatedId
      };
      try {
          await firebaseService.saveNotification(newNotification);
      } catch (error) {
          console.error("Failed to save notification:", error);
      }
  };

  const handleMarkAsRead = async (id: string) => {
      const notif = notifications.find(n => n.id === id);
      if (notif) {
          try {
              await firebaseService.saveNotification({ ...notif, isRead: true });
          } catch (error) {
              console.error("Failed to mark notification as read:", error);
          }
      }
  };

  const handleClearNotifications = async () => {
      try {
          await firebaseService.clearNotifications(notifications);
      } catch (error) {
          console.error("Failed to clear notifications:", error);
      }
  };

  const handleDeleteNotification = async (id: string) => {
      try {
          await firebaseService.deleteNotification(id);
      } catch (error) {
          console.error("Failed to delete notification:", error);
      }
  };

  // --- HANDLERS (Same as before) ---
  const handleExportData = async () => {
    try {
        const json = await dbService.exportDatabase();
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const date = new Date().toISOString().split('T')[0];
        a.download = `workpermit_db_backup_${date}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    } catch (e) {
        alert("Export Failed: " + e);
    }
  };

  const handleImportData = async (file: File) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
        const text = e.target?.result as string;
        if (!text) return;
        setIsInitializing(true);
        setIsImporting(true); // Set importing true
        
        try {
            // 1. Process and Import to Local DB (handles compression)
            const result = await dbService.importDatabase(text, true);
            
            if (!result.success) {
                throw new Error(result.message);
            }

            // 2. Load the processed data
            const data = await dbService.loadAll();
            
            // 3. SYNC TO FIRESTORE (Source of Truth)
            console.log("Syncing processed data to Firestore...");
            if (data.workers.length > 0) await firebaseService.bulkSaveWorkers(data.workers);
            if (data.employers.length > 0) await firebaseService.bulkSaveEmployers(data.employers);
            if (data.logs.length > 0) await firebaseService.bulkSaveLogs(data.logs);
            if (data.users.length > 0) await firebaseService.bulkSaveUsers(data.users);
            if (data.notifications && data.notifications.length > 0) await firebaseService.bulkSaveNotifications(data.notifications);
            if (data.settings) await firebaseService.saveSettings(data.settings);
            console.log("Successfully synced imported data to Firestore");

            // 4. Update UI
            setUsers(data.users);
            setWorkers(data.workers);
            setEmployers(data.employers);
            setPrintLogs(data.logs);
            setSystemSettings(data.settings || DEFAULT_SETTINGS);
            
            alert("ນຳເຂົ້າຂໍ້ມູນສຳເລັດ ແລະ ຊິງຄ໌ຂຶ້ນ Cloud ຮຽບຮ້ອຍແລ້ວ!");
        } catch (error) {
            console.error("Import process failed:", error);
            alert("ເກີດຂໍ້ຜິດພາດໃນການນຳເຂົ້າຂໍ້ມູນ: " + (error instanceof Error ? error.message : String(error)));
        }
        
        setIsInitializing(false);
        setIsImporting(false); // Set importing false
    };
    reader.readAsText(file);
  };

  const handleLogout = () => {
    fbLogout();
    setIsLoggedIn(false);
    setCurrentUser(null);
  };

  const handleSaveSettings = async (newSettings: SystemSettings) => {
      try {
          await firebaseService.saveSettings(newSettings);
          setSystemSettings(newSettings);
          handleNewNotification('SYSTEM', `ອັບເດດການຕັ້ງຄ່າລະບົບ ໂດຍ ${currentUser?.username || currentUser?.name}`);
          alert('ບັນທຶກການຕັ້ງຄ່າສຳເລັດ');
      } catch (error) {
          console.error("Failed to save settings:", error);
          alert("ບໍ່ສາມາດບັນທຶກການຕັ້ງຄ່າໄດ້.");
      }
  };

  const handleUpdateUserStatus = async (userId: string, status: User['status']) => {
    const user = users.find(u => u.id === userId);
    if (user) {
      try {
        await firebaseService.saveUser({ ...user, status });
      } catch (error) {
        console.error("Failed to update user status:", error);
        alert("ບໍ່ສາມາດອັບເດດສະຖານະຜູ້ໃຊ້ໄດ້.");
      }
    }
  };

  const handleEditUser = async (updatedUser: User) => {
    try {
      await firebaseService.saveUser(updatedUser);
    } catch (error) {
      console.error("Failed to edit user:", error);
      alert("ບໍ່ສາມາດແກ້ໄຂຜູ້ໃຊ້ໄດ້.");
    }
  };

  const handleDeleteUser = async (userId: string) => {
    // Check if current user has permission to delete
    const isAdminUser = currentUser?.role === 'Committee' || currentUser?.role === 'HeadOfSector' || currentUser?.email === 'sonata2bit@gmail.com';
    
    if (!isAdminUser) {
        alert("ທ່ານບໍ່ມີສິດໃນການລຶບຜູ້ໃຊ້. ກະລຸນາຕິດຕໍ່ຜູ້ເບິ່ງແຍງລະບົບ.");
        return;
    }

    try {
        await firebaseService.deleteUser(userId);
        handleNewNotification('DELETE', `ລຶບຜູ້ໃຊ້ລະບົບ ໂດຍ ${currentUser?.username || currentUser?.name}`, userId);
    } catch (error) {
        console.error("Failed to delete user:", error);
        alert("ບໍ່ສາມາດລຶບຜູ້ໃຊ້ໄດ້. ກະລຸນາກວດສອບສິດການເຂົ້າເຖິງ.");
    }
  };

  const handleDirectAddUser = async (newUser: User) => {
      try {
          console.log("Saving new user to Firestore:", newUser);
          await firebaseService.saveUser(newUser);
          handleNewNotification('UPDATE', `ເພີ່ມຜູ້ໃຊ້ລະບົບໃໝ່: ${newUser.name} ໂດຍ ${currentUser?.username || currentUser?.name}`, newUser.id);
          alert("ເພີ່ມຜູ້ໃຊ້ສຳເລັດແລ້ວ!");
      } catch (error) {
          console.error("Failed to add user:", error);
          alert("ບໍ່ສາມາດເພີ່ມຜູ້ໃຊ້ໄດ້: " + (error instanceof Error ? error.message : String(error)));
      }
  };

  const handleChangePassword = (userId: string, newPass: string) => {
      setUsers(prev => {
          const updated = prev.map(u => u.id === userId ? { ...u, password: newPass } : u);
          dbService.saveUsers(updated);
          return updated;
      });
      alert('ປ່ຽນລະຫັດຜ່ານສຳເລັດ');
  };

  const handleSaveWorker = async (workerData: Omit<Worker, 'id' | 'status' | 'paymentStatus'>) => {
    console.log("handleSaveWorker called with:", workerData);
    const newEmployerName = workerData.employer?.trim();

    try {
        console.log("Starting save process...");
        const employerPromises: Promise<any>[] = [];

        if (newEmployerName) {
            const existingEmployer = employers.find(e => e.companyName.toLowerCase() === newEmployerName.toLowerCase());

            // 1. Handle New Employer Creation
            if (!existingEmployer) {
                console.log("Creating new employer:", newEmployerName);
                const newEmployer: Employer = {
                    id: Math.random().toString(36).substr(2, 9),
                    companyName: newEmployerName,
                    registrationNumber: 'N/A',
                    address: workerData.workPlace || 'N/A',
                    contactPerson: 'N/A',
                    phoneNumber: 'N/A',
                    totalWorkers: 1,
                    status: 'Active'
                };
                employerPromises.push(firebaseService.saveEmployer(newEmployer));
            } 
            // 2. Handle Existing Employer Update
            else {
                console.log("Updating existing employer:", existingEmployer.companyName);
                let shouldIncrement = false;
                if (!editingWorker) {
                    shouldIncrement = true;
                } else if (editingWorker.employer !== newEmployerName) {
                    shouldIncrement = true;
                }

                if (shouldIncrement) {
                    employerPromises.push(firebaseService.saveEmployer({
                        ...existingEmployer,
                        totalWorkers: (existingEmployer.totalWorkers || 0) + 1
                    }));
                }
            }

            // 3. Handle Old Employer Decrement (if editing and changed)
            if (editingWorker && editingWorker.employer && editingWorker.employer !== newEmployerName) {
                console.log("Decrementing old employer:", editingWorker.employer);
                const oldEmployer = employers.find(e => e.companyName === editingWorker.employer);
                if (oldEmployer) {
                    employerPromises.push(firebaseService.saveEmployer({
                        ...oldEmployer,
                        totalWorkers: Math.max(0, (oldEmployer.totalWorkers || 0) - 1)
                    }));
                }
            }
        } else if (editingWorker && editingWorker.employer) {
            // Case: Worker removed employer
            console.log("Removing employer from worker:", editingWorker.employer);
            const oldEmployer = employers.find(e => e.companyName === editingWorker.employer);
            if (oldEmployer) {
                employerPromises.push(firebaseService.saveEmployer({
                    ...oldEmployer,
                    totalWorkers: Math.max(0, (oldEmployer.totalWorkers || 0) - 1)
                }));
            }
        }

        // Run employer updates in parallel with image compression
        console.log("Compressing worker images and updating employers...");
        const [compressedWorkerData] = await Promise.all([
            compressWorkerImages(workerData),
            ...employerPromises
        ]);
        console.log("Images compressed and employers updated.");

        if (editingWorker) {
            console.log("Updating existing worker:", editingWorker.id);
            // Check for duplicate passport if changed
            if (compressedWorkerData.passportNumber !== editingWorker.passportNumber) {
                const duplicate = workers.find(w => w.passportNumber === compressedWorkerData.passportNumber && w.id !== editingWorker.id);
                if (duplicate) {
                    alert(`ເລກໜັງສືຜ່ານແດນນີ້ມີໃນລະບົບແລ້ວ: ${duplicate.fullName} (Passport number already exists)`);
                    return;
                }
            }

            const updatedWorker: Worker = { 
                ...compressedWorkerData, 
                id: editingWorker.id, 
                status: editingWorker.status, 
                paymentStatus: editingWorker.paymentStatus, 
                paymentProofUrl: editingWorker.paymentProofUrl,
                // Preserve original registration info, or backfill if missing (legacy data)
                registeredBy: editingWorker.registeredBy || currentUser?.username || currentUser?.name || 'Unknown',
                registeredDate: editingWorker.registeredDate || new Date().toLocaleString('lo-LA'),
                // Update last modified info
                lastUpdatedBy: currentUser?.username || currentUser?.name || 'Unknown',
                lastUpdatedDate: new Date().toLocaleString('lo-LA'),
                // Preserve print info
                lastPrintedBy: editingWorker.lastPrintedBy,
                lastPrintedDate: editingWorker.lastPrintedDate
            };
            
            // Optimistic Update
            setWorkers(prev => prev.map(w => w.id === updatedWorker.id ? updatedWorker : w));
            setEditingWorker(null);
            setActiveTab(Tab.LIST);

            // Background Save
            firebaseService.saveWorker(updatedWorker).then(() => {
                console.log("Worker updated in background.");
            }).catch(err => {
                console.error("Background worker update failed:", err);
                // In a real app, we might want to notify the user or rollback
            });

            handleNewNotification('UPDATE', `ແກ້ໄຂຂໍ້ມູນແຮງງານ: ${updatedWorker.fullName} ໂດຍ ${currentUser?.username || currentUser?.name}`, updatedWorker.id);
            notifyAdmin('UPDATE', updatedWorker);
        } else {
            console.log("Saving new worker...");
            // Check for duplicate passport or name
            const duplicatePassport = workers.find(w => w.passportNumber === compressedWorkerData.passportNumber);
            const duplicateName = workers.find(w => w.fullName.toLowerCase() === compressedWorkerData.fullName.toLowerCase());
            
            if (duplicatePassport) {
                setDuplicateWorkerConfirm({ 
                    worker: compressedWorkerData, 
                    message: `⚠️ ພົບຂໍ້ມູນຊ້ຳຊ້ອນ!\nເລກໜັງສືຜ່ານແດນ "${compressedWorkerData.passportNumber}" ມີໃນລະບົບແລ້ວ: ${duplicatePassport.fullName}.\nທ່ານຍັງຕ້ອງການບັນທຶກຂໍ້ມູນນີ້ຢູ່ຫຼືບໍ່?` 
                });
                return;
            } else if (duplicateName) {
                setDuplicateWorkerConfirm({ 
                    worker: compressedWorkerData, 
                    message: `⚠️ ພົບຂໍ້ມູນຊ້ຳຊ້ອນ!\nຊື່ແຮງງານ "${compressedWorkerData.fullName}" ມີໃນລະບົບແລ້ວ.\nທ່ານຍັງຕ້ອງການບັນທຶກຂໍ້ມູນນີ້ຢູ່ຫຼືບໍ່?` 
                });
                return;
            }

            await finalizeSaveWorker(compressedWorkerData);
        }
        setActiveTab(Tab.LIST);
        console.log("Save process completed.");
    } catch (error) {
        console.error("Failed to save worker:", error);
        alert(`ບໍ່ສາມາດບັນທຶກຂໍ້ມູນໄດ້: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const finalizeSaveWorker = async (workerData: Omit<Worker, 'id' | 'status' | 'paymentStatus'>) => {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(100 + Math.random() * 900);
    const newId = `WP${timestamp}${random}`;
    
    const newWorker: Worker = { 
        ...workerData, 
        id: newId, 
        status: 'Active', 
        paymentStatus: 'Unpaid',
        registeredBy: currentUser?.username || currentUser?.name || 'Unknown',
        registeredDate: new Date().toLocaleString('lo-LA'),
        lastUpdatedBy: currentUser?.username || currentUser?.name || 'Unknown',
        lastUpdatedDate: new Date().toLocaleString('lo-LA')
    };
    
    // Optimistic Update
    setWorkers(prev => [newWorker, ...prev]);
    setActiveTab(Tab.LIST);

    // Background Save
    firebaseService.saveWorker(newWorker).then(() => {
        console.log("New worker saved in background.");
    }).catch(err => {
        console.error("Background worker save failed:", err);
    });

    handleNewNotification('UPDATE', `ລົງທະບຽນແຮງງານໃໝ່: ${newWorker.fullName} ໂດຍ ${currentUser?.username || currentUser?.name}`, newWorker.id);
    notifyAdmin('UPDATE', newWorker);
  };

  const handleStationNameChange = (name: string) => {
      setStationName(name);
      localStorage.setItem('stationName', name);
      handleNewNotification('SYSTEM', `ປ່ຽນຊື່ຈຸດບໍລິການເປັນ: ${name} ໂດຍ ${currentUser?.username}`);
  };

  const handleEditWorker = (worker: Worker) => {
    // Permission Check: Only Admin or the creator can edit
    const isAdmin = currentUser?.role === 'Committee' || currentUser?.role === 'HeadOfSector';
    const isCreator = worker.registeredBy === currentUser?.username || worker.registeredBy === currentUser?.name;
    
    if (!isAdmin && !isCreator) {
        alert("ທ່ານບໍ່ມີສິດໃນການແກ້ໄຂຂໍ້ມູນນີ້. ສາມາດແກ້ໄຂໄດ້ສະເພາະຂໍ້ມູນທີ່ທ່ານລົງທະບຽນເອງເທົ່ານັ້ນ.");
        return;
    }

    setEditingWorker(worker);
    setActiveTab(Tab.REGISTER);
  };

  const handleDeleteWorker = async (workerId: string) => {
    const worker = workers.find(w => w.id === workerId);
    
    if (worker) {
        // Permission Check: Only Admin or the creator can delete
        const isAdmin = currentUser?.role === 'Committee' || currentUser?.role === 'HeadOfSector';
        const isCreator = worker.registeredBy === currentUser?.username || worker.registeredBy === currentUser?.name;
        
        if (!isAdmin && !isCreator) {
            alert("ທ່ານບໍ່ມີສິດໃນການລຶບຂໍ້ມູນນີ້. ສາມາດລຶບໄດ້ສະເພາະຂໍ້ມູນທີ່ທ່ານລົງທະບຽນເອງເທົ່ານັ້ນ.");
            return;
        }

        try {
            // 1. Decrement Employer Count
            if (worker.employer) {
                console.log("Searching for employer:", worker.employer);
                const employer = employers.find(e => e.companyName.trim().toLowerCase() === worker.employer.trim().toLowerCase());
                console.log("Found employer:", employer);
                if (employer) {
                    await firebaseService.saveEmployer({
                        ...employer,
                        totalWorkers: Math.max(0, (employer.totalWorkers || 0) - 1)
                    });
                }
            }

            // 2. Remove Worker
            await firebaseService.deleteWorker(workerId);
            
            // 3. Notify
            handleNewNotification('DELETE', `ລຶບຂໍ້ມູນແຮງງານ: ${worker.fullName} ໂດຍ ${currentUser?.username || currentUser?.name}`, workerId);
        } catch (error) {
            console.error("Failed to delete worker:", error);
            alert("ບໍ່ສາມາດລຶບຂໍ້ມູນແຮງງານໄດ້.");
        }
    }
  };

  const handleBulkDeleteWorker = async (workerIds: string[]) => {
    setBulkDeleteConfirm(workerIds);
  };

  const executeBulkDelete = async () => {
    if (!bulkDeleteConfirm) return;
    const workerIds = bulkDeleteConfirm;
    
    try {
        let successCount = 0;
        for (const id of workerIds) {
            const worker = workers.find(w => w.id === id);
            if (worker) {
                // Permission Check
                const isAdmin = currentUser?.role === 'Committee' || currentUser?.role === 'HeadOfSector';
                const isCreator = worker.registeredBy === currentUser?.username || worker.registeredBy === currentUser?.name;
                
                if (isAdmin || isCreator) {
                    // Decrement Employer Count
                    if (worker.employer) {
                        const employer = employers.find(e => e.companyName.trim().toLowerCase() === worker.employer.trim().toLowerCase());
                        if (employer) {
                            await firebaseService.saveEmployer({
                                ...employer,
                                totalWorkers: Math.max(0, (employer.totalWorkers || 0) - 1)
                            });
                        }
                    }
                    await firebaseService.deleteWorker(id);
                    successCount++;
                }
            }
        }
        handleNewNotification('DELETE', `ລຶບຂໍ້ມູນແຮງງານຫຼາຍລາຍການ (${successCount} ຄົນ) ໂດຍ ${currentUser?.username || currentUser?.name}`, workerIds.join(','));
        alert(`ລຶບຂໍ້ມູນສຳເລັດ ${successCount} ລາຍການ`);
    } catch (error) {
        console.error("Failed bulk delete:", error);
        alert("ເກີດຂໍ້ຜິດພາດໃນການລຶບຂໍ້ມູນບາງລາຍການ.");
    } finally {
        setBulkDeleteConfirm(null);
    }
  };

  const handleRenewWorker = (worker: Worker) => {
      setSelectedWorkerForCard(null);
      setSelectedWorkerForPayment(worker);
  };

  const handlePrintWorkerList = (title: string, workers: Worker[]) => {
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
          <title>Worker List Report - ${title}</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <link href="https://fonts.googleapis.com/css2?family=Noto+Serif+Lao:wght@100;200;300;400;500;600;700;800;900&display=swap" rel="stylesheet">
          <style>
              @page { size: A4 landscape; margin: 10mm; }
              body { 
                font-family: 'Phetsarath OT', 'Saysettha OT', 'Noto Serif Lao', serif; 
                line-height: 1.4;
                color: #333;
                font-size: 11px;
              }
              table { width: 100%; border-collapse: collapse; margin-top: 20px; }
              th, td { border: 1px solid #ccc; padding: 6px; text-align: left; }
              th { background-color: #f3f4f6; font-weight: bold; text-transform: uppercase; }
              .report-header { text-align: center; margin-bottom: 20px; }
              .emblem { width: 60px; margin: 0 auto 5px; }
          </style>
      </head>
      <body class="p-5">
          <div class="report-header">
              <img src="${systemSettings?.nationalEmblemUrl || 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/46/Emblem_of_Laos.svg/250px-Emblem_of_Laos.svg.png'}" class="emblem" />
              <h1 class="text-lg font-bold uppercase">${systemSettings?.cardHeaderTitle || 'ສາທາລະນະລັດ ປະຊາທິປະໄຕ ປະຊາຊົນລາວ'}</h1>
              <p class="text-xs">${systemSettings?.cardHeaderSubtitle || 'Peace Independence Democracy Unity Prosperity'}</p>
              <div class="mt-4">
                <h2 class="text-xl font-bold">ລາຍຊື່ແຮງງານ: ${title}</h2>
                <p class="text-gray-600">ວັນທີພິມ: ${new Date().toLocaleString('lo-LA')} | ຈຳນວນທັງໝົດ: ${workers.length} ລາຍການ</p>
              </div>
          </div>

          <table>
              <thead>
                  <tr>
                      <th>ລຳດັບ</th>
                      <th>ຊື່ ແລະ ນາມສະກຸນ</th>
                      <th>ເພດ</th>
                      <th>ສັນຊາດ</th>
                      <th>ເລກພາສປອດ</th>
                      <th>ນາຍຈ້າງ</th>
                      <th>ສະຖານະ</th>
                      <th>ວັນໝົດອາຍຸ</th>
                  </tr>
              </thead>
              <tbody>
                  ${workers.map((w, i) => `
                      <tr>
                          <td>${i + 1}</td>
                          <td class="font-bold uppercase">${w.fullName}</td>
                          <td>${w.gender === 'Male' ? 'ຊາຍ' : 'ຍິງ'}</td>
                          <td>${w.nationality}</td>
                          <td>${w.passportNumber}</td>
                          <td>${w.employer}</td>
                          <td>${w.status}</td>
                          <td>${w.expiryDate}</td>
                      </tr>
                  `).join('')}
              </tbody>
          </table>

          <script>
              window.onload = function() {
                  setTimeout(function() {
                      window.print();
                  }, 1000);
              };
          </script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  const handlePrintReport = (worker: Worker) => {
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
                  }, 1000);
              };
          </script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  // Updated to support Action Type
  const handleRecordPrint = async (worker: Worker, cardSize: string, actionType: 'Print' | 'Reprint' = 'Print') => {
    const appliedOfficialFee = Number(worker.paidOfficialFee || OFFICIAL_FEE);
    const appliedServiceFee = Number(worker.paidServiceFee || SERVICE_FEE);
    
    // Check if a pending log for this worker and action already exists (to prevent duplicates from double-clicks)
    const existingPendingLog = printLogs.find(l => 
        l.workerId === worker.id && 
        l.action === actionType && 
        l.auditStatus === 'Pending'
    );

    const now = new Date();
    const printDate = now.toLocaleString('lo-LA');
    const createdAt = now.getTime();

    if (existingPendingLog) {
        // Update existing pending log instead of creating a new one
        try {
            await firebaseService.saveLog({
                ...existingPendingLog,
                printDate,
                createdAt,
                technicianName: currentUser?.name || 'Unknown',
                technicianRole: currentUser?.position || 'Unknown',
                stationName: stationName
            });
            return;
        } catch (error) {
            console.error("Failed to update existing log:", error);
        }
    }

    const newLog: PrintLog = {
        id: `LOG-${createdAt}-${Math.random().toString(36).substr(2, 5)}`,
        workerId: worker.id,
        workerName: worker.fullName,
        workerGender: worker.gender,
        workerNationality: worker.nationality,
        technicianName: currentUser?.name || 'Unknown',
        technicianRole: currentUser?.position || 'Unknown',
        stationName: stationName,
        printDate,
        createdAt,
        cardSize: cardSize,
        action: actionType,
        auditStatus: 'Pending',
        officialFee: appliedOfficialFee,
        serviceFee: appliedServiceFee,
        totalAmount: Number(appliedOfficialFee) + Number(appliedServiceFee)
    };

    try {
        await firebaseService.saveLog(newLog);

        // Update Worker with Last Printed By info
        await firebaseService.saveWorker({
            ...worker,
            lastPrintedBy: currentUser?.username || currentUser?.name || 'Unknown',
            lastPrintedDate: newLog.printDate
        });

        // Note: We removed manual setPrintLogs and setWorkers here 
        // because onSnapshot will handle the state update automatically.
        // This prevents "ghost" duplicates in the UI.

        handleNewNotification('PRINT', `ພິມບັດ (${actionType}) ໃຫ້ແກ່: ${worker.fullName} ໂດຍ ${currentUser?.username || currentUser?.name} ທີ່ ${stationName}`, newLog.id);
        notifyAdmin('PRINT', newLog);
    } catch (error) {
        console.error("Failed to record print:", error);
        alert("ບໍ່ສາມາດບັນທຶກປະຫວັດການພິມໄດ້: " + (error instanceof Error ? error.message : "Unknown error"));
    }
  };

  const handleVerifyLog = async (logId: string, status: 'Passed' | 'Rejected', note?: string) => {
      if (!currentUser || currentUser.role === 'Technician') {
          alert("ທ່ານບໍ່ມີສິດໃນການກວດສອບ (No Permission)");
          return;
      }
      const log = printLogs.find(l => l.id === logId);
      if (log) {
          try {
              await firebaseService.saveLog({ 
                  ...log, 
                  auditStatus: status,
                  auditNote: note 
              });
              // No manual state update needed, onSnapshot will handle it
          } catch (error) {
              console.error("Failed to verify log:", error);
              alert("ບໍ່ສາມາດຢືນຢັນປະຫວັດການພິມໄດ້: " + (error instanceof Error ? error.message : "Unknown error"));
          }
      }
  };

  const handleDeleteLog = async (logId: string) => {
      if (!currentUser || currentUser.role === 'Technician') {
          alert("ທ່ານບໍ່ມີສິດໃນການລຶບ (No Permission)");
          return;
      }
      try {
          await firebaseService.deleteLog(logId);
          handleNewNotification('DELETE', `ລຶບບັນທຶກການພິມ ໂດຍ ${currentUser?.username || currentUser?.name}`, logId);
          // No manual state update needed, onSnapshot will handle it
      } catch (error) {
          console.error("Failed to delete log:", error);
          alert("ບໍ່ສາມາດລຶບບັນທຶກການພິມໄດ້: " + (error instanceof Error ? error.message : "Unknown error"));
      }
  };

  const handleEditLog = async (updatedLog: PrintLog) => {
      if (!currentUser || currentUser.role === 'Technician') return;
      try {
          await firebaseService.saveLog(updatedLog);
      } catch (error) {
          console.error("Failed to edit log:", error);
          alert("ບໍ່ສາມາດແກ້ໄຂປະຫວັດການພິມໄດ້.");
      }
  };

  const handleConfirmPayment = async (proofUrl?: string, officialFee?: number, serviceFee?: number) => {
    if (!selectedWorkerForPayment) return;
    const isRenewal = selectedWorkerForPayment.status === 'Expired';
    let newStatus = selectedWorkerForPayment.status;
    let newIssueDate = selectedWorkerForPayment.issueDate;
    let newExpiryDate = selectedWorkerForPayment.expiryDate;
    if (isRenewal) {
        newStatus = 'Active';
        const today = new Date();
        newIssueDate = today.toISOString().split('T')[0];
        const expiry = new Date(today);
        expiry.setFullYear(today.getFullYear() + 1); 
        newExpiryDate = expiry.toISOString().split('T')[0];
    }
    const updatedWorker: Worker = { 
        ...selectedWorkerForPayment, 
        status: newStatus as 'Active' | 'Expired' | 'Pending',
        issueDate: newIssueDate,
        expiryDate: newExpiryDate,
        paymentStatus: 'Paid',
        paymentProofUrl: proofUrl,
        paidOfficialFee: officialFee,
        paidServiceFee: serviceFee
    };

    try {
        await firebaseService.saveWorker(updatedWorker);
        
        // Optimistic update for the workers list
        setWorkers(prev => prev.map(w => w.id === updatedWorker.id ? updatedWorker : w));
        
        // Update the selected worker state so the modal has the updated data
        setSelectedWorkerForPayment(updatedWorker);
    } catch (error) {
        console.error("Failed to confirm payment:", error);
        alert("ບໍ່ສາມາດຢືນຢັນການຊຳລະເງິນໄດ້.");
    }
  };

  const handleTryPrint = (worker: Worker) => {
    if (worker.status === 'Expired') {
        setSelectedWorkerForCard(worker);
    } else if (worker.paymentStatus === 'Paid') {
        setSelectedWorkerForCard(worker);
    } else {
        setSelectedWorkerForPayment(worker);
    }
  };

  const handleSaveEmployer = async (employerData: Employer) => {
    try {
        if (editingEmployer) {
            await firebaseService.saveEmployer(employerData);
            handleNewNotification('UPDATE', `ແກ້ໄຂຂໍ້ມູນບໍລິສັດ: ${employerData.companyName} ໂດຍ ${currentUser?.username || currentUser?.name}`, employerData.id);
        } else {
            // Check for duplicate employer
            const duplicate = employers.find(e => 
                (e.companyName.toLowerCase() === employerData.companyName.toLowerCase() || 
                (e.registrationNumber && e.registrationNumber === employerData.registrationNumber)) &&
                e.id !== employerData.id
            );
            
            if (duplicate) {
                setDuplicateEmployerConfirm({
                    employer: employerData,
                    message: `ພົບຂໍ້ມູນຊ້ຳຊ້ອນ! ບໍລິສັດ "${duplicate.companyName}" ມີໃນລະບົບແລ້ວ. ທ່ານຍັງຕ້ອງການເພີ່ມບໍລິສັດນີ້ຢູ່ຫຼືບໍ່?`
                });
                return;
            }

            await finalizeSaveEmployer(employerData);
        }
        setShowEmployerForm(false);
        setEditingEmployer(null);
        setActiveTab(Tab.EMPLOYERS);
    } catch (error) {
        console.error("Failed to save employer:", error);
        alert("ບໍ່ສາມາດບັນທຶກຂໍ້ມູນບໍລິສັດໄດ້.");
    }
  };

  const finalizeSaveEmployer = async (employerData: Employer) => {
    const newEmployer = { ...employerData, id: Math.random().toString(36).substr(2, 9), totalWorkers: 0, status: 'Active' as const };
    await firebaseService.saveEmployer(newEmployer);
    handleNewNotification('UPDATE', `ເພີ່ມບໍລິສັດໃໝ່: ${newEmployer.companyName} ໂດຍ ${currentUser?.username || currentUser?.name}`, newEmployer.id);
  };

  const handleDeleteEmployer = async (id: string) => {
      try {
          await firebaseService.deleteEmployer(id);
          handleNewNotification('DELETE', `ລຶບຂໍ້ມູນບໍລິສັດ ໂດຍ ${currentUser?.username || currentUser?.name}`, id);
      } catch (error) {
          console.error("Failed to delete employer:", error);
          alert("ບໍ່ສາມາດລຶບຂໍ້ມູນໄດ້. ກະລຸນາກວດສອບສິດການເຂົ້າເຖິງ.");
      }
  };

  const handleBulkPrintSuccess = (workerIds: string[]) => {
    workerIds.forEach(id => {
      const worker = workers.find(w => w.id === id);
      if (worker) {
        handleRecordPrint(worker, 'A4 - 4 Cards per Page (Bulk)', 'Print');
      }
    });
    setBulkWorkersForPrint(null);
  };

  // --- RENDER ---
  if (isInitializing) {
      return (
          <div className="flex flex-col items-center justify-center h-screen w-screen bg-slate-900 text-white">
              <Loader2 size={48} className="text-blue-500 animate-spin mb-4" />
              <p>ກຳລັງໂຫຼດລະບົບ...</p>
          </div>
      );
  }

  // --- THE RED BORDER CONTAINER WRAPPER ---
  return (
    <div className="w-full h-screen flex flex-col font-['Phetsarath_OT'] relative">
        
        {/* Main App Frame with Blue Border */}
        <div className="flex-1 bg-white overflow-hidden flex relative">
            
            {/* Conditional Rendering inside the frame */}
            {!isLoggedIn ? (
                // --- AUTH SCREENS ---
                <div className="w-full h-full overflow-y-auto bg-slate-50">
                    <Login />
                </div>
            ) : (
                // --- MAIN APP ---
                <>
                    {/* Sidebar - No longer fixed, now part of flex layout */}
                    <div className={`
                        ${mobileMenuOpen ? 'fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm' : 'hidden md:block'}
                        md:relative md:w-64 h-full shrink-0 transition-all duration-300
                    `} onClick={() => setMobileMenuOpen(false)}>
                        <div 
                            className={`h-full bg-slate-900 w-72 md:w-full transition-transform duration-300 shadow-2xl
                                ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
                            `} 
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex justify-end p-4 md:hidden">
                                <button 
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition"
                                >
                                    <X size={24} />
                                </button>
                            </div>
                           <Sidebar 
                                activeTab={activeTab} 
                                setActiveTab={(t) => { setActiveTab(t); setMobileMenuOpen(false); }} 
                                currentUser={currentUser!} 
                                onLogout={handleLogout}
                            />
                        </div>
                    </div>

                    {/* Content Area */}
                    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#F3F6F9]">
                        {/* Header */}
                        <header className="bg-white border-b border-gray-200 px-4 md:px-6 py-3 flex justify-between items-center shadow-sm shrink-0 no-print">
                            <div className="flex items-center gap-3 overflow-hidden">
                                <button className="md:hidden p-2 -ml-2 text-gray-600 hover:bg-gray-100 rounded-lg transition" onClick={() => setMobileMenuOpen(true)}>
                                    <Menu size={24} />
                                </button>
                                <div className="flex flex-col overflow-hidden">
                                    <h1 className="text-base md:text-xl font-bold text-gray-800 flex items-center gap-2 truncate">
                                         {/* Dynamic Header Titles */}
                                        {activeTab === Tab.DASHBOARD && 'ພາບລວມລະບົບ (Dashboard)'}
                                        {activeTab === Tab.EMPLOYERS && 'ຄຸ້ມຄອງຫົວໜ່ວຍ (Unit Management)'}
                                        {activeTab === Tab.REGISTER && (editingWorker ? 'ແກ້ໄຂຂໍ້ມູນ (Edit Worker)' : 'ລົງທະບຽນ (Registration)')}
                                        {activeTab === Tab.LIST && 'ຈັດການຂໍ້ມູນ (Management)'}
                                        {activeTab === Tab.REPORTS && 'ລາຍງານສະຖິຕິ (Reports)'}
                                        {activeTab === Tab.LOGS && 'ບັນທຶກ ແລະ ການຕິດຕາມ (Audit Logs)'}
                                        {activeTab === Tab.USERS && 'ຄຸ້ມຄອງຜູ້ໃຊ້ (Users)'}
                                        {activeTab === Tab.SETTINGS && 'ຕັ້ງຄ່າລະບົບ (System Settings)'}
                                    </h1>
                                    {currentUser?.role !== 'Technician' && activeTab === Tab.LOGS && (
                                        <span className="text-[9px] md:text-[10px] text-emerald-600 font-bold flex items-center gap-1 bg-emerald-50 px-2 rounded-full w-fit truncate">
                                            <Shield size={10} /> MONITORING MODE
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center gap-2 md:gap-4">
                                <NotificationCenter 
                                    notifications={notifications}
                                    onMarkAsRead={handleMarkAsRead}
                                    onClearAll={handleClearNotifications}
                                    onDelete={handleDeleteNotification}
                                    currentUser={currentUser}
                                />
                                <div className="hidden sm:flex flex-col items-end">
                                    <span className="text-sm font-bold text-gray-900">{currentUser?.name}</span>
                                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${currentUser?.role === 'Technician' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'}`}>
                                        {currentUser?.position}
                                    </span>
                                </div>
                                <div className="w-8 h-8 md:w-10 md:h-10 rounded-full border-2 border-gray-100 shadow-sm overflow-hidden flex-shrink-0">
                                    <img src={currentUser?.avatar} alt="Profile" className="w-full h-full object-cover" />
                                </div>
                            </div>
                        </header>

                        {/* Scrollable Content */}
                        <div className={`flex-1 overflow-y-auto scroll-smooth ${activeTab === Tab.REGISTER ? 'p-2 md:p-4' : 'p-4'}`}>
                            {activeTab === Tab.DASHBOARD && <Dashboard workers={workers} logs={printLogs} onPrintWorkerList={handlePrintWorkerList} />}
                            
                            {activeTab === Tab.EMPLOYERS && (
                                <EmployerList 
                                    employers={employers} 
                                    onAdd={() => { setEditingEmployer(null); setShowEmployerForm(true); }}
                                    onEdit={(e) => { setEditingEmployer(e); setShowEmployerForm(true); }}
                                    onDelete={handleDeleteEmployer}
                                />
                            )}

                            {activeTab === Tab.REGISTER && (
                                <WorkerForm 
                                    initialData={editingWorker}
                                    onSubmit={handleSaveWorker} 
                                    onCancel={() => { setEditingWorker(null); setActiveTab(Tab.DASHBOARD); }} 
                                    employers={employers} 
                                />
                            )}
                            
                            {activeTab === Tab.LIST && (
                                <WorkerList 
                                    workers={workers} 
                                    printLogs={printLogs}
                                    currentUser={currentUser!}
                                    onViewCard={handleTryPrint} 
                                    onEdit={handleEditWorker}
                                    onDelete={handleDeleteWorker}
                                    onPrintReport={handlePrintReport}
                                    onBulkPrint={setBulkWorkersForPrint}
                                    onBulkDelete={handleBulkDeleteWorker}
                                />
                            )}

                            {activeTab === Tab.REPORTS && (
                                <Reports 
                                  workers={workers} 
                                  employers={employers} 
                                  systemSettings={systemSettings} 
                                  printLogs={printLogs}
                                />
                            )}

                            {activeTab === Tab.LOGS && (
                              <PrintLogs 
                                logs={printLogs} 
                                currentUser={currentUser!} 
                                onVerify={handleVerifyLog}
                                onDelete={handleDeleteLog}
                                onEdit={handleEditLog}
                                systemSettings={systemSettings} 
                              />
                            )}

                            {activeTab === Tab.USERS && currentUser?.role === 'Committee' && (
                              <UserManagement 
                                users={users} 
                                onUpdateStatus={handleUpdateUserStatus} 
                                onEditUser={handleEditUser}
                                onDeleteUser={handleDeleteUser}
                                onAddUser={handleDirectAddUser}
                                onChangePassword={handleChangePassword}
                              />
                            )}

                            {activeTab === Tab.SETTINGS && (
                              <Settings 
                                settings={systemSettings}
                                onSave={handleSaveSettings}
                                onExport={handleExportData}
                                onImport={handleImportData}
                                stationName={stationName}
                                onStationNameChange={handleStationNameChange}
                              />
                            )}
                            
                            <div className="h-10"></div> {/* Bottom spacer */}
                        </div>
                    </div>
                </>
            )}
            
            {/* Modals placed outside overflow areas but inside frame */}
            {selectedWorkerForCard && (
                <CardPreview 
                    worker={selectedWorkerForCard} 
                    onClose={() => setSelectedWorkerForCard(null)} 
                    onRecordPrint={handleRecordPrint}
                    onRenew={handleRenewWorker}
                    onPrintReport={handlePrintReport}
                    systemSettings={systemSettings}
                    printLogs={printLogs}
                />
            )}

            {bulkWorkersForPrint && (
                <BulkCardPrint
                    workers={bulkWorkersForPrint}
                    settings={systemSettings}
                    currentUser={currentUser}
                    onClose={() => setBulkWorkersForPrint(null)}
                    onPrintSuccess={handleBulkPrintSuccess}
                />
            )}

            {selectedWorkerForPayment && (
                <PaymentModal 
                    worker={selectedWorkerForPayment}
                    currentUser={currentUser}
                    onClose={() => setSelectedWorkerForPayment(null)}
                    onConfirm={handleConfirmPayment}
                    onPrintCard={(worker) => {
                        setSelectedWorkerForPayment(null);
                        setSelectedWorkerForCard(worker);
                    }}
                />
            )}

            {showEmployerForm && (
                <EmployerForm
                    initialData={editingEmployer}
                    onSubmit={handleSaveEmployer}
                    onCancel={() => { setShowEmployerForm(false); setEditingEmployer(null); }}
                />
            )}

            {/* Confirmation Modals */}
            <ConfirmModal
                isOpen={!!duplicateWorkerConfirm}
                title="ພົບຂໍ້ມູນຊ້ຳຊ້ອນ"
                message={duplicateWorkerConfirm?.message || ''}
                onConfirm={async () => {
                    if (duplicateWorkerConfirm) {
                        await finalizeSaveWorker(duplicateWorkerConfirm.worker);
                        setDuplicateWorkerConfirm(null);
                        setActiveTab(Tab.LIST);
                    }
                }}
                onCancel={() => setDuplicateWorkerConfirm(null)}
            />

            <ConfirmModal
                isOpen={!!duplicateEmployerConfirm}
                title="ພົບຂໍ້ມູນຊ້ຳຊ້ອນ"
                message={duplicateEmployerConfirm?.message || ''}
                onConfirm={async () => {
                    if (duplicateEmployerConfirm) {
                        await finalizeSaveEmployer(duplicateEmployerConfirm.employer);
                        setDuplicateEmployerConfirm(null);
                        setShowEmployerForm(false);
                        setEditingEmployer(null);
                        setActiveTab(Tab.EMPLOYERS);
                    }
                }}
                onCancel={() => setDuplicateEmployerConfirm(null)}
            />

            <ConfirmModal
                isOpen={!!bulkDeleteConfirm}
                title="ຢືນຢັນການລຶບຫຼາຍລາຍການ"
                message={`ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບແຮງງານທັງໝົດ ${bulkDeleteConfirm?.length || 0} ຄົນທີ່ເລືອກໄວ້?\nການກະທຳນີ້ບໍ່ສາມາດຍົກເລີກໄດ້.`}
                confirmText="ຢືນຢັນລຶບທັງໝົດ"
                type="danger"
                onConfirm={executeBulkDelete}
                onCancel={() => setBulkDeleteConfirm(null)}
            />
        </div>
    </div>
  );
};

export default App;