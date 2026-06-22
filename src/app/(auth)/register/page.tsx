'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '', password2: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (form.password !== form.password2) {
      setError('הסיסמאות אינן תואמות')
      return
    }
    if (form.password.length < 8) {
      setError('סיסמה חייבת להכיל לפחות 8 תווים')
      return
    }

    setLoading(true)
    const supabase = createClient()

    const { error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: { full_name: form.full_name, phone: form.phone },
      },
    })

    if (error) {
      setError(error.message === 'User already registered' ? 'אימייל זה כבר רשום במערכת' : 'שגיאה בהרשמה, נסה שוב')
      setLoading(false)
      return
    }

    router.push('/dashboard')
    router.refresh()
  }

  const field = (key: keyof typeof form, label: string, type = 'text', placeholder = '') => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <input
        type={type}
        value={form[key]}
        onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
        required={key !== 'phone'}
        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-green-500"
        placeholder={placeholder}
      />
    </div>
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-teal-50 flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-green-700">Zimly</h1>
          <p className="text-gray-500 mt-1">הרשמה כבעל דירה</p>
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          {field('full_name', 'שם מלא', 'text', 'ישראל ישראלי')}
          {field('email', 'אימייל', 'email', 'example@gmail.com')}
          {field('phone', 'טלפון (אופציונלי)', 'tel', '050-0000000')}
          {field('password', 'סיסמה (לפחות 8 תווים)', 'password', '••••••••')}
          {field('password2', 'אימות סיסמה', 'password', '••••••••')}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-semibold py-3 rounded-lg transition-colors"
          >
            {loading ? 'נרשם...' : 'הרשמה'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          כבר יש לך חשבון?{' '}
          <Link href="/login" className="text-green-600 font-medium hover:underline">
            כניסה
          </Link>
        </p>
      </div>
    </div>
  )
}
