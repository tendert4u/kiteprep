// Email delivery via Resend (https://resend.com): one HTTPS call, no SDK needed.
//   RESEND_API_KEY   re_…            (from the Resend dashboard)
//   EMAIL_FROM       "Studywise <reports@your-domain>"   (a sender on a domain verified in Resend)
// Without a key, emails are not sent and the report is marked "email not configured" (it is still on the dashboard).
const API = () => process.env.RESEND_API_BASE || 'https://api.resend.com';
export const emailEnabled = () => !!process.env.RESEND_API_KEY;
export async function sendEmail({ to, subject, html, text }) {
  if (!emailEnabled()) return { sent: false, reason: 'not-configured' };
  const r = await fetch(API() + '/emails', { method: 'POST', headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM || 'Studywise <reports@studywise.app>', to: [to], subject, html, text }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return { sent: false, reason: j.message || `HTTP ${r.status}` };
  return { sent: true, id: j.id };
}
