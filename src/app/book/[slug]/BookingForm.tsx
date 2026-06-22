'use client'

import { useState } from 'react'
import { differenceInDays, format } from 'date-fns'
import type { Property } from '@/types/database'

type Step = 'details' | 'contract' | 'payment' | 'done'

type TenantForm = {
  name: string; email: string; phone: string
  id_number: string; address: string; num_people: string; notes: string
}

export default function BookingForm({
  property, checkin, checkout
}: {
  property: Property
  checkin: string
  checkout: string
}) {
  const [step, setStep] = useState<Step>('details')
  const [form, setForm] = useState<TenantForm>({
    name: '', email: '', phone: '', id_number: '', address: '', num_people: '', notes: ''
  })
  const [bookingId, setBookingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [receipt, setReceipt] = useState<File | null>(null)
  const [receiptUploading, setReceiptUploading] = useState(false)
  const [contractAccepted, setContractAccepted] = useState(false)

  const nights = differenceInDays(new Date(checkout), new Date(checkin))
  const checkinDate = new Date(checkin)
  const isWeekend = checkinDate.getDay() === 4 || checkinDate.getDay() === 5
  const pricePerNight = (isWeekend ? (property.price_shabbat_fri ?? property.price_weeknight) : property.price_weeknight) ?? 0
  const totalPrice = pricePerNight * nights
  const depositAmount = Math.ceil(totalPrice * (property.deposit_percent / 100))

  const set = (k: keyof TenantForm, v: string) => setForm(f => ({ ...f, [k]: v }))

  async function submitDetails() {
    if (!form.name || !form.email || !form.phone || !form.id_number || !form.num_people) {
      setError('יש למלא את כל השדות המסומנים בכוכבית')
      return
    }
    setError('')
    setLoading(true)

    const res = await fetch('/api/bookings/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        property_id: property.id,
        checkin_date: checkin,
        checkout_date: checkout,
        total_price: totalPrice,
        deposit_amount: depositAmount,
        deposit_percent: property.deposit_percent,
        ...form,
      }),
    })
    const data = await res.json()
    setLoading(false)

    if (!res.ok) { setError(data.error ?? 'שגיאה ביצירת הזמנה'); return }
    setBookingId(data.booking_id)
    setStep('contract')
  }

  async function submitReceipt() {
    if (!receipt || !bookingId) return
    setReceiptUploading(true)

    const fd = new FormData()
    fd.append('file', receipt)
    fd.append('booking_id', bookingId)

    const res = await fetch('/api/bookings/upload-receipt', { method: 'POST', body: fd })
    setReceiptUploading(false)

    if (!res.ok) { setError('שגיאה בהעלאת האסמכתא'); return }
    setStep('done')
  }

  const inp = (label: string, key: keyof TenantForm, type = 'text', required = true) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}{required && ' *'}</label>
      <input
        type={type}
        value={form[key]}
        onChange={e => set(key, e.target.value)}
        required={required}
        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
      />
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <div className="max-w-lg mx-auto px-4 py-8">
        {/* Progress */}
        <div className="flex items-center gap-2 mb-8 text-sm">
          {(['details', 'contract', 'payment', 'done'] as Step[]).map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
                step === s ? 'bg-green-600 text-white' :
                (['details', 'contract', 'payment', 'done'].indexOf(step) > i) ? 'bg-green-200 text-green-700' :
                'bg-gray-200 text-gray-500'
              }`}>{i + 1}</div>
              {i < 3 && <div className="w-6 h-px bg-gray-300" />}
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="bg-white rounded-xl border border-gray-100 p-4 mb-6 shadow-sm">
          <h2 className="font-semibold text-gray-800 mb-2">{property.title}</h2>
          <div className="text-sm text-gray-600 space-y-1">
            <div className="flex justify-between">
              <span>כניסה</span><span className="font-medium">{format(new Date(checkin), 'dd/MM/yyyy')}</span>
            </div>
            <div className="flex justify-between">
              <span>יציאה</span><span className="font-medium">{format(new Date(checkout), 'dd/MM/yyyy')}</span>
            </div>
            <div className="flex justify-between">
              <span>{nights} לילות × ₪{pricePerNight.toLocaleString()}</span>
              <span className="font-medium">₪{totalPrice.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-green-700 font-medium pt-1 border-t border-gray-100">
              <span>מקדמה ({property.deposit_percent}%)</span>
              <span>₪{depositAmount.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* STEP: Details */}
        {step === 'details' && (
          <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm space-y-4">
            <h2 className="font-semibold text-gray-800 text-lg">פרטים אישיים</h2>
            {inp('שם מלא', 'name')}
            {inp('אימייל', 'email', 'email')}
            {inp('טלפון', 'phone', 'tel')}
            {inp('תעודת זהות', 'id_number')}
            {inp('כתובת מגורים', 'address')}
            {inp('מספר נפשות', 'num_people', 'number')}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">הערות (אופציונלי)</label>
              <textarea
                value={form.notes}
                onChange={e => set('notes', e.target.value)}
                rows={2}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <button
              onClick={submitDetails}
              disabled={loading}
              className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-semibold py-3 rounded-xl transition-colors"
            >
              {loading ? 'שולח...' : 'המשך לחוזה →'}
            </button>
          </div>
        )}

        {/* STEP: Contract */}
        {step === 'contract' && (
          <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm space-y-4">
            <h2 className="font-semibold text-gray-800 text-lg">הסכם שכירות לנופש</h2>

            {property.require_owner_approval ? (
              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-sm text-yellow-800">
                <strong>ההזמנה שלך נשלחה לבעל הדירה לאישור.</strong>
                <br />תקבל מייל עם החוזה לחתימה אחרי שיאשר.
              </div>
            ) : (
              <>
                <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-700 leading-relaxed max-h-72 overflow-y-auto border">
                  <ContractText property={property} form={form} checkin={checkin} checkout={checkout} nights={nights} totalPrice={totalPrice} depositAmount={depositAmount} />
                </div>
                <a
                  href={`/api/bookings/${bookingId}/contract`}
                  target="_blank"
                  className="block text-center text-green-600 text-sm hover:underline"
                >
                  הורדת החוזה כ-PDF
                </a>
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={contractAccepted}
                    onChange={e => setContractAccepted(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded text-green-600"
                  />
                  <span className="text-sm text-gray-700">קראתי ואני מסכים/ה לתנאי הסכם השכירות</span>
                </label>
                <button
                  onClick={() => { if (contractAccepted) setStep('payment') }}
                  disabled={!contractAccepted}
                  className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-200 disabled:text-gray-400 text-white font-semibold py-3 rounded-xl transition-colors"
                >
                  אישרתי — המשך לתשלום →
                </button>
              </>
            )}
          </div>
        )}

        {/* STEP: Payment */}
        {step === 'payment' && (
          <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm space-y-4">
            <h2 className="font-semibold text-gray-800 text-lg">תשלום מקדמה</h2>
            <div className="bg-green-50 rounded-xl p-4">
              <p className="text-lg font-bold text-green-700 mb-1">₪{depositAmount.toLocaleString()}</p>
              <p className="text-sm text-gray-600">העברה בנקאית לחשבון:</p>
              <div className="mt-2 text-sm space-y-0.5 font-mono">
                {property.bank_name && <p>בנק: {property.bank_name}</p>}
                {property.bank_branch && <p>סניף: {property.bank_branch}</p>}
                {property.bank_account && <p>חשבון: {property.bank_account}</p>}
                {property.bank_account_name && <p>שם: {property.bank_account_name}</p>}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">העלאת אסמכתא *</label>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={e => setReceipt(e.target.files?.[0] ?? null)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            {error && <p className="text-red-500 text-sm">{error}</p>}
            <button
              onClick={submitReceipt}
              disabled={!receipt || receiptUploading}
              className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-200 disabled:text-gray-400 text-white font-semibold py-3 rounded-xl transition-colors"
            >
              {receiptUploading ? 'מעלה...' : 'שלח אסמכתא וסיים'}
            </button>
          </div>
        )}

        {/* STEP: Done */}
        {step === 'done' && (
          <div className="bg-white rounded-xl border border-gray-100 p-8 shadow-sm text-center space-y-4">
            <div className="text-5xl">🎉</div>
            <h2 className="font-bold text-xl text-gray-800">ההזמנה נשלחה בהצלחה!</h2>
            <p className="text-gray-600 text-sm">
              שלחנו לך מייל אישור לכתובת <strong>{form.email}</strong>.
              <br />בעל הדירה יאשר את התשלום וישלח לך את כל הפרטים.
            </p>
            <a href={`/p/${property.slug}`} className="block text-green-600 text-sm hover:underline">חזרה לדף הדירה</a>
          </div>
        )}
      </div>
    </div>
  )
}

function ContractText({ property, form, checkin, checkout, nights, totalPrice, depositAmount }: {
  property: Property; form: TenantForm; checkin: string; checkout: string; nights: number; totalPrice: number; depositAmount: number
}) {
  const today = format(new Date(), 'dd/MM/yyyy')
  return (
    <div className="space-y-3">
      <p className="font-semibold text-center">הסכם שכירות לנופש</p>
      <p>נחתם ביום {today}</p>
      <p><strong>המשכיר:</strong> {property.bank_account_name ?? 'בעל הדירה'}</p>
      <p><strong>השוכר:</strong> {form.name} | ת.ז. {form.id_number} | טל׳ {form.phone} | {form.email}</p>
      <p><strong>הנכס:</strong> {property.title}, {property.address}, {property.city}</p>
      <p><strong>תקופת שכירות:</strong> {format(new Date(checkin), 'dd/MM/yyyy')} עד {format(new Date(checkout), 'dd/MM/yyyy')} ({nights} לילות)</p>
      <p><strong>דמי שכירות כוללים:</strong> ₪{totalPrice.toLocaleString()}</p>
      <p><strong>מקדמה ({property.deposit_percent}%):</strong> ₪{depositAmount.toLocaleString()} — תשולם בהעברה בנקאית תוך 48 שעות</p>
      {property.min_nights > 1 && <p><strong>מינימום לילות:</strong> {property.min_nights}</p>}
      <p><strong>שעת כניסה:</strong> {property.checkin_time} | <strong>שעת יציאה:</strong> {property.checkout_time}</p>
      {property.booking_rules_notes && <p><strong>כללים מיוחדים:</strong> {property.booking_rules_notes}</p>}
      <p className="pt-2 border-t">השוכר מצהיר שקרא את תנאי ההסכם ומסכים להם. ביטול ההזמנה יגרור חיוב בהתאם למדיניות הביטול של בעל הדירה.</p>
    </div>
  )
}
