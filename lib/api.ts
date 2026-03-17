import { api } from './axios';
import type { 
  LoginResponse,
  Clinic,
  User,
  Appointment,
  QueueEntry,
  DoctorQueueItem
} from './types';

// Auth
export const login = (data: any) => api.post<LoginResponse>('/auth/login', data);

// Admin
export const getClinicInfo = () => api.get<Clinic>('/admin/clinic');
export const getUsers = () => api.get<User[]>('/admin/users');
export const createUser = (data: any) => api.post('/admin/users', data);

// Patient
export const bookAppointment = (data: any) => api.post<Appointment>('/appointments', data);
export const getMyAppointments = () => api.get<Appointment[]>('/appointments/my');
export const getAppointmentDetails = (id: number) => api.get(`/appointments/${id}`);
export const getMyPrescriptions = () => api.get<any[]>('/prescriptions/my');
export const getMyReports = () => api.get<any[]>('/reports/my');

// Receptionist
export const getQueue = (date: string) => api.get<QueueEntry[]>(`/queue?date=${date}`);
export const updateQueueStatus = (id: number, status: string) => api.patch(`/queue/${id}`, { status });

// Doctor
export const getDoctorQueue = () => api.get<DoctorQueueItem[]>('/doctor/queue');
export const addPrescription = (appointmentId: number, data: any) => api.post(`/prescriptions/${appointmentId}`, data);
export const addReport = (appointmentId: number, data: any) => api.post(`/reports/${appointmentId}`, data);
