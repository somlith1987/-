import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot, 
  query, 
  orderBy,
  getDocFromServer
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Worker, Employer, PrintLog, User, SystemSettings, AppNotification } from '../types';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Helper to remove undefined values before saving to Firestore
export const stripUndefined = (obj: any): any => {
  if (obj === null || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(stripUndefined);
  return Object.fromEntries(
    Object.entries(obj)
      .filter(([_, v]) => v !== undefined)
      .map(([k, v]) => [k, stripUndefined(v)])
  );
};

export const firebaseService = {
  // Test Connection
  async testConnection() {
    if (!auth.currentUser) return;
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error("Please check your Firebase configuration.");
      }
    }
  },

  // --- WORKERS ---
  subscribeWorkers(callback: (workers: Worker[]) => void) {
    const q = query(collection(db, 'workers'), orderBy('fullName'));
    return onSnapshot(q, (snapshot) => {
      const workers = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Worker));
      callback(workers);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'workers');
    });
  },

  async saveWorker(worker: Worker) {
    try {
      const docRef = doc(db, 'workers', worker.id);
      await setDoc(docRef, stripUndefined(worker));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `workers/${worker.id}`);
    }
  },

  async deleteWorker(workerId: string) {
    try {
      await deleteDoc(doc(db, 'workers', workerId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `workers/${workerId}`);
    }
  },

  async deleteEmployer(employerId: string) {
    try {
      await deleteDoc(doc(db, 'employers', employerId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `employers/${employerId}`);
    }
  },

  // --- EMPLOYERS ---
  subscribeEmployers(callback: (employers: Employer[]) => void) {
    const q = query(collection(db, 'employers'), orderBy('companyName'));
    return onSnapshot(q, (snapshot) => {
      const employers = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Employer));
      callback(employers);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'employers');
    });
  },

  async saveEmployer(employer: Employer) {
    try {
      const docRef = doc(db, 'employers', employer.id);
      await setDoc(docRef, stripUndefined(employer));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `employers/${employer.id}`);
    }
  },

  // --- PRINT LOGS ---
  subscribeLogs(callback: (logs: PrintLog[]) => void) {
    const q = query(collection(db, 'printLogs'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      const logs = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as PrintLog));
      callback(logs);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'printLogs');
    });
  },

  async saveLog(log: PrintLog) {
    try {
      const docRef = doc(db, 'printLogs', log.id);
      await setDoc(docRef, stripUndefined(log));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `printLogs/${log.id}`);
    }
  },

  async deleteLog(logId: string) {
    try {
      await deleteDoc(doc(db, 'printLogs', logId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `printLogs/${logId}`);
    }
  },

  // --- USERS ---
  subscribeUsers(callback: (users: User[]) => void) {
    const q = query(collection(db, 'users'), orderBy('name'));
    return onSnapshot(q, (snapshot) => {
      const users = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as User));
      callback(users);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'users');
    });
  },

  async saveUser(user: User) {
    try {
      const docRef = doc(db, 'users', user.id);
      await setDoc(docRef, stripUndefined(user));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.id}`);
    }
  },

  async getUser(userId: string): Promise<User | null> {
    try {
      const docRef = doc(db, 'users', userId);
      const docSnap = await getDoc(docRef);
      return docSnap.exists() ? (docSnap.data() as User) : null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${userId}`);
      return null;
    }
  },

  async deleteUser(userId: string) {
    try {
      await deleteDoc(doc(db, 'users', userId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${userId}`);
    }
  },

  // --- SETTINGS ---
  subscribeSettings(callback: (settings: SystemSettings) => void) {
    return onSnapshot(doc(db, 'systemSettings', 'global'), (snapshot) => {
      if (snapshot.exists()) {
        callback(snapshot.data() as SystemSettings);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'systemSettings/global');
    });
  },

  async saveSettings(settings: SystemSettings) {
    try {
      await setDoc(doc(db, 'systemSettings', 'global'), stripUndefined(settings));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'systemSettings/global');
    }
  },

  // --- NOTIFICATIONS ---
  subscribeNotifications(callback: (notifications: AppNotification[]) => void) {
    const q = query(collection(db, 'notifications'), orderBy('timestamp', 'desc'));
    return onSnapshot(q, (snapshot) => {
      const notifications = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as AppNotification));
      callback(notifications);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'notifications');
    });
  },

  async saveNotification(notification: AppNotification) {
    try {
      const docRef = doc(db, 'notifications', notification.id);
      await setDoc(docRef, stripUndefined(notification));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `notifications/${notification.id}`);
    }
  },

  async deleteNotification(id: string) {
    try {
      await deleteDoc(doc(db, 'notifications', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `notifications/${id}`);
    }
  },

  async clearNotifications(notifications: AppNotification[]) {
    const promises = notifications.map(n => this.deleteNotification(n.id));
    await Promise.all(promises);
  },

  // --- BULK OPERATIONS (For Import/Restore) ---
  async bulkSaveWorkers(workers: Worker[]) {
    const promises = workers.map(worker => this.saveWorker(worker));
    await Promise.all(promises);
  },

  async bulkSaveEmployers(employers: Employer[]) {
    const promises = employers.map(emp => this.saveEmployer(emp));
    await Promise.all(promises);
  },

  async bulkSaveLogs(logs: PrintLog[]) {
    const promises = logs.map(log => this.saveLog(log));
    await Promise.all(promises);
  },

  async bulkSaveUsers(users: User[]) {
    const promises = users.map(user => this.saveUser(user));
    await Promise.all(promises);
  },

  async bulkSaveNotifications(notifications: AppNotification[]) {
    const promises = notifications.map(n => this.saveNotification(n));
    await Promise.all(promises);
  }
};
