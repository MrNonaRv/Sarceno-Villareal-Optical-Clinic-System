import { collection, doc, getDocs, getDoc, setDoc, query, where, updateDoc, onSnapshot } from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';
import { db, auth } from './firebase';
import { Service, User, Appointment, AppointmentStatus } from '../types';
import { notifyPatient } from './sms';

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
  { name: 'Eyeglass Fitting and Consultation', durationMinutes: 45, price: 500, description: 'Expert fitting and selection of premium eyewear.' },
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

export async function getUsers(includeArchived = true): Promise<User[]> {
  const localUsers: User[] = [];
  try {
    const raw = localStorage.getItem('sv_optical_users_local');
    if (raw) {
      localUsers.push(...JSON.parse(raw));
    }
  } catch (e) {}

  // Extract users from session user or local appointments
  try {
    const sessionRaw = localStorage.getItem('sv_optical_session_user');
    if (sessionRaw) {
      const sessionUser = JSON.parse(sessionRaw);
      if (sessionUser && sessionUser.id && !localUsers.some(u => u.id === sessionUser.id)) {
        localUsers.push(sessionUser);
      }
    }
  } catch (e) {}

  try {
    const rawApts = localStorage.getItem('sv_optical_appointments_local');
    if (rawApts) {
      const apts: Appointment[] = JSON.parse(rawApts);
      apts.forEach(a => {
        if (a.patientId && !localUsers.some(u => u.id === a.patientId)) {
          localUsers.push({
            id: a.patientId,
            role: 'patient',
            firstName: a.patientId.replace(/^usr_/, '').split('_')[0] || 'Patient',
            lastName: '',
            email: `${a.patientId}@example.com`,
            phone: '',
            createdAt: a.createdAt || Date.now()
          });
        }
      });
    }
  } catch (e) {}

  try {
    const snapshot = await getDocs(collection(db, 'users'));
    const remoteUsers = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
    
    const map = new Map<string, User>();
    localUsers.forEach(u => map.set(u.id, u));
    remoteUsers.forEach(u => map.set(u.id, u));
    
    const all = Array.from(map.values());
    try {
      localStorage.setItem('sv_optical_users_local', JSON.stringify(all));
    } catch (e) {}

    return includeArchived ? all : all.filter(u => !u.isArchived);
  } catch (error) {
    console.warn("Notice: Fetching users from Firestore failed, using local users cache", error);
    const all = localUsers;
    return includeArchived ? all : all.filter(u => !u.isArchived);
  }
}

async function syncLocalAppointmentsToRemote() {
  // If Firestore is working, do not blindly overwrite remote changes with stale local snapshots
  return;
  try {
    const raw = localStorage.getItem('sv_optical_appointments_local');
    if (!raw) return;
    const localApts: Appointment[] = JSON.parse(raw);
    for (const apt of localApts) {
      try {
        await setDoc(doc(db, 'appointments', apt.id), {
          patientId: apt.patientId,
          serviceId: apt.serviceId,
          date: apt.date,
          time: apt.time,
          status: apt.status,
          additionalNotes: apt.additionalNotes || '',
          createdAt: apt.createdAt,
          isArchived: !!apt.isArchived
        }, { merge: true });
      } catch (e) {}
    }
  } catch (e) {}
}

export async function getAppointments(includeArchived = false): Promise<Appointment[]> {
  const localApts: Appointment[] = [];
  try {
    const raw = localStorage.getItem('sv_optical_appointments_local');
    if (raw) {
      localApts.push(...JSON.parse(raw));
    }
  } catch (e) {}

  // Trigger background sync of local appointments to remote
  syncLocalAppointmentsToRemote();

  try {
    const snapshot = await getDocs(collection(db, 'appointments'));
    const remoteApts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Appointment));
    
    // Merge remote and local without duplicates
    const map = new Map<string, Appointment>();
    // Local cache fills offline gaps, but remote Firestore is truth
    localApts.forEach(a => map.set(a.id, a));
    remoteApts.forEach(a => map.set(a.id, a));
    try { localStorage.setItem('sv_optical_appointments_local', JSON.stringify(Array.from(map.values()))); } catch (e) {}
    
    const all = Array.from(map.values()).sort((a, b) => b.createdAt - a.createdAt);
    return includeArchived ? all : all.filter(a => !a.isArchived);
  } catch (error) {
    console.warn("Notice: Fetching appointments from Firestore", error);
    const all = localApts.sort((a, b) => b.createdAt - a.createdAt);
    return includeArchived ? all : all.filter(a => !a.isArchived);
  }
}

export async function getAllAppointments(): Promise<Appointment[]> {
  return getAppointments(true);
}

export async function getArchivedAppointments(): Promise<Appointment[]> {
  const all = await getAppointments(true);
  return all.filter(a => !!a.isArchived);
}

export function subscribeToAppointments(
  callback: (appointments: Appointment[]) => void,
  options?: { includeArchived?: boolean }
): () => void {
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
      try { localStorage.setItem('sv_optical_appointments_local', JSON.stringify(Array.from(map.values()))); } catch (e) {}
      
      const all = Array.from(map.values()).sort((a, b) => b.createdAt - a.createdAt);
      callback(options?.includeArchived ? all : all.filter(a => !a.isArchived));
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
    if (!auth.currentUser) {
      await signInAnonymously(auth);
    }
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
    console.warn("Firestore Error (local-only fallback): ", error);
  }

  return newAppointment;
}

export async function updateAppointmentStatus(id: string, status: AppointmentStatus): Promise<void> {
  let patientId = '';
  let appointmentDate = '';
  let appointmentTime = '';
  let serviceId = '';

  // 1. Update local cache immediately
  try {
    const existingRaw = localStorage.getItem('sv_optical_appointments_local');
    if (existingRaw) {
      const existingList: Appointment[] = JSON.parse(existingRaw);
      const updated = existingList.map(a => {
        if (a.id === id) {
          patientId = a.patientId;
          appointmentDate = a.date;
          appointmentTime = a.time;
          serviceId = a.serviceId;
          return { ...a, status };
        }
        return a;
      });
      localStorage.setItem('sv_optical_appointments_local', JSON.stringify(updated));
    }
  } catch (e) {
    console.warn("Could not update local storage appointments", e);
  }

  // 2. Try to get details from Firestore if not found in local cache
  if (!patientId || !serviceId) {
    try {
      const s = await getDoc(doc(db, 'appointments', id));
      if (s.exists()) {
        const a = s.data() as Appointment;
        patientId = a.patientId;
        appointmentDate = a.date;
        appointmentTime = a.time;
        serviceId = a.serviceId;
      }
    } catch (e) {}
  }

  // 3. Send SMS notification
  if (patientId && (status === 'Confirmed' || status === 'Cancelled' || status === 'Completed')) {
    let serviceName = 'Eye Care Service';
    let patientFirstName = 'Valued Patient';
    try {
      const svcs = await getServices();
      const usrs = await getUsers();
      const foundSvc = svcs.find(s => s.id === serviceId);
      if (foundSvc) serviceName = foundSvc.name;
      const foundUsr = usrs.find(u => u.id === patientId);
      if (foundUsr && foundUsr.firstName) patientFirstName = foundUsr.firstName;
    } catch (e) {}

    let msg = '';
    if (status === 'Confirmed') {
      msg = 
        `APPOINTMENT APPROVED: Sarceno-Villareal Optical Clinic Inc.\n\n` +
        `Hello ${patientFirstName},\n` +
        `Good news! Your booking for ${serviceName} on ${appointmentDate} at ${appointmentTime} has been APPROVED.\n\n` +
        `Booking Details:\n` +
        `Date: ${appointmentDate}\n` +
        `Time: ${appointmentTime}\n` +
        `Service: ${serviceName}\n` +
        `Staff: Dr. Sarceno / Villareal\n\n` +
        `Service Location:\nPoblacion, Tabuc, Mambusao, Capiz Philippines\n\n` +
        `If you need further assistance, please contact us on 09171234567.\n` +
        `See you at the clinic!\n` +
        `Sarceno-Villareal Optical Clinic Inc`;
    } else if (status === 'Cancelled') {
      msg = 
        `APPOINTMENT CANCELLED: Sarceno-Villareal Optical Clinic Inc.\n\n` +
        `Hello ${patientFirstName},\n` +
        `Your appointment for ${serviceName} originally scheduled on ${appointmentDate} at ${appointmentTime} has been officially CANCELLED.\n\n` +
        `If this was a mistake or you wish to reschedule, you can rebook anytime via our online portal or contact us on 09171234567.\n\n` +
        `Sarceno-Villareal Optical Clinic Inc`;
    } else if (status === 'Completed') {
      msg = 
        `ITEM READY / COMPLETED: Sarceno-Villareal Optical Clinic Inc.\n\n` +
        `Hello ${patientFirstName},\n` +
        `We are pleased to inform you that your visit and item (${serviceName}) on ${appointmentDate} is marked as COMPLETED and ready!\n\n` +
        `Thank you for choosing Sarceno-Villareal Optical Clinic Inc. Please contact us on 09171234567 for any inquiries.`;
    }
    
    // Asynchronously notify patient without blocking UI
    notifyPatient(patientId, msg).catch(err => console.error("[SMS Notification error]:", err));
  }

  // 4. Update Firestore
  try {
    await updateDoc(doc(db, 'appointments', id), { status });
    console.log(`[Firestore] Successfully updated appointment ${id} to ${status}`);
  } catch (error) {
    console.error("Failed to update status in Firestore:", error);
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${id}`);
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

  // SMS Notification for rescheduling
  getDoc(doc(db, 'appointments', id)).then(s => {
    if (s.exists()) notifyPatient((s.data() as Appointment).patientId, `Sarceno-Villareal Optical Clinic: Your appointment was rescheduled to ${newDate} at ${newTime}.`);
  }).catch(() => {});

  try {
    await updateDoc(doc(db, 'appointments', id), { date: newDate, time: newTime });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${id}`);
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

export async function restoreAppointment(id: string): Promise<void> {
  try {
    const existingRaw = localStorage.getItem('sv_optical_appointments_local');
    if (existingRaw) {
      const existingList: Appointment[] = JSON.parse(existingRaw);
      const updated = existingList.map(a => a.id === id ? { ...a, isArchived: false } : a);
      localStorage.setItem('sv_optical_appointments_local', JSON.stringify(updated));
    }
  } catch (e) {
    console.warn("Notice: local storage appointment restoring", e);
  }

  try {
    await updateDoc(doc(db, 'appointments', id), { isArchived: false });
  } catch (error) {
    console.warn("Notice: restore appointment Firestore notice", error);
  }
}

export const unarchiveAppointment = restoreAppointment;

export async function archiveUser(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', id), { isArchived: true });
  } catch (error) {
    console.warn("Notice: archive user Firestore notice", error);
  }
}

export async function restoreUser(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', id), { isArchived: false });
  } catch (error) {
    console.warn("Notice: restore user Firestore notice", error);
  }
}

export const unarchiveUser = restoreUser;
