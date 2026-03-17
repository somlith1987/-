import { get, set, del, entries } from 'idb-keyval';
import { Worker, Employer, PrintLog, User, SystemSettings, AppNotification } from '../types';
import { compressWorkerImages } from '../utils/imageUtils';

// Database Keys
const KEYS = {
  WORKERS: 'permits_workers',
  EMPLOYERS: 'permits_employers',
  USERS: 'permits_users',
  LOGS: 'permits_logs',
  SETTINGS: 'permits_settings',
  NOTIFICATIONS: 'permits_notifications'
};

export interface FullDatabaseBackup {
  version: string;
  timestamp: string;
  workers: Worker[];
  employers: Employer[];
  users: User[];
  logs: PrintLog[];
  settings: SystemSettings;
  notifications?: AppNotification[];
}

export const dbService = {
  // --- LOAD DATA ---
  async loadAll() {
    try {
      const [workers, employers, users, logs, settings, notifications] = await Promise.all([
        get<Worker[]>(KEYS.WORKERS),
        get<Employer[]>(KEYS.EMPLOYERS),
        get<User[]>(KEYS.USERS),
        get<PrintLog[]>(KEYS.LOGS),
        get<SystemSettings>(KEYS.SETTINGS),
        get<AppNotification[]>(KEYS.NOTIFICATIONS)
      ]);

      return {
        workers: workers || [],
        employers: employers || [],
        users: users || [],
        logs: logs || [],
        settings: settings || null,
        notifications: notifications || []
      };
    } catch (error) {
      console.error("Failed to load data from IndexedDB", error);
      return { workers: [], employers: [], users: [], logs: [], settings: null, notifications: [] };
    }
  },

  // --- SAVE DATA (Individual collections) ---
  async saveWorkers(workers: Worker[]) {
    await set(KEYS.WORKERS, workers);
  },

  async saveEmployers(employers: Employer[]) {
    await set(KEYS.EMPLOYERS, employers);
  },

  async saveUsers(users: User[]) {
    await set(KEYS.USERS, users);
  },

  async saveLogs(logs: PrintLog[]) {
    await set(KEYS.LOGS, logs);
  },

  async saveSettings(settings: SystemSettings) {
    await set(KEYS.SETTINGS, settings);
  },

  // --- AUTO BACKUP (File System Access API) ---
  async setupAutoBackupFolder(): Promise<boolean> {
    try {
      if (!('showDirectoryPicker' in window)) {
        alert("ບຣາວເຊີຂອງທ່ານບໍ່ຮອງຮັບການເລືອກໂຟນເດີ. ລະບົບຈະປ່ຽນເປັນການດາວໂຫລດໄຟລ໌ສຳຮອງອັດຕະໂນມັດມື້ລະ 1 ຄັ້ງແທນ (Your browser doesn't support folder selection. System will fallback to auto-downloading a backup file once a day).");
        return true; // Return true to enable the fallback mode
      }

      // Check if running in iframe (AI Studio Preview)
      if (window.self !== window.top) {
        alert("⚠️ ແຈ້ງເຕືອນ: ທ່ານກຳລັງເປີດໃຊ້ງານຜ່ານໜ້າຈໍ Preview.\n\nລະບົບຄວາມປອດໄພຂອງບຣາວເຊີບໍ່ອະນຸຍາດໃຫ້ເລືອກໂຟນເດີໃນໂໝດນີ້.\n\n👉 ກະລຸນາກົດປຸ່ມ 'Open in New Tab' (ໄອຄອນລູກສອນອອກນອກ ຢູ່ມຸມຂວາເທິງຂອງໜ້າຈໍ) ເພື່ອເປີດແອັບເຕັມຈໍ ແລ້ວຈຶ່ງຈະສາມາດເລືອກໂຟນເດີໄດ້.");
        return false;
      }

      const dirHandle = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
      await set('backup_dir_handle', dirHandle);
      return true;
    } catch (e: any) {
      console.error("Failed to setup auto backup folder", e);
      if (e.name === 'AbortError') {
        return false; // User cancelled
      }
      if (e.name === 'SecurityError') {
        alert("ບຣາວເຊີບໍ່ອະນຸຍາດໃຫ້ເຂົ້າເຖິງໂຟນເດີ. ກະລຸນາເປີດແອັບໃນແຖບໃໝ່ (New Tab) ຫຼື ກວດສອບການຕັ້ງຄ່າບຣາວເຊີ.");
        return false;
      }
      alert("ເກີດຂໍ້ຜິດພາດໃນການເລືອກໂຟນເດີ: " + e.message);
      return false;
    }
  },

  async performAutoBackup(isManual: boolean = false): Promise<boolean> {
    try {
      if (!('showDirectoryPicker' in window)) {
        // Fallback: Auto-download a file if directory picker is not supported
        // We only want to do this once a day to avoid spamming downloads, unless manual
        const lastDownload = localStorage.getItem('lastAutoDownloadDate');
        const today = new Date().toISOString().split('T')[0];
        if (isManual || lastDownload !== today) {
            const backupData = await this.exportDatabase();
            const blob = new Blob([backupData], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `workpermit_autobackup_${today}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            localStorage.setItem('lastAutoDownloadDate', today);
            console.log(`Auto backup downloaded: workpermit_autobackup_${today}.json`);
            return true;
        }
        return false;
      }

      const dirHandle = await get('backup_dir_handle');
      if (!dirHandle) return false;

      // Check and request permission if needed
      if ((await dirHandle.queryPermission({ mode: 'readwrite' })) !== 'granted') {
        if (isManual) {
            if ((await dirHandle.requestPermission({ mode: 'readwrite' })) !== 'granted') {
                console.warn("Auto backup permission denied by user.");
                return false;
            }
        } else {
            // We cannot request permission without a user gesture, so this will fail if called automatically
            if (!sessionStorage.getItem('autoBackupWarned')) {
                console.warn("Auto backup permission denied. User needs to grant permission.");
                alert("ລະບົບສຳຮອງຂໍ້ມູນອັດຕະໂນມັດຕ້ອງການຮັບອະນຸຍາດເຂົ້າເຖິງໂຟນເດີ. ກະລຸນາໄປທີ່ການຕັ້ງຄ່າແລ້ວກົດ 'ທົດສອບສຳຮອງຂໍ້ມູນ' ເພື່ອອະນຸຍາດ. (Auto backup needs folder permission. Please go to Settings and click 'Test Backup' to grant it.)");
                sessionStorage.setItem('autoBackupWarned', 'true');
            }
            return false;
        }
      }

      const backupData = await this.exportDatabase();
      const date = new Date().toISOString().split('T')[0];
      const time = new Date().toTimeString().split(' ')[0].replace(/:/g, '-');
      const fileName = `workpermit_autobackup_${date}_${time}.json`;
      
      const fileHandle = await dirHandle.getFileHandle(fileName, { create: true });
      const writable = await fileHandle.createWritable();
      await writable.write(backupData);
      await writable.close();
      
      console.log(`Auto backup successful: ${fileName}`);
      return true;
    } catch (e) {
      console.error("Auto backup failed", e);
      return false;
    }
  },

  // --- EXPORT DATABASE (Backup) ---
  async exportDatabase(): Promise<string> {
    const data = await this.loadAll();
    const backup: FullDatabaseBackup = {
      version: '1.0',
      timestamp: new Date().toISOString(),
      workers: data.workers,
      employers: data.employers,
      users: data.users,
      logs: data.logs,
      settings: data.settings || {} as SystemSettings,
      notifications: data.notifications
    };
    return JSON.stringify(backup);
  },

  // --- IMPORT DATABASE (Restore/Merge) ---
  async importDatabase(jsonString: string, overwrite: boolean = false): Promise<{ success: boolean, message: string, details?: any }> {
    try {
      const backup: FullDatabaseBackup = JSON.parse(jsonString);
      const current = await this.loadAll();

      // Compress worker images to prevent Firestore size limits
      if (backup.workers && backup.workers.length > 0) {
        backup.workers = await Promise.all(backup.workers.map(w => compressWorkerImages(w)));
      }

      const mergeCollection = <T extends { id: string }>(currentItems: T[], newItems: T[]) => {
        const stats = { added: 0, updated: 0, skipped: 0 };
        const map = new Map(currentItems.map(i => [i.id, i]));
        const toWrite: T[] = [];
        
        newItems.forEach(item => {
            if (map.has(item.id)) {
                if (overwrite) {
                    map.set(item.id, item);
                    stats.updated++;
                } else {
                    stats.skipped++;
                }
            } else {
                map.set(item.id, item);
                stats.added++;
            }
        });
        
        return { merged: Array.from(map.values()), stats };
      };

      const workersMerge = mergeCollection(current.workers, backup.workers || []);
      const employersMerge = mergeCollection(current.employers, backup.employers || []);
      const logsMerge = mergeCollection(current.logs, backup.logs || []);
      const usersMerge = mergeCollection(current.users, backup.users || []);
      const notificationsMerge = mergeCollection(current.notifications, backup.notifications || []);
      const mergedSettings = (overwrite && backup.settings) ? backup.settings : (current.settings || backup.settings);

      // Save everything back
      await Promise.all([
        set(KEYS.WORKERS, workersMerge.merged),
        set(KEYS.EMPLOYERS, employersMerge.merged),
        set(KEYS.LOGS, logsMerge.merged),
        set(KEYS.USERS, usersMerge.merged),
        set(KEYS.SETTINGS, mergedSettings),
        set(KEYS.NOTIFICATIONS, notificationsMerge.merged)
      ]);

      return {
        success: true,
        message: "Import completed",
        details: {
            workers: workersMerge.stats,
            employers: employersMerge.stats,
            logs: logsMerge.stats,
            users: usersMerge.stats,
            notifications: notificationsMerge.stats
        }
      };
    } catch (error) {
      console.error("Import failed:", error);
      return { success: false, message: error instanceof Error ? error.message : "Unknown error" };
    }
  }
};