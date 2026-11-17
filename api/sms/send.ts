// Vercel serverless version of POST /api/sms/send (same behavior as server.ts).
// Set IPROG_SMS_API_TOKEN in Vercel -> Project Settings -> Environment Variables.
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const { recipient, message, scheduledAt } = req.body || {};
    if (!recipient || !message) {
      return res.status(400).json({ error: 'Missing recipient or message parameters.' });
    }

    let phone = String(recipient).replace(/[^\d]/g, '');
    if (phone.startsWith('63')) phone = '0' + phone.slice(2);
    if (phone.length === 10 && phone.startsWith('9')) phone = '0' + phone;
    if (!/^09\d{9}$/.test(phone)) {
      return res.status(400).json({ error: 'Invalid Philippine mobile number.' });
    }

    const apiToken = process.env.IPROG_SMS_API_TOKEN;
    if (!apiToken) {
      return res.status(500).json({ error: 'SMS service is not configured (missing token).' });
    }

    const endpoint = scheduledAt
      ? 'https://www.iprogsms.com/api/v1/message-reminders'
      : 'https://www.iprogsms.com/api/v1/sms_messages';
    const payload: Record<string, string> = { api_token: apiToken, phone_number: phone, message };
    if (scheduledAt) payload.scheduled_at = scheduledAt;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return res.status(response.status).json({ error: 'Failed to send SMS', details: data });
    }
    return res.status(200).json({ success: true, data });
  } catch (error: any) {
    return res.status(500).json({ error: 'Internal server error', message: error.message });
  }
}