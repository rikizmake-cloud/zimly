'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { addMonths, format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isBefore, isAfter, isSameDay, startOfDay, differenceInDays } from 'date-fns'
import { he } from 'date-fns/locale'
import type { Property } from '@/types/database'

type Props = {
  property: Property
  blockedDates: string[]
  onClose: () => void
}

const DAY_NAMES = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש']

export default function BookingCalendar({ property, blockedDates, onClose }: Props) {
  const router = useRouter()
  const [month, setMonth] = useState(startOfMonth(new Date()))
  const [checkin, setCheckin] = useState<Date | null>(null)
  const [checkout, setCheckout] = useState<Date | null>(null)
  const [error, setError] = useState('')

  const blocked = new Set(blockedDates)
  const today = startOfDay(new Date())

  const days = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) })
  const startOffset = startOfMonth(month).getDay()

  function isBlocked(d: Date) {
    return blocked.has(format(d, 'yyyy-MM-dd')) || isBefore(d, today)
  }

  function isSelected(d: Date) {
    if (checkin && isSameDay(d, checkin)) return true
    if (checkout && isSameDay(d, checkout)) return true
    if (checkin && checkout && isAfter(d, checkin) && isBefore(d, checkout)) return true
    return false
  }

  function hasBlockedBetween(from: Date, to: Date) {
    let d = new Date(from)
    d.setDate(d.getDate() + 1)
    while (isBefore(d, to)) {
      if (blocked.has(format(d, 'yyyy-MM-dd'))) return true
      d.setDate(d.getDate() + 1)
    }
    return false
  }

  function handleDayClick(d: Date) {
    if (isBlocked(d)) return
    setError('')

    if (!checkin || (checkin && checkout)) {
      setCheckin(d)
      setCheckout(null)
      return
    }

    if (isSameDay(d, checkin)) { setCheckin(null); return }

    if (isBefore(d, checkin)) {
      setCheckin(d)
      setCheckout(null)
      return
    }

    if (hasBlockedBetween(checkin, d)) {
      setError('יש תאריכים תפוסים בטווח שבחרת')
      return
    }

    const nights = differenceInDays(d, checkin)
    if (nights < property.min_nights) {
      setError(`מינימום ${property.min_nights} לילות`)
      return
    }

    setCheckout(d)
  }

  function handleContinue() {
    if (!checkin || !checkout) return
    const params = new URLSearchParams({
      checkin: format(checkin, 'yyyy-MM-dd'),
      checkout: format(checkout, 'yyyy-MM-dd'),
    })
    router.push(`/book/${property.slug}?${params}`)
  }

  const nights = checkin && checkout ? differenceInDays(checkout, checkin) : 0

  return (
    <div className="p-6" dir="rtl">
      {/* Month navigation */}
      <div className="flex items-center justify-between mb-4">
        <button onClick={() => setMonth(m => addMonths(m, 1))} className="p-1 hover:bg-gray-100 rounded-lg">←</button>
        <span className="font-medium text-gray-800">{format(month, 'MMMM yyyy', { locale: he })}</span>
        <button
          onClick={() => setMonth(m => addMonths(m, -1))}
          disabled={isBefore(addMonths(month, -1), startOfMonth(today))}
          className="p-1 hover:bg-gray-100 rounded-lg disabled:opacity-30"
        >→</button>
      </div>

      {/* Day names */}
      <div className="grid grid-cols-7 mb-1">
        {DAY_NAMES.map(d => (
          <div key={d} className="text-center text-xs text-gray-400 py-1">{d}</div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-0.5">
        {Array.from({ length: startOffset }).map((_, i) => <div key={`e${i}`} />)}
        {days.map(d => {
          const bl = isBlocked(d)
          const sel = isSelected(d)
          const isStart = checkin && isSameDay(d, checkin)
          const isEnd = checkout && isSameDay(d, checkout)

          return (
            <button
              key={d.toISOString()}
              onClick={() => handleDayClick(d)}
              disabled={bl}
              className={`
                h-9 w-full rounded-lg text-sm transition-colors
                ${bl ? 'text-gray-300 cursor-not-allowed line-through' : 'hover:bg-green-50'}
                ${sel && !isStart && !isEnd ? 'bg-green-100 text-green-800 rounded-none' : ''}
                ${isStart || isEnd ? 'bg-green-600 text-white font-semibold' : ''}
                ${!bl && !sel ? 'text-gray-700' : ''}
              `}
            >
              {format(d, 'd')}
            </button>
          )
        })}
      </div>

      {/* Summary */}
      <div className="mt-4 pt-4 border-t border-gray-100">
        {error && <p className="text-red-500 text-sm mb-3">{error}</p>}

        {checkin && !checkout && (
          <p className="text-sm text-gray-600">
            כניסה: <strong>{format(checkin, 'dd/MM/yyyy')}</strong> — בחר תאריך יציאה
          </p>
        )}

        {checkin && checkout && (
          <div className="space-y-3">
            <div className="flex justify-between text-sm text-gray-700">
              <span>כניסה: <strong>{format(checkin, 'dd/MM/yyyy')}</strong></span>
              <span>יציאה: <strong>{format(checkout, 'dd/MM/yyyy')}</strong></span>
            </div>
            <p className="text-sm text-gray-500">{nights} לילות</p>
            <button
              onClick={handleContinue}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-xl transition-colors"
            >
              המשך להרשמה →
            </button>
          </div>
        )}

        {!checkin && (
          <p className="text-sm text-gray-400 text-center">בחרו תאריך כניסה</p>
        )}
      </div>
    </div>
  )
}
