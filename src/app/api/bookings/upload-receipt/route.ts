import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { sendReceiptUploadedEmail } from '@/lib/email/templates'

export async function POST(req: NextRequest) {
  const formData = await req.formData()
  const file = formData.get('file') as File | null
  const bookingId = formData.get('booking_id') as string | null

  if (!file || !bookingId) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

  const ext = file.name.split('.').pop() ?? 'jpg'
  const allowedExts = ['jpg', 'jpeg', 'png', 'pdf', 'webp']
  if (!allowedExts.includes(ext.toLowerCase())) {
    return NextResponse.json({ error: 'סוג קובץ לא מותר' }, { status: 400 })
  }

  const admin = await createAdminClient()

  // בדיקת הזמנה
  const { data: booking } = await admin
    .from('bookings')
    .select('id, property_id, tenant_name, tenant_email')
    .eq('id', bookingId)
    .single()

  if (!booking) return NextResponse.json({ error: 'הזמנה לא נמצאה' }, { status: 404 })

  // העלאה ל-Storage
  const buffer = await file.arrayBuffer()
  const path = `receipts/${bookingId}/receipt.${ext}`
  const { error: uploadError } = await admin.storage
    .from('booking-files')
    .upload(path, buffer, { contentType: file.type, upsert: true })

  if (uploadError) return NextResponse.json({ error: uploadError.message }, { status: 500 })

  const { data: { publicUrl } } = admin.storage.from('booking-files').getPublicUrl(path)

  // עדכון הזמנה
  const { data: property } = await admin
    .from('properties')
    .select('require_approval_before_payment, owner_id, title')
    .eq('id', booking.property_id)
    .single()

  const newStatus = property?.require_approval_before_payment ? 'payment_uploaded' : 'confirmed'

  await admin.from('bookings').update({
    deposit_receipt_url: publicUrl,
    status: newStatus,
    ...(newStatus === 'confirmed' ? { deposit_approved_at: new Date().toISOString() } : {}),
  }).eq('id', bookingId)

  // חסימת תאריכים אם אושר אוטומטית
  if (newStatus === 'confirmed') {
    await admin.rpc('block_booking_dates', { p_booking_id: bookingId })
  }

  // מייל לבעל הדירה
  if (property?.owner_id) {
    const { data: ownerProfile } = await admin.from('profiles').select('email').eq('id', property.owner_id).single()
    if (ownerProfile?.email) {
      await sendReceiptUploadedEmail({
        to: ownerProfile.email,
        propertyTitle: property.title,
        tenantName: booking.tenant_name,
        bookingId,
        needsApproval: property.require_approval_before_payment,
      })
    }
  }

  return NextResponse.json({ success: true })
}
