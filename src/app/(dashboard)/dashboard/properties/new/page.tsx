'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type Section = 'basic' | 'rooms' | 'prices' | 'amenities' | 'location' | 'rules' | 'private' | 'bank'

const SECTIONS: { key: Section; label: string }[] = [
  { key: 'basic', label: 'מידע בסיסי' },
  { key: 'rooms', label: 'חדרים ומיטות' },
  { key: 'prices', label: 'מחירים' },
  { key: 'amenities', label: 'מה יש בדירה' },
  { key: 'location', label: 'קרבה לשירותים' },
  { key: 'rules', label: 'כללים והגדרות' },
  { key: 'private', label: 'מידע פרטי לדיירים' },
  { key: 'bank', label: 'פרטי בנק' },
]

const ACTIVE_PERIODS = [
  { key: 'shabbat', label: 'שבתות' },
  { key: 'holidays', label: 'חגים' },
  { key: 'bein_hazmanim', label: 'בין הזמנים' },
  { key: 'weekends', label: 'סופ"ש' },
  { key: 'all_year', label: 'כל השנה' },
  { key: 'one_time', label: 'חד פעמי' },
]

const PROPERTY_TYPES = [
  { value: 'apartment', label: 'דירה בבניין' },
  { value: 'villa', label: 'וילה' },
  { value: 'private_house', label: 'בית פרטי' },
  { value: 'institution', label: 'מוסד / ישיבה' },
  { value: 'other', label: 'אחר' },
]

type FormData = {
  title: string; description: string; address: string; city: string; area: string
  size_sqm: string; num_rooms: string; num_rooms_closed: string; num_rooms_open: string
  num_mattresses: string; floor: string; property_type: string
  price_weeknight: string; price_shabbat_thu: string; price_shabbat_fri: string
  price_summer: string; price_bein_hazmanim: string; price_holiday: string
  min_nights: string; discount_nights_threshold: string; discount_percent: string
  deposit_percent: string; require_owner_approval: boolean; require_approval_before_payment: boolean
  must_include_motzash: boolean; shabbat_min_start_day: string; booking_rules_notes: string
  active_periods: string[]
  has_pool: boolean; has_yard: boolean; has_balcony: boolean; has_ac: boolean
  has_parking: boolean; has_sukka: boolean; has_crib: boolean; has_trampoline: boolean
  has_playground: boolean; has_kitchen: boolean; has_stove: boolean; has_oven: boolean
  has_shabbat_urn: boolean; has_linen: boolean; linen_extra_cost: boolean
  linen_cost_amount: string; has_towels: boolean; has_cleaning_supplies: boolean
  has_shampoo: boolean; is_accessible: boolean
  near_synagogue: boolean; synagogue_distance_meters: string
  near_public_transport: boolean; transport_distance_meters: string
  near_supermarket: boolean; supermarket_distance_meters: string
  private_key_instructions: string; private_directions: string
  private_synagogue_details: string; private_special_instructions: string
  checkin_time: string; checkout_time: string
  bank_name: string; bank_branch: string; bank_account: string; bank_account_name: string
  extra_info: string
}

const defaultForm: FormData = {
  title: '', description: '', address: '', city: '', area: '',
  size_sqm: '', num_rooms: '', num_rooms_closed: '', num_rooms_open: '',
  num_mattresses: '', floor: '', property_type: 'apartment',
  price_weeknight: '', price_shabbat_thu: '', price_shabbat_fri: '',
  price_summer: '', price_bein_hazmanim: '', price_holiday: '',
  min_nights: '1', discount_nights_threshold: '', discount_percent: '',
  deposit_percent: '10', require_owner_approval: false, require_approval_before_payment: false,
  must_include_motzash: false, shabbat_min_start_day: '', booking_rules_notes: '',
  active_periods: [],
  has_pool: false, has_yard: false, has_balcony: false, has_ac: false,
  has_parking: false, has_sukka: false, has_crib: false, has_trampoline: false,
  has_playground: false, has_kitchen: false, has_stove: false, has_oven: false,
  has_shabbat_urn: false, has_linen: false, linen_extra_cost: false,
  linen_cost_amount: '', has_towels: false, has_cleaning_supplies: false,
  has_shampoo: false, is_accessible: false,
  near_synagogue: false, synagogue_distance_meters: '',
  near_public_transport: false, transport_distance_meters: '',
  near_supermarket: false, supermarket_distance_meters: '',
  private_key_instructions: '', private_directions: '',
  private_synagogue_details: '', private_special_instructions: '',
  checkin_time: '15:00', checkout_time: '10:00',
  bank_name: '', bank_branch: '', bank_account: '', bank_account_name: '',
  extra_info: '',
}

function slugify(str: string) {
  return str
    .replace(/[֐-׿]/g, c => c.charCodeAt(0).toString(16))
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    + '-' + Math.random().toString(36).slice(2, 6)
}

export default function NewPropertyPage() {
  const router = useRouter()
  const [section, setSection] = useState<Section>('basic')
  const [form, setForm] = useState<FormData>(defaultForm)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const set = (key: keyof FormData, value: string | boolean | string[]) =>
    setForm(f => ({ ...f, [key]: value }))

  const togglePeriod = (period: string) =>
    setForm(f => ({
      ...f,
      active_periods: f.active_periods.includes(period)
        ? f.active_periods.filter(p => p !== period)
        : [...f.active_periods, period],
    }))

  async function handleSave() {
    if (!form.title || !form.address || !form.city) {
      setError('שם, כתובת ועיר הם שדות חובה')
      setSection('basic')
      return
    }
    setSaving(true)
    setError('')

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login'); return }

    const num = (v: string) => v ? parseInt(v) : null

    const { data, error: err } = await supabase.from('properties').insert({
      owner_id: user.id,
      slug: slugify(form.title),
      title: form.title,
      description: form.description || null,
      address: form.address,
      city: form.city,
      area: form.area || null,
      size_sqm: num(form.size_sqm),
      num_rooms: num(form.num_rooms),
      num_rooms_closed: num(form.num_rooms_closed),
      num_rooms_open: num(form.num_rooms_open),
      num_mattresses: num(form.num_mattresses),
      floor: num(form.floor),
      property_type: form.property_type as any,
      price_weeknight: num(form.price_weeknight),
      price_shabbat_thu: num(form.price_shabbat_thu),
      price_shabbat_fri: num(form.price_shabbat_fri),
      price_summer: num(form.price_summer),
      price_bein_hazmanim: num(form.price_bein_hazmanim),
      price_holiday: num(form.price_holiday),
      min_nights: num(form.min_nights) ?? 1,
      discount_nights_threshold: num(form.discount_nights_threshold),
      discount_percent: num(form.discount_percent),
      deposit_percent: num(form.deposit_percent) ?? 10,
      require_owner_approval: form.require_owner_approval,
      require_approval_before_payment: form.require_approval_before_payment,
      must_include_motzash: form.must_include_motzash,
      shabbat_min_start_day: form.shabbat_min_start_day || null,
      booking_rules_notes: form.booking_rules_notes || null,
      active_periods: form.active_periods,
      has_pool: form.has_pool, has_yard: form.has_yard, has_balcony: form.has_balcony,
      has_ac: form.has_ac, has_parking: form.has_parking, has_sukka: form.has_sukka,
      has_crib: form.has_crib, has_trampoline: form.has_trampoline,
      has_playground: form.has_playground, has_kitchen: form.has_kitchen,
      has_stove: form.has_stove, has_oven: form.has_oven,
      has_shabbat_urn: form.has_shabbat_urn, has_linen: form.has_linen,
      linen_extra_cost: form.linen_extra_cost,
      linen_cost_amount: num(form.linen_cost_amount),
      has_towels: form.has_towels, has_cleaning_supplies: form.has_cleaning_supplies,
      has_shampoo: form.has_shampoo, is_accessible: form.is_accessible,
      near_synagogue: form.near_synagogue,
      synagogue_distance_meters: num(form.synagogue_distance_meters),
      near_public_transport: form.near_public_transport,
      transport_distance_meters: num(form.transport_distance_meters),
      near_supermarket: form.near_supermarket,
      supermarket_distance_meters: num(form.supermarket_distance_meters),
      private_key_instructions: form.private_key_instructions || null,
      private_directions: form.private_directions || null,
      private_synagogue_details: form.private_synagogue_details || null,
      private_special_instructions: form.private_special_instructions || null,
      checkin_time: form.checkin_time,
      checkout_time: form.checkout_time,
      bank_name: form.bank_name || null,
      bank_branch: form.bank_branch || null,
      bank_account: form.bank_account || null,
      bank_account_name: form.bank_account_name || null,
      extra_info: form.extra_info || null,
      is_active: true,
    }).select('id').single()

    setSaving(false)
    if (err) { setError('שגיאה בשמירה: ' + err.message); return }

    router.push(`/dashboard/properties/${data.id}`)
  }

  const inp = (label: string, key: keyof FormData, type = 'text', placeholder = '', hint = '') => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      {hint && <p className="text-xs text-gray-400 mb-1">{hint}</p>}
      <input
        type={type}
        value={form[key] as string}
        onChange={e => set(key, e.target.value)}
        placeholder={placeholder}
        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
      />
    </div>
  )

  const chk = (label: string, key: keyof FormData) => (
    <label className="flex items-center gap-2 cursor-pointer">
      <input
        type="checkbox"
        checked={form[key] as boolean}
        onChange={e => set(key, e.target.checked)}
        className="w-4 h-4 rounded text-green-600 focus:ring-green-500"
      />
      <span className="text-sm text-gray-700">{label}</span>
    </label>
  )

  const textarea = (label: string, key: keyof FormData, rows = 3, hint = '') => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      {hint && <p className="text-xs text-gray-400 mb-1">{hint}</p>}
      <textarea
        value={form[key] as string}
        onChange={e => set(key, e.target.value)}
        rows={rows}
        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
      />
    </div>
  )

  return (
    <div dir="rtl">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">הוספת דירה חדשה</h1>

      {/* Section tabs */}
      <div className="flex gap-1 flex-wrap mb-6 bg-white rounded-xl p-2 shadow-sm border border-gray-100">
        {SECTIONS.map(s => (
          <button
            key={s.key}
            onClick={() => setSection(s.key)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              section === s.key
                ? 'bg-green-600 text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        {/* ===== BASIC ===== */}
        {section === 'basic' && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-700 mb-4">מידע בסיסי</h2>
            {inp('שם הדירה *', 'title', 'text', 'לדוגמה: דירת נופש בירושלים')}
            {textarea('תיאור חופשי', 'description', 4, 'תיאור שיופיע בעמוד הדירה')}
            {inp('כתובת מלאה *', 'address', 'text', 'רחוב, מספר בית')}
            {inp('עיר *', 'city', 'text', 'ירושלים')}
            {inp('אזור', 'area', 'text', 'לדוגמה: ירושלים והסביבה')}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">סוג נכס</label>
              <select
                value={form.property_type}
                onChange={e => set('property_type', e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                {PROPERTY_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            {inp('קומה', 'floor', 'number', '0')}
            {inp('גודל בד"מ', 'size_sqm', 'number', '70')}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">תקופות פעילות</label>
              <div className="flex flex-wrap gap-2">
                {ACTIVE_PERIODS.map(p => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => togglePeriod(p.key)}
                    className={`px-3 py-1 rounded-full text-sm border transition-colors ${
                      form.active_periods.includes(p.key)
                        ? 'bg-green-600 text-white border-green-600'
                        : 'border-gray-300 text-gray-600 hover:border-green-400'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            {textarea('מידע נוסף חופשי', 'extra_info', 3)}
          </div>
        )}

        {/* ===== ROOMS ===== */}
        {section === 'rooms' && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-700 mb-4">חדרים ומיטות</h2>
            <div className="grid grid-cols-2 gap-4">
              {inp('מספר חדרים', 'num_rooms', 'number', '3')}
              {inp('חדרים סגורים (לזוג)', 'num_rooms_closed', 'number', '2')}
              {inp('חדרים פתוחים (לילדים)', 'num_rooms_open', 'number', '1')}
              {inp('מספר מזרונים', 'num_mattresses', 'number', '8')}
            </div>
            <div className="bg-teal-50 rounded-lg p-4 text-sm text-teal-700">
              <strong>טיפ:</strong> הפרדה בין חדרים סגורים ופתוחים עוזרת לזוגות ולמשפחות לבחור נכון
            </div>
          </div>
        )}

        {/* ===== PRICES ===== */}
        {section === 'prices' && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-700 mb-4">מחירים</h2>
            <p className="text-sm text-gray-500">מחירים ללילה בשקלים. השאר ריק אם לא רלוונטי.</p>
            <div className="grid grid-cols-2 gap-4">
              {inp('ימות השבוע', 'price_weeknight', 'number', '500')}
              {inp('שישי-שבת (מחמישי)', 'price_shabbat_thu', 'number', '900')}
              {inp('שישי-שבת (מששישי)', 'price_shabbat_fri', 'number', '800')}
              {inp('קיץ (יולי-אוגוסט)', 'price_summer', 'number', '700')}
              {inp('בין הזמנים אב/תשרי', 'price_bein_hazmanim', 'number', '650')}
              {inp('חגים', 'price_holiday', 'number', '750')}
            </div>
            <div className="border-t pt-4 space-y-4">
              <h3 className="font-medium text-gray-700">הנחות ומינימום לילות</h3>
              <div className="grid grid-cols-3 gap-4">
                {inp('מינימום לילות', 'min_nights', 'number', '1')}
                {inp('הנחה מעל כמה לילות', 'discount_nights_threshold', 'number', '5')}
                {inp('אחוז הנחה (%)', 'discount_percent', 'number', '10')}
              </div>
            </div>
            <div className="border-t pt-4">
              {inp('אחוז מקדמה (%)', 'deposit_percent', 'number', '10', 'ברירת מחדל: 10%')}
            </div>
          </div>
        )}

        {/* ===== AMENITIES ===== */}
        {section === 'amenities' && (
          <div className="space-y-6">
            <h2 className="text-lg font-semibold text-gray-700 mb-2">מה יש בדירה</h2>

            <div>
              <h3 className="text-sm font-medium text-gray-500 mb-3">חוץ וסביבה</h3>
              <div className="grid grid-cols-2 gap-3">
                {chk('בריכה', 'has_pool')}
                {chk('חצר', 'has_yard')}
                {chk('מרפסת', 'has_balcony')}
                {chk('חניה', 'has_parking')}
                {chk('סוכה', 'has_sukka')}
                {chk('מקפצה / טרמפולינה', 'has_trampoline')}
                {chk('מתקני משחק לילדים', 'has_playground')}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-medium text-gray-500 mb-3">מטבח</h3>
              <div className="grid grid-cols-2 gap-3">
                {chk('מטבח מאובזר', 'has_kitchen')}
                {chk('פלטה חשמלית', 'has_stove')}
                {chk('תנור', 'has_oven')}
                {chk('מיחם שבת', 'has_shabbat_urn')}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-medium text-gray-500 mb-3">נוחות</h3>
              <div className="grid grid-cols-2 gap-3">
                {chk('מיזוג אוויר', 'has_ac')}
                {chk('נגישות לנכים', 'is_accessible')}
                {chk('לולים / עריסה', 'has_crib')}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-medium text-gray-500 mb-3">ציוד ניקיון</h3>
              <div className="grid grid-cols-2 gap-3">
                {chk('חומרי ניקוי', 'has_cleaning_supplies')}
                {chk('שמפו / סבון', 'has_shampoo')}
                {chk('מגבות', 'has_towels')}
              </div>
              <div className="mt-3 space-y-2">
                {chk('מצעים', 'has_linen')}
                {form.has_linen && (
                  <div className="mr-6 space-y-2">
                    {chk('מצעים בתשלום נוסף', 'linen_extra_cost')}
                    {form.linen_extra_cost && inp('עלות מצעים (₪)', 'linen_cost_amount', 'number', '50')}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===== LOCATION ===== */}
        {section === 'location' && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-gray-700 mb-2">קרבה לשירותים</h2>
            <p className="text-sm text-gray-500">סמן מה קרוב לדירה והוסף מרחק בדקות/מטרים</p>

            <div className="space-y-3">
              {chk('קרוב לבית כנסת', 'near_synagogue')}
              {form.near_synagogue && inp('מרחק (מטרים)', 'synagogue_distance_meters', 'number', '200')}
            </div>
            <div className="space-y-3">
              {chk('קרוב לתחבורה ציבורית', 'near_public_transport')}
              {form.near_public_transport && inp('מרחק (מטרים)', 'transport_distance_meters', 'number', '300')}
            </div>
            <div className="space-y-3">
              {chk('קרוב לסופרמרקט / חנויות', 'near_supermarket')}
              {form.near_supermarket && inp('מרחק (מטרים)', 'supermarket_distance_meters', 'number', '500')}
            </div>
          </div>
        )}

        {/* ===== RULES ===== */}
        {section === 'rules' && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-gray-700 mb-2">כללים והגדרות</h2>

            <div className="grid grid-cols-2 gap-4">
              {inp('שעת כניסה', 'checkin_time', 'time')}
              {inp('שעת יציאה', 'checkout_time', 'time')}
            </div>

            <div className="space-y-3 border rounded-lg p-4">
              <h3 className="font-medium text-gray-700">כללי תאריכים</h3>
              {chk('חובה לכלול מוצאי שבת למי שסוגר שבת', 'must_include_motzash')}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">יום כניסה מינימלי לשבת</label>
                <select
                  value={form.shabbat_min_start_day}
                  onChange={e => set('shabbat_min_start_day', e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                >
                  <option value="">ללא הגבלה</option>
                  <option value="thursday">רק מחמישי</option>
                  <option value="friday">רק מששישי</option>
                  <option value="sunday">רק מיום ראשון</option>
                </select>
              </div>
              {textarea('כללים מיוחדים נוספים', 'booking_rules_notes', 3,
                'לדוגמה: אם שבת תפוסה וראשון פנוי — ניתן להזמין רק מראשון ולא ממוצ"ש')}
            </div>

            <div className="space-y-3 border rounded-lg p-4">
              <h3 className="font-medium text-gray-700">אישורים</h3>
              {chk('אני רוצה לאשר כל הזמנה לפני שליחת חוזה', 'require_owner_approval')}
              {chk('אני רוצה לאשר תשלום מקדמה לפני אישור סופי', 'require_approval_before_payment')}
            </div>
          </div>
        )}

        {/* ===== PRIVATE ===== */}
        {section === 'private' && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-700 mb-2">מידע פרטי לדיירים מאושרים</h2>
            <p className="text-sm text-gray-500 bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              המידע הזה יוצג <strong>רק</strong> למי שאישרת את ההזמנה שלו ושילם מקדמה
            </p>
            {textarea('איפה המפתח', 'private_key_instructions', 2, 'לדוגמה: תיבת מפתחות בכניסה, קוד: 1234')}
            {textarea('הוראות הגעה', 'private_directions', 3, 'הנחיות מדוייקות מהתחנה / מחניה')}
            {textarea('פרטי בתי כנסת', 'private_synagogue_details', 3,
              'שמות, כתובות ושעות תפילה של בתי הכנסת הקרובים')}
            {textarea('הוראות מיוחדות', 'private_special_instructions', 4,
              'ברז חם, חשמל, כניסה לבריכה, הפרדה בין כלים, כל מה שחשוב לדעת')}
          </div>
        )}

        {/* ===== BANK ===== */}
        {section === 'bank' && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-700 mb-2">פרטי בנק לתשלום</h2>
            <p className="text-sm text-gray-500">פרטים אלו יוצגו לדייר לצורך העברה בנקאית</p>
            {inp('שם הבנק', 'bank_name', 'text', 'הפועלים')}
            {inp('מספר סניף', 'bank_branch', 'text', '123')}
            {inp('מספר חשבון', 'bank_account', 'text', '12345678')}
            {inp('שם בעל החשבון', 'bank_account_name', 'text', 'ישראל ישראלי')}
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between mt-6">
        <button
          onClick={() => {
            const idx = SECTIONS.findIndex(s => s.key === section)
            if (idx > 0) setSection(SECTIONS[idx - 1].key)
          }}
          className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors"
          disabled={section === SECTIONS[0].key}
        >
          ← הקודם
        </button>

        {error && <p className="text-red-600 text-sm">{error}</p>}

        {section === SECTIONS[SECTIONS.length - 1].key ? (
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-medium rounded-lg transition-colors"
          >
            {saving ? 'שומר...' : 'שמור דירה '}
          </button>
        ) : (
          <button
            onClick={() => {
              const idx = SECTIONS.findIndex(s => s.key === section)
              if (idx < SECTIONS.length - 1) setSection(SECTIONS[idx + 1].key)
            }}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm transition-colors"
          >
            הבא →
          </button>
        )}
      </div>
    </div>
  )
}
