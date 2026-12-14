import { doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';

/** Send SMS via the backend endpoint (with optional scheduling) */
export async function sendSms(recipient: string, message: string, scheduledAt?: string): Promise<boolean> {
  if (!recipient) {
    console.warn('[SMS] No recipient phone number provided');
    return false;
  }
  try {
    const res = await fetch('/api/sms/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipient, message, scheduledAt })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error('[SMS] Send failed with status', res.status, data);
      return false;
    }
    console.log('[SMS] Successfully sent/scheduled to', recipient, data);
    return true;
  } catch (e) {
    console.error('[SMS] Request error:', e);
    return false;
  }
}

/** Looks up the patient phone from directPhone, Firestore, or localStorage, then sends SMS */
export async function notifyPatient(patientId: string, message: string, scheduledAt?: string, directPhone?: string): Promise<void> {
  try {
    let phone: string | undefined = directPhone;

    // 1. Check directPhone if provided
    if (phone) {
      console.log(`[SMS] Using direct phone ${phone} for patient ${patientId}`);
      await sendSms(phone, message, scheduledAt);
      return;
    }

    // 2. Check active session user
    if (!phone) {
      try {
        const raw = localStorage.getItem('sv_optical_session_user');
        if (raw) {
          const s = JSON.parse(raw);
          if (s && s.id === patientId && s.phone) phone = s.phone;
          else if (s && s.phone) phone = s.phone; // fallback to active session phone
        }
      } catch (e) {}
    }

    // 3. Check localStorage cached users
    if (!phone) {
      try {
        const raw = localStorage.getItem('sv_optical_users_local');
        if (raw) {
          const list = JSON.parse(raw);
          const found = list.find((u: any) => u.id === patientId);
          if (found && found.phone) phone = found.phone;
        }
      } catch (e) {}
    }

    // 4. Check Firestore user profile
    if (!phone) {
      try {
        const snap = await getDoc(doc(db, 'users', patientId));
        if (snap.exists() && snap.data().phone) {
          phone = snap.data().phone;
        }
      } catch (err) {
        console.warn('[SMS] Firestore user lookup failed', err);
      }
    }

    if (phone) {
      console.log(`[SMS] Sending notification to ${phone} for patient ${patientId}`);
      await sendSms(phone, message, scheduledAt);
    } else {
      console.warn(`[SMS] Could not find phone number for patient ${patientId}`);
    }
  } catch (e) {
    console.error('[SMS] notifyPatient error:', e);
  }
}
