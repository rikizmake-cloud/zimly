import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@/lib/supabase/server'
import type { Property } from '@/types/database'

const client = new Anthropic()

function buildPropertyContext(p: Property): string {
  const lines: string[] = [`דירה: ${p.title}`, `עיר: ${p.city}`]
  if (p.area) lines.push(`אזור: ${p.area}`)
  if (p.size_sqm) lines.push(`גודל: ${p.size_sqm} מ"ר`)
  if (p.num_rooms) lines.push(`חדרים: ${p.num_rooms}`)
  if (p.num_rooms_closed) lines.push(`חדרים סגורים לזוג: ${p.num_rooms_closed}`)
  if (p.num_rooms_open) lines.push(`חדרים פתוחים לילדים: ${p.num_rooms_open}`)
  if (p.num_mattresses) lines.push(`מזרונים: ${p.num_mattresses}`)
  if (p.floor !== null) lines.push(`קומה: ${p.floor}`)
  if (p.price_weeknight) lines.push(`מחיר ימות השבוע: ₪${p.price_weeknight}/לילה`)
  if (p.price_shabbat_fri) lines.push(`מחיר שישי-שבת (מששישי): ₪${p.price_shabbat_fri}/לילה`)
  if (p.price_shabbat_thu) lines.push(`מחיר שישי-שבת (מחמישי): ₪${p.price_shabbat_thu}/לילה`)
  if (p.price_holiday) lines.push(`מחיר חגים: ₪${p.price_holiday}/לילה`)
  if (p.price_summer) lines.push(`מחיר קיץ: ₪${p.price_summer}/לילה`)
  if (p.price_bein_hazmanim) lines.push(`מחיר בין הזמנים: ₪${p.price_bein_hazmanim}/לילה`)
  if (p.min_nights > 1) lines.push(`מינימום לילות: ${p.min_nights}`)
  if (p.checkin_time) lines.push(`שעת כניסה: ${p.checkin_time}`)
  if (p.checkout_time) lines.push(`שעת יציאה: ${p.checkout_time}`)
  if (p.has_pool) lines.push('יש בריכה')
  if (p.has_yard) lines.push('יש חצר')
  if (p.has_balcony) lines.push('יש מרפסת')
  if (p.has_ac) lines.push('יש מיזוג בכל החדרים')
  if (p.has_parking) lines.push('יש חניה')
  if (p.has_kitchen) lines.push('יש מטבח מאובזר')
  if (p.has_stove) lines.push('יש פלטה חשמלית')
  if (p.has_oven) lines.push('יש תנור')
  if (p.has_shabbat_urn) lines.push('יש מיחם שבת')
  if (p.has_sukka) lines.push('יש סוכה')
  if (p.has_linen) lines.push(p.linen_extra_cost ? `יש מצעים (בתשלום נוסף: ₪${p.linen_cost_amount ?? ''})` : 'יש מצעים כלולים')
  if (p.has_towels) lines.push('יש מגבות')
  if (p.has_trampoline) lines.push('יש טרמפולינה')
  if (p.has_playground) lines.push('יש מתקני משחק לילדים')
  if (p.has_crib) lines.push('יש עריסה/לול')
  if (p.near_synagogue) lines.push(`בית כנסת קרוב${p.synagogue_distance_meters ? ` (${p.synagogue_distance_meters} מטר)` : ''}`)
  if (p.near_public_transport) lines.push(`תחבורה ציבורית קרובה${p.transport_distance_meters ? ` (${p.transport_distance_meters} מטר)` : ''}`)
  if (p.near_supermarket) lines.push(`סופרמרקט קרוב${p.supermarket_distance_meters ? ` (${p.supermarket_distance_meters} מטר)` : ''}`)
  if (p.is_accessible) lines.push('נגיש לנכים')
  if (p.booking_rules_notes) lines.push(`כללים מיוחדים: ${p.booking_rules_notes}`)
  if (p.extra_info) lines.push(`מידע נוסף: ${p.extra_info}`)
  if (p.description) lines.push(`תיאור: ${p.description}`)
  return lines.join('\n')
}

export async function POST(req: NextRequest) {
  const { message, propertyId } = await req.json()
  if (!message || !propertyId) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

  const supabase = await createClient()
  const { data: property } = await supabase
    .from('properties')
    .select('*')
    .eq('id', propertyId)
    .single()

  if (!property) return NextResponse.json({ error: 'Property not found' }, { status: 404 })

  const context = buildPropertyContext(property)

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 500,
    system: `אתה בוט שעונה על שאלות לגבי דירת הנופש "${property.title}".
ענה בעברית בלבד. היה ידידותי וקצר.
ענה רק מתוך המידע הבא — אם השאלה אינה קשורה לדירה, אמור שאינך יכול לעזור בכך.
אל תחשוף מידע פרטי כמו איפה המפתח, הוראות פרטיות, או כתובת מדויקת — אלו נמסרים רק לדיירים מאושרים.

מידע על הדירה:
${context}`,
    messages: [{ role: 'user', content: message }],
  })

  const reply = response.content[0].type === 'text' ? response.content[0].text : ''
  return NextResponse.json({ reply })
}
