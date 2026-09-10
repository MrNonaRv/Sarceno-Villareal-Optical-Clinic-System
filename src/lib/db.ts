import { collection, doc, getDocs, getDoc, setDoc, query, where, updateDoc, deleteDoc, onSnapshot } from 'firebase/firestore';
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
    
    return Array.from(map.values()).filter(a => !a.isArchived).sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    console.warn("Notice: Fetching appointments from Firestore", error);
    return localApts.filter(a => !a.isArchived).sort((a, b) => b.createdAt - a.createdAt);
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
      
      const sorted = Array.from(map.values()).filter(a => !a.isArchived).sort((a, b) => b.createdAt - a.createdAt);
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

export const DAILY_CAPACITY_LIMIT = 6;

export const STANDARD_TIME_SLOTS = [
  "09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", 
  "11:00 AM", "11:30 AM", "01:00 PM", "01:30 PM", 
  "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM", "04:00 PM"
];

export function getActiveAppointmentsForDate(appointments: Appointment[], date: string): Appointment[] {
  return appointments.filter(a => a.date === date && a.status !== 'Cancelled');
}

export function getBookedTimeSlotsForDate(appointments: Appointment[], date: string): string[] {
  const active = getActiveAppointmentsForDate(appointments, date);
  return active.map(a => a.time);
}

export function getDateAvailability(appointments: Appointment[], date: string) {
  const active = getActiveAppointmentsForDate(appointments, date);
  const bookedCount = active.length;
  const remainingSlots = Math.max(0, DAILY_CAPACITY_LIMIT - bookedCount);
  const isFullyBooked = bookedCount >= DAILY_CAPACITY_LIMIT;
  const bookedSlots = active.map(a => a.time);
  
  return {
    bookedCount,
    maxCapacity: DAILY_CAPACITY_LIMIT,
    remainingSlots,
    isFullyBooked,
    hasSlots: remainingSlots > 0,
    bookedSlots
  };
}

export async function getAppointmentsByPatient(patientId: string): Promise<Appointment[]> {
  const all = await getAppointments();
  return all.filter(a => a.patientId === patientId).sort((a, b) => b.createdAt - a.createdAt);
}

export async function addAppointment(appointment: Omit<Appointment, 'id' | 'createdAt' | 'status'>): Promise<Appointment> {
  // Validation: Check current appointments for capacity & time slot conflicts
  const currentAppointments = await getAppointments();
  const activeOnDate = getActiveAppointmentsForDate(currentAppointments, appointment.date);

  // 1. Strict daily capacity limit check (maximum 6 clients per day)
  if (activeOnDate.length >= DAILY_CAPACITY_LIMIT) {
    throw new Error(`Date ${appointment.date} is fully booked (daily capacity of ${DAILY_CAPACITY_LIMIT} clients reached). Please select another date.`);
  }

  // 2. Prevent double booking on the same time slot
  const isSlotTaken = activeOnDate.some(
    a => a.time.trim().toLowerCase() === appointment.time.trim().toLowerCase()
  );
  if (isSlotTaken) {
    throw new Error(`The ${appointment.time} time slot on ${appointment.date} has already been booked. Please choose another time slot.`);
  }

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
    
    // Attempt to send a booking confirmation SMS
    const userDoc = await getDoc(doc(db, 'users', newAppointment.patientId));
    if (userDoc.exists()) {
      const user = userDoc.data() as User;
      if (user.phone) {
        const message = `Booking pending for ${newAppointment.date} at ${newAppointment.time}.`;
        fetch('/api/sms/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ recipient: user.phone, message })
        }).catch(e => console.warn("SMS sending failed:", e));
      }
    }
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

  // Send SMS Notification for specific status changes
  try {
    if (status === 'Confirmed' || status === 'Cancelled') {
      const aptDoc = await getDoc(doc(db, 'appointments', id));
      if (aptDoc.exists()) {
        const apt = aptDoc.data() as Appointment;
        const userDoc = await getDoc(doc(db, 'users', apt.patientId));
        if (userDoc.exists()) {
          const user = userDoc.data() as User;
          if (user.phone) {
            const message = status === 'Confirmed' 
              ? `Booking confirmed for ${apt.date} at ${apt.time}.`
              : `Booking cancelled for ${apt.date} at ${apt.time}.`;
             
            fetch('/api/sms/send', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ recipient: user.phone, message })
            }).catch(e => console.warn("SMS sending failed:", e));
          }
        }
      }
    }
  } catch (e) {
    console.warn("Could not send SMS notification:", e);
  }

  try {
    await updateDoc(doc(db, 'appointments', id), { status });
  } catch (error) {
    console.warn("Notice: update appointment status Firestore", error);
  }
}

export async function rescheduleAppointment(id: string, newDate: string, newTime: string): Promise<void> {
  // Update local cache
  try {
    const existingRaw = localStorage.getItem('sv_optical_appointments_local');
    if (existingRaw) {
      const existingList: Appointment[] = JSON.parse(existingRaw);
      const updated = existingList.map(a => a.id === id ? { ...a, date: newDate, time: newTime } : a);
      localStorage.setItem('sv_optical_appointments_local', JSON.stringify(updated));
    }
  } catch (e) {}

  // Send SMS Notification for rescheduling
  try {
    const aptDoc = await getDoc(doc(db, 'appointments', id));
    if (aptDoc.exists()) {
      const apt = aptDoc.data() as Appointment;
      const userDoc = await getDoc(doc(db, 'users', apt.patientId));
      if (userDoc.exists()) {
        const user = userDoc.data() as User;
        if (user.phone) {
          const message = `Booking rescheduled for ${newDate} at ${newTime}.`;
          fetch('/api/sms/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ recipient: user.phone, message })
          }).catch(e => console.warn("SMS sending failed:", e));
        }
      }
    }
  } catch (e) {
    console.warn("Could not send SMS notification:", e);
  }

  try {
    await updateDoc(doc(db, 'appointments', id), { date: newDate, time: newTime });
  } catch (error) {
    console.warn("Notice: reschedule appointment Firestore", error);
  }
}

export async function archiveAppointment(id: string): Promise<void> {
  // Update local cache first
  try {
    const existingRaw = localStorage.getItem('sv_optical_appointments_local');
    if (existingRaw) {
      const existingList: Appointment[] = JSON.parse(existingRaw);
      const updated = existingList.map(a => a.id === id ? { ...a, isArchived: true } : a);
      localStorage.setItem('sv_optical_appointments_local', JSON.stringify(updated));
    }
  } catch (e) {
    console.warn("Notice: local storage appointment archiving", e);
  }

  try {
    await updateDoc(doc(db, 'appointments', id), { isArchived: true });
  } catch (error) {
    console.warn("Notice: archive appointment Firestore notice", error);
  }
}

export async function archiveCompletedAppointments(ids: string[]): Promise<void> {
  const promises = ids.map(id => archiveAppointment(id));
  await Promise.all(promises);
}

export async function clearAllUserData(): Promise<void> {
  const collections = ['appointments', 'users'];
  for (const colName of collections) {
    const colRef = collection(db, colName);
    const snapshot = await getDocs(colRef);
    const promises = snapshot.docs.map(doc => deleteDoc(doc.ref));
    await Promise.all(promises);
  }
}
