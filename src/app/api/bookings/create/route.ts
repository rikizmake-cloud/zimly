import { NextRequest, NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { sendBookingRequestEmail, sendOwnerApprovalRequestEmail } from '@/lib/email/templates'
import { createHash } from 'crypto'

function encryptId(id: string): string {
  return createHash('sha256').update(id + process.env.SUPABASE_SERVICE_ROLE_KEY).digest('hex')
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const {
    property_id, checkin_date, checkout_date,
    name, email, phone, id_number, address, num_people, notes,
    total_price, deposit_amount, deposit_percent,
  } = body

  if (!property_id || !checkin_date || !checkout_date || !name || !email || !phone || !id_number || !num_people) {
    return NextResponse.json({ error: 'שדות חובה חסרים' }, { status: 400 })
  }

  const supabase = await createClient()
  const admin = await createAdminClient()

  // בדיקת זמינות
  const { data: available } = await supabase.rpc('check_availability', {
    p_property_id: property_id,
    p_checkin: checkin_date,
    p_checkout: checkout_date,
  })
  if (!available) {
    return NextResponse.json({ error: 'התאריכים שבחרת אינם פנויים' }, { status: 409 })
  }

  const { data: property } = await supabase
    .from('properties')
    .select('require_owner_approval, title, owner_id')
    .eq('id', property_id)
    .single()

  if (!property) return NextResponse.json({ error: 'דירה לא נמצאה' }, { status: 404 })

  const initialStatus = property.require_owner_approval ? 'pending_approval' : 'approved'

  const { data: booking, error } = await admin
    .from('bookings')
    .insert({
      property_id,
      tenant_name: name,
      tenant_email: email,
      tenant_phone: phone,
      tenant_id_encrypted: encryptId(id_number),
      tenant_address: address || null,
      num_people: parseInt(num_people),
      checkin_date,
      checkout_date,
      total_price,
      deposit_amount,
      deposit_percent,
      status: initialStatus,
      notes: notes || null,
    })
    .select('id')
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // שליחת מיילים
  await sendBookingRequestEmail({ to: email, name, propertyTitle: property.title, checkin: checkin_date, checkout: checkout_date, totalPrice: total_price, depositAmount: deposit_amount })

  if (property.require_owner_approval) {
    const { data: ownerProfile } = await supabase.from('profiles').select('email').eq('id', property.owner_id).single()
    if (ownerProfile?.email) {
      await sendOwnerApprovalRequestEmail({ to: ownerProfile.email, propertyTitle: property.title, tenantName: name, tenantPhone: phone, tenantEmail: email, checkin: checkin_date, checkout: checkout_date, totalPrice: total_price, bookingId: booking.id })
    }
  }

  return NextResponse.json({ booking_id: booking.id })
}
