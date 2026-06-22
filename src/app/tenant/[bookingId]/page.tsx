'use client'

import { useState } from 'react'
import { Key, MapPin, Church, FileText, Clock, Home } from 'lucide-react'

export default function TenantAreaPage({ params }: { params: { bookingId: string } }) {
  const [step, setStep] = useState<'verify' | 'info'>('verify')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [data, setData] = useState<any>(null)

  async function sendCode() {
    if (!email) return
    setLoading(true)
    const res = await fetch('/api/tenant/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ booking_id: params.bookingId, email, action: 'send' }),
    })
    setLoading(false)
    if (!res.ok) { setError('המייל לא נמצא בהזמנה זו'); return }
    setCodeSent(true)
    setError('')
  }

  async function verifyCode() {
    if (!code) return
    setLoading(true)
    const res = await fetch('/api/tenant/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ booking_id: params.bookingId, email, code, action: 'verify' }),
    })
    const json = await res.json()
    setLoading(false)
    if (!res.ok) { setError('קוד שגוי, נסה שוב'); return }
    setData(json)
    setStep('info')
  }

  if (step === 'verify') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-teal-50 flex items-center justify-center p-4" dir="rtl">
        <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-12 h-12 bg-green-100 rounded-full mb-3">
              <Key size={24} className="text-green-600" />
            </div>
            <h1 className="text-xl font-bold text-gray-800">איזור פרטי לדיירים</h1>
            <p className="text-gray-500 text-sm mt-1">הזן את המייל שבו נרשמת לאימות</p>
          </div>

          <div className="space-y-4">
            {!codeSent ? (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">אימייל</label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="הכנס את האימייל שלך"
                  />
                </div>
                {error && <p className="text-red-500 text-sm">{error}</p>}
                <button
                  onClick={sendCode}
                  disabled={loading}
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-xl transition-colors"
                >
                  {loading ? 'שולח...' : 'שלח קוד אימות'}
                </button>
              </>
            ) : (
              <>
                <p className="text-sm text-gray-600 bg-green-50 border border-green-200 rounded-lg p-3">
                  קוד האימות נשלח ל-<strong>{email}</strong>
                </p>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">קוד אימות</label>
                  <input
                    type="text"
                    value={code}
                    onChange={e => setCode(e.target.value)}
                    maxLength={6}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-center tracking-widest text-lg font-mono focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="000000"
                  />
                </div>
                {error && <p className="text-red-500 text-sm">{error}</p>}
                <button
                  onClick={verifyCode}
                  disabled={loading}
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-xl transition-colors"
                >
                  {loading ? 'מאמת...' : 'כניסה'}
                </button>
                <button onClick={() => { setCodeSent(false); setError('') }} className="w-full text-sm text-gray-500 hover:underline">
                  שלח קוד חדש
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    )
  }

  // Info area
  const { booking, property } = data ?? {}
  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <div className="max-w-lg mx-auto px-4 py-8 space-y-4">
        <div className="text-center mb-6">
          <h1 className="text-xl font-bold text-gray-800">שלום {booking?.tenant_name}!</h1>
          <p className="text-gray-500 text-sm">{property?.title}</p>
        </div>

        {/* שעות כניסה/יציאה */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-3">
            <Clock size={18} className="text-green-600" />
            <h2 className="font-semibold text-gray-700">זמנים</h2>
          </div>
          <div className="flex gap-6 text-sm">
            <div>
              <p className="text-gray-500">כניסה</p>
              <p className="font-semibold">{booking?.checkin_date} בשעה {property?.checkin_time}</p>
            </div>
            <div>
              <p className="text-gray-500">יציאה</p>
              <p className="font-semibold">{booking?.checkout_date} בשעה {property?.checkout_time}</p>
            </div>
          </div>
        </div>

        {/* מפתח */}
        {property?.private_key_instructions && (
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-center gap-2 mb-3">
              <Key size={18} className="text-green-600" />
              <h2 className="font-semibold text-gray-700">המפתח</h2>
            </div>
            <p className="text-sm text-gray-700 leading-relaxed">{property.private_key_instructions}</p>
          </div>
        )}

        {/* הוראות הגעה */}
        {property?.private_directions && (
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-center gap-2 mb-3">
              <MapPin size={18} className="text-green-600" />
              <h2 className="font-semibold text-gray-700">איך מגיעים</h2>
            </div>
            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{property.private_directions}</p>
            {property.private_map_embed_url && (
              <iframe src={property.private_map_embed_url} width="100%" height="200" className="mt-3 rounded-xl border" loading="lazy" />
            )}
          </div>
        )}

        {/* בתי כנסת */}
        {property?.private_synagogue_details && (
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-center gap-2 mb-3">
              <Church size={18} className="text-green-600" />
              <h2 className="font-semibold text-gray-700">בתי כנסת קרובים</h2>
            </div>
            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{property.private_synagogue_details}</p>
          </div>
        )}

        {/* הוראות מיוחדות */}
        {property?.private_special_instructions && (
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-center gap-2 mb-3">
              <FileText size={18} className="text-green-600" />
              <h2 className="font-semibold text-gray-700">הוראות מיוחדות</h2>
            </div>
            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{property.private_special_instructions}</p>
          </div>
        )}

        {/* כתובת הדירה */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-2">
            <Home size={18} className="text-green-600" />
            <h2 className="font-semibold text-gray-700">כתובת</h2>
          </div>
          <p className="text-sm text-gray-700">{property?.address}, {property?.city}</p>
        </div>
      </div>
    </div>
  )
}
