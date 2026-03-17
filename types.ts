
export interface Worker {
  id: string;
  fullName: string;
  gender: 'Male' | 'Female';
  passportNumber: string;
  nationality: string;
  dateOfBirth: string;
  birthProvince: string; // New Field
  occupation: string; // New Field
  employer: string;
  position: string;
  workPlace: string;
  district: string;
  issueDate: string;
  expiryDate: string;
  photoUrl: string;
  // Assets are now managed globally via SystemSettings, keeping these optional for legacy or specific overrides if needed
  nationalEmblemUrl?: string;
  watermarkUrl?: string;
  signatureUrl?: string;
  status: 'Active' | 'Expired' | 'Pending';
  paymentStatus: 'Paid' | 'Unpaid';
  paymentProofUrl?: string; // New field for payment slip/QR
  
  // New fields for variable fees
  paidOfficialFee?: number;
  paidServiceFee?: number;

  // New fields for Lessor (Landlord) Information
  lessorName?: string;
  lessorPhone?: string;

  // New fields for tracking print history on the worker record
  lastPrintedBy?: string;
  lastPrintedDate?: string;

  // New fields for tracking registration history
  registeredBy?: string;
  registeredDate?: string;

  // New fields for tracking update history
  lastUpdatedBy?: string;
  lastUpdatedDate?: string;
}

export interface Employer {
  id: string;
  companyName: string;
  registrationNumber: string;
  address: string;
  contactPerson: string;
  phoneNumber: string;
  totalWorkers: number;
  status: 'Active' | 'Inactive';
}

export interface PrintLog {
  id: string;
  workerId: string;
  workerName: string;
  workerGender: 'Male' | 'Female';
  workerNationality: string;
  technicianName: string;
  technicianRole: string;
  stationName?: string; // New field for tracking physical machine/station
  printDate: string;
  cardSize: string;
  action: 'Print' | 'Download' | 'Reprint'; // Added Reprint
  // Updated Audit Statuses
  auditStatus: 'Pending' | 'Passed' | 'Rejected';
  auditNote?: string; // Reason for rejection or note
  createdAt: number; // Timestamp for reliable sorting
  // Financials
  officialFee: number;
  serviceFee: number;
  totalAmount: number;
}

export interface AppNotification {
  id: string;
  type: 'PRINT' | 'UPDATE' | 'DELETE' | 'SYSTEM';
  message: string;
  timestamp: string;
  isRead: boolean;
  relatedId?: string; // ID of the log or worker
}

export interface SystemSettings {
  nationalEmblemUrl: string;
  watermarkUrl: string;
  signatureUrl: string;
  cardHeaderTitle: string;
  cardHeaderSubtitle: string;
  autoBackupEnabled?: boolean;
}

export enum Tab {
  DASHBOARD = 'DASHBOARD',
  REGISTER = 'REGISTER',
  LIST = 'LIST',
  EMPLOYERS = 'EMPLOYERS',
  REPORTS = 'REPORTS', // New Tab for Detailed Reporting
  LOGS = 'LOGS',
  USERS = 'USERS',
  SETTINGS = 'SETTINGS', 
}

export interface User {
  id: string;
  username: string;
  email?: string; // Added for Firebase Auth
  password?: string;
  name: string;
  role: 'Technician' | 'HeadOfSector' | 'Committee';
  position: string;
  avatar?: string;
  status: 'Active' | 'Pending' | 'Disabled';
}

export interface ExtractedPassportData {
  fullName?: string;
  passportNumber?: string;
  nationality?: string;
  dateOfBirth?: string;
  birthProvince?: string; // New Field from AI
  gender?: 'Male' | 'Female';
  faceBoundingBox?: {
    ymin: number;
    xmin: number;
    ymax: number;
    xmax: number;
  };
}