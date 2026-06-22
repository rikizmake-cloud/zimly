import { Resend } from 'resend'
import { format } from 'date-fns'
import { he } from 'date-fns/locale'

const resend = new Resend(process.env.RESEND_API_KEY)
const FROM = process.env.RESEND_FROM_EMAIL ?? 'noreply@zimly.co.il'

function fmt(d: string) {
  return format(new Date(d), 'dd/MM/yyyy', { locale: he })
}

function baseHtml(title: string, body: string) {
  return `<!DOCTYPE html><html dir="rtl" lang="he"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title>
<style>body{font-family:Arial,sans-serif;background:#f0fdf4;margin:0;padding:20px;direction:rtl}
.card{background:white;border-radius:16px;padding:32px;max-width:520px;margin:0 auto;box-shadow:0 2px 8px rgba(0,0,0,.08)}
h1{color:#15803d;font-size:22px;margin-top:0}.label{color:#6b7280;font-size:13px}.value{color:#111827;font-weight:600}
.highlight{background:#f0fdf4;border-radius:10px;padding:16px;margin:16px 0}.btn{display:inline-block;background:#16a34a;color:white;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:600;margin-top:16px}
.footer{color:#9ca3af;font-size:12px;text-align:center;margin-top:24px}</style></head>
<body><div class="card">${body}<div class="footer">Zimly — מערכת השכרת נופש</div></div></body></html>`
}

export async function sendBookingRequestEmail({
  to, name, propertyTitle, checkin, checkout, totalPrice, depositAmount
}: { to: string; name: string; propertyTitle: string; checkin: string; checkout: string; totalPrice: number; depositAmount: number }) {
  await resend.emails.send({
    from: FROM, to,
    subject: `אישור בקשת הזמנה — ${propertyTitle}`,
    html: baseHtml('אישור הזמנה', `
      <h1>תודה ${name}!</h1>
      <p>בקשת ההזמנה שלך התקבלה בהצלחה.</p>
      <div class="highlight">
        <p><span class="label">דירה</span><br><span class="value">${propertyTitle}</span></p>
        <p><span class="label">כניסה</span> <span class="value">${fmt(checkin)}</span> &nbsp; <span class="label">יציאה</span> <span class="value">${fmt(checkout)}</span></p>
        <p><span class="label">סה"כ</span> <span class="value">₪${totalPrice.toLocaleString()}</span></p>
        <p><span class="label">מקדמה לתשלום</span> <span class="value">₪${depositAmount.toLocaleString()}</span></p>
      </div>
      <p>תקבל עדכון נוסף בקרוב עם פרטי החוזה.</p>
    `),
  })
}

export async function sendOwnerApprovalRequestEmail({
  to, propertyTitle, tenantName, tenantPhone, tenantEmail, checkin, checkout, totalPrice, bookingId
}: { to: string; propertyTitle: string; tenantName: string; tenantPhone: string; tenantEmail: string; checkin: string; checkout: string; totalPrice: number; bookingId: string }) {
  const url = `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/bookings/${bookingId}`
  await resend.emails.send({
    from: FROM, to,
    subject: `בקשת הזמנה חדשה — ${propertyTitle}`,
    html: baseHtml('בקשת הזמנה', `
      <h1>יש בקשת הזמנה חדשה!</h1>
      <div class="highlight">
        <p><span class="label">דירה</span><br><span class="value">${propertyTitle}</span></p>
        <p><span class="label">שוכר</span><br><span class="value">${tenantName}</span></p>
        <p><span class="label">טלפון</span> <span class="value">${tenantPhone}</span> &nbsp; <span class="label">מייל</span> <span class="value">${tenantEmail}</span></p>
        <p><span class="label">כניסה</span> <span class="value">${fmt(checkin)}</span> &nbsp; <span class="label">יציאה</span> <span class="value">${fmt(checkout)}</span></p>
        <p><span class="label">סה"כ</span> <span class="value">₪${totalPrice.toLocaleString()}</span></p>
      </div>
      <a href="${url}" class="btn">כניסה לאישור ההזמנה</a>
    `),
  })
}

export async function sendReceiptUploadedEmail({
  to, propertyTitle, tenantName, bookingId, needsApproval
}: { to: string; propertyTitle: string; tenantName: string; bookingId: string; needsApproval: boolean }) {
  const url = `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/bookings/${bookingId}`
  await resend.emails.send({
    from: FROM, to,
    subject: `אסמכתא הועלתה — ${propertyTitle}`,
    html: baseHtml('אסמכתא הועלתה', `
      <h1>${tenantName} העלה אסמכתא</h1>
      <p>${needsApproval ? 'נדרש אישורך לפני שהתאריכים ייתפסו.' : 'התאריכים נחסמו אוטומטית.'}</p>
      <a href="${url}" class="btn">${needsApproval ? 'לאישור האסמכתא' : 'לצפייה בהזמנה'}</a>
    `),
  })
}

export async function sendReminderEmail({
  to, name, propertyTitle, checkin, checkout
}: { to: string; name: string; propertyTitle: string; checkin: string; checkout: string }) {
  await resend.emails.send({
    from: FROM, to,
    subject: `תזכורת — כניסה מחר ל-${propertyTitle}`,
    html: baseHtml('תזכורת', `
      <h1>מחר אתם אצלנו!</h1>
      <p>שלום ${name}, תזכורת לכניסתכם מחר.</p>
      <div class="highlight">
        <p><span class="value">${propertyTitle}</span></p>
        <p><span class="label">כניסה</span> <span class="value">${fmt(checkin)}</span> &nbsp; <span class="label">יציאה</span> <span class="value">${fmt(checkout)}</span></p>
      </div>
      <p>כל הפרטים הפרטיים (מפתח, הוראות) זמינים <a href="${process.env.NEXT_PUBLIC_APP_URL}/tenant">באיזור האישי שלך</a>.</p>
    `),
  })
}

export async function sendTenantConfirmedEmail({
  to, name, propertyTitle, checkin, checkout, tenantAreaUrl
}: { to: string; name: string; propertyTitle: string; checkin: string; checkout: string; tenantAreaUrl: string }) {
  await resend.emails.send({
    from: FROM, to,
    subject: `ההזמנה אושרה! — ${propertyTitle}`,
    html: baseHtml('ההזמנה אושרה', `
      <h1>ההזמנה שלך אושרה סופית! 🎉</h1>
      <p>שלום ${name}, אנו שמחים לאשר את הזמנתך.</p>
      <div class="highlight">
        <p><span class="value">${propertyTitle}</span></p>
        <p><span class="label">כניסה</span> <span class="value">${fmt(checkin)}</span> &nbsp; <span class="label">יציאה</span> <span class="value">${fmt(checkout)}</span></p>
      </div>
      <a href="${tenantAreaUrl}" class="btn">לאיזור האישי שלך (פרטי הגעה, מפתח ועוד)</a>
    `),
  })
}
