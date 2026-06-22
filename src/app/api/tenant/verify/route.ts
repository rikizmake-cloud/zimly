import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

function generateCode() {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function POST(req: NextRequest) {
  const { booking_id, email, code, action } = await req.json()
  const admin = await createAdminClient()

  const { data: booking } = await admin
    .from('bookings')
    .select('id, tenant_email, tenant_name, status, checkin_date, checkout_date, property_id, tenant_auth_code, tenant_auth_code_expires_at')
    .eq('id', booking_id)
    .single()

  if (!booking) return NextResponse.json({ error: 'הזמנה לא נמצאה' }, { status: 404 })
  if (booking.status !== 'confirmed') return NextResponse.json({ error: 'ההזמנה טרם אושרה' }, { status: 403 })
  if (booking.tenant_email.toLowerCase() !== email.toLowerCase()) return NextResponse.json({ error: 'מייל לא תואם' }, { status: 403 })

  if (action === 'send') {
    const newCode = generateCode()
    const expires = new Date(Date.now() + 10 * 60 * 1000) // 10 דקות

    await admin.from('bookings').update({
      tenant_auth_code: newCode,
      tenant_auth_code_expires_at: expires.toISOString(),
    }).eq('id', booking_id)

    await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL!,
      to: email,
      subject: 'קוד אימות — Zimly',
      html: `<div dir="rtl" style="font-family:Arial;padding:20px"><p>שלום ${booking.tenant_name},</p><p>קוד האימות שלך: <strong style="font-size:24px;letter-spacing:4px">${newCode}</strong></p><p style="color:#6b7280;font-size:13px">הקוד תקף ל-10 דקות</p></div>`,
    })

    return NextResponse.json({ success: true })
  }

  if (action === 'verify') {
    if (!booking.tenant_auth_code || booking.tenant_auth_code !== code) {
      return NextResponse.json({ error: 'קוד שגוי' }, { status: 403 })
    }
    if (new Date() > new Date(booking.tenant_auth_code_expires_at!)) {
      return NextResponse.json({ error: 'הקוד פג תוקף' }, { status: 403 })
    }

    await admin.from('bookings').update({ tenant_verified: true }).eq('id', booking_id)

    const { data: property } = await admin
      .from('properties')
      .select('title, address, city, checkin_time, checkout_time, private_key_instructions, private_directions, private_synagogue_details, private_special_instructions, private_map_embed_url')
      .eq('id', booking.property_id)
      .single()

    return NextResponse.json({
      booking: {
        tenant_name: booking.tenant_name,
        checkin_date: booking.checkin_date,
        checkout_date: booking.checkout_date,
      },
      property,
    })
  }

  return NextResponse.json({ error: 'action לא תקין' }, { status: 400 })
}
