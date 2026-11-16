import { doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';

/** Fire-and-forget SMS via the server proxy. Never throws. */
export async function sendSms(recipient: string, message: string): Promise<void> {
  if (!recipient) return;
  try {
    const res = await fetch('/api/sms/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipient, message })
    });
    if (!res.ok) console.warn('SMS not sent:', res.status, await res.text());
  } catch (e) {
    console.warn('SMS request failed', e);
  }
}

/** Looks up the patient's phone number and a service name, then sends the SMS. */
export async function notifyPatient(patientId: string, message: string): Promise<void> {
  try {
    const snap = await getDoc(doc(db, 'users', patientId));
    const phone = snap.exists() ? (snap.data().phone as string | undefined) : undefined;
    if (phone) await sendSms(phone, message);
  } catch (e) {
    console.warn('notifyPatient failed', e);
  }
}
