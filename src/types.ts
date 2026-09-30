export type Role = 'patient' | 'staff' | 'admin';

export interface User {
  id: string;
  role: Role;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address?: string;
  dob?: string;
  createdAt?: number;
  password?: string; // For mock login purposes only
  isArchived?: boolean;
}

export interface Service {
  id: string;
  name: string;
  durationMinutes: number;
  price: number;
  description: string;
}

export type AppointmentStatus = 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';

export interface Appointment {
  id: string;
  patientId: string;
  serviceId: string;
  date: string; // YYYY-MM-DD format
  time: string; // HH:MM AM/PM format
  status: AppointmentStatus;
  additionalNotes?: string;
  createdAt: number;
  isArchived?: boolean;
}
