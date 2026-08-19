import { collection, doc, getDocs, getDoc, setDoc, query, where, updateDoc, onSnapshot } from 'firebase/firestore';
import { db, auth } from './firebase';
import { Service, User, Appointment, AppointmentStatus } from '../types';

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
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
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
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Initial services to seed if empty
export const INITIAL_SERVICES: Omit<Service, 'id' | 'createdAt'>[] = [
  { name: 'Comprehensive Eye Exam', durationMinutes: 60, price: 500, description: 'Complete eye health assessment including vision testing, eye pressure measurement, and disease screening.' },
  { name: 'Eyeglass Fitting', durationMinutes: 45, price: 500, description: 'Expert fitting and selection of premium eyewear.' },
  { name: 'Contact Lens Consultation', durationMinutes: 30, price: 500, description: 'Professional guidance on contact lens options and fitting.' },
  { name: 'Vision Screening', durationMinutes: 30, price: 500, description: 'Quick vision assessment for busy schedules.' },
  { name: 'Pediatric Eye Exam', durationMinutes: 45, price: 500, description: 'Specialized eye exams for children with early detection.' },
];

export async function seedServicesIfNeeded() {
  try {
    const servicesRef = collection(db, 'services');
    const snapshot = await getDocs(servicesRef);
    if (snapshot.empty) {
      const promises = INITIAL_SERVICES.map((s, index) => {
        const id = `s${index + 1}`;
        return setDoc(doc(db, 'services', id), { ...s, createdAt: Date.now() });
      });
      await Promise.all(promises);
    }
  } catch (error) {
    console.warn("Notice: Seed services attempt finished", error);
  }
}

export async function getServices(): Promise<Service[]> {
  try {
    const snapshot = await getDocs(collection(db, 'services'));
    if (snapshot.empty) {
      await seedServicesIfNeeded();
      const freshSnapshot = await getDocs(collection(db, 'services'));
      if (!freshSnapshot.empty) {
        return freshSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Service));
      }
      return INITIAL_SERVICES.map((s, index) => ({ id: `s${index + 1}`, ...s } as Service));
    }
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Service));
  } catch (error) {
    console.warn("Could not fetch remote services, returning initial services", error);
    return INITIAL_SERVICES.map((s, index) => ({ id: `s${index + 1}`, ...s } as Service));
  }
}

export async function getUsers(): Promise<User[]> {
  try {
    const snapshot = await getDocs(collection(db, 'users'));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
  } catch (error) {
    console.warn("Notice: Fetching users", error);
    return [];
  }
}

export async function getAppointments(): Promise<Appointment[]> {
  const localApts: Appointment[] = [];
  try {
    const raw = localStorage.getItem('sv_optical_appointments_local');
    if (raw) {
      localApts.push(...JSON.parse(raw));
    }
  } catch (e) {}

  try {
    const snapshot = await getDocs(collection(db, 'appointments'));
    const remoteApts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Appointment));
    
    // Merge remote and local without duplicates
    const map = new Map<string, Appointment>();
    localApts.forEach(a => map.set(a.id, a));
    remoteApts.forEach(a => map.set(a.id, a));
    
    return Array.from(map.values()).sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    console.warn("Notice: Fetching appointments from Firestore", error);
    return localApts.sort((a, b) => b.createdAt - a.createdAt);
  }
}

export function subscribeToAppointments(callback: (appointments: Appointment[]) => void): () => void {
  try {
    const q = collection(db, 'appointments');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const remoteApts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Appointment));
      
      const localApts: Appointment[] = [];
      try {
        const raw = localStorage.getItem('sv_optical_appointments_local');
        if (raw) {
          localApts.push(...JSON.parse(raw));
        }
      } catch (e) {}

      const map = new Map<string, Appointment>();
      localApts.forEach(a => map.set(a.id, a));
      remoteApts.forEach(a => map.set(a.id, a));
      
      const sorted = Array.from(map.values()).sort((a, b) => b.createdAt - a.createdAt);
      callback(sorted);
    }, (error) => {
      console.warn("Real-time appointments listener notice:", error);
    });
    return unsubscribe;
  } catch (error) {
    console.warn("Could not setup real-time listener:", error);
    return () => {};
  }
}

export function subscribeToPatientAppointments(patientId: string, callback: (appointments: Appointment[]) => void): () => void {
  return subscribeToAppointments((all) => {
    callback(all.filter(a => a.patientId === patientId));
  });
}

export async function getAppointmentsByPatient(patientId: string): Promise<Appointment[]> {
  const all = await getAppointments();
  return all.filter(a => a.patientId === patientId).sort((a, b) => b.createdAt - a.createdAt);
}

export async function addAppointment(appointment: Omit<Appointment, 'id' | 'createdAt' | 'status'>): Promise<Appointment> {
  const timestamp = Date.now();
  const id = `APT-${Math.floor(Math.random() * 90000) + 10000}`;
  const newAppointment: Appointment = {
    ...appointment,
    id,
    status: 'Pending' as AppointmentStatus,
    createdAt: timestamp,
  };

  // Cache locally first for instant responsiveness
  try {
    const existingRaw = localStorage.getItem('sv_optical_appointments_local');
    const existingList: Appointment[] = existingRaw ? JSON.parse(existingRaw) : [];
    existingList.unshift(newAppointment);
    localStorage.setItem('sv_optical_appointments_local', JSON.stringify(existingList));
  } catch (e) {}

  try {
    await setDoc(doc(db, 'appointments', id), {
      patientId: newAppointment.patientId,
      serviceId: newAppointment.serviceId,
      date: newAppointment.date,
      time: newAppointment.time,
      status: newAppointment.status,
      additionalNotes: newAppointment.additionalNotes || '',
      createdAt: newAppointment.createdAt
    });
  } catch (error) {
    console.warn("Notice: Firestore remote appointment sync notice", error);
  }

  return newAppointment;
}

export async function updateAppointmentStatus(id: string, status: AppointmentStatus): Promise<void> {
  // Update local cache
  try {
    const existingRaw = localStorage.getItem('sv_optical_appointments_local');
    if (existingRaw) {
      const existingList: Appointment[] = JSON.parse(existingRaw);
      const updated = existingList.map(a => a.id === id ? { ...a, status } : a);
      localStorage.setItem('sv_optical_appointments_local', JSON.stringify(updated));
    }
  } catch (e) {}

  try {
    await updateDoc(doc(db, 'appointments', id), { status });
  } catch (error) {
    console.warn("Notice: update appointment status Firestore", error);
  }
}
