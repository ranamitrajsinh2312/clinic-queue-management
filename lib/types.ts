export interface User {
  id: number;
  name: string;
  email: string;
  role: 'patient' | 'doctor' | 'receptionist' | 'admin';
  clinicId: number;
  clinicName: string;
  clinicCode: string;
  phone?: string;
  createdAt?: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface Clinic {
  id?: number;
  name: string;
  code: string;
  userCount: number;
  appointmentCount: number;
  queueCount: number;
  createdAt?: string;
}

export interface Appointment {
  id: number;
  appointmentDate: string;
  timeSlot: string;
  status: 'scheduled' | 'queued' | 'in-progress' | 'in_progress' | 'done' | 'cancelled';
  patientId: number;
  clinicId: number;
  createdAt: string;
  queueEntry?: QueueEntry;
  prescription?: Prescription;
  report?: Report;
}

export interface QueueEntry {
  id: number;
  tokenNumber: number;
  status: 'waiting' | 'queued' | 'in-progress' | 'in_progress' | 'done' | 'skipped';
  queueDate: string;
  appointmentId: number;
  appointment?: {
    patient: {
      name: string;
      phone: string;
    };
  };
}

export interface DoctorQueueItem {
  id: number;
  tokenNumber: number;
  status: string;
  patientName: string;
  patientId: number;
  appointmentId: number;
}

export interface PrescriptionMedicine {
  name: string;
  dosage: string;
  duration: string;
}

export interface Prescription {
  medicines: PrescriptionMedicine[];
  notes?: string;
}

export interface Report {
  diagnosis: string;
  testRecommended?: string;
  remarks?: string;
}
