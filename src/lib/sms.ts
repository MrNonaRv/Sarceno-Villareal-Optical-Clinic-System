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

/** Looks up the patient phone from Firestore or localStorage, then sends SMS (with optional scheduling) */
export async function notifyPatient(patientId: string, message: string, scheduledAt?: string): Promise<void> {
  try {
    let phone: string | undefined;

    // Check Firestore user profile
    try {
      const snap = await getDoc(doc(db, 'users', patientId));
      if (snap.exists() && snap.data().phone) {
        phone = snap.data().phone;
      }
    } catch (err) {
      console.warn('[SMS] Firestore user lookup failed, falling back to local cache', err);
    }

    // Fallback: check localStorage cached users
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

    // Fallback: check active session user if same ID
    if (!phone) {
      try {
        const raw = localStorage.getItem('sv_optical_session_user');
        if (raw) {
          const s = JSON.parse(raw);
          if (s && s.id === patientId && s.phone) phone = s.phone;
        }
      } catch (e) {}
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
