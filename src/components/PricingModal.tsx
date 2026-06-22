import type { Property } from '@/types/database'

const rows = [
  { key: 'price_weeknight', label: 'ימות השבוע' },
  { key: 'price_shabbat_fri', label: 'שישי-שבת (מששישי)' },
  { key: 'price_shabbat_thu', label: 'שישי-שבת (מחמישי)' },
  { key: 'price_holiday', label: 'חגים' },
  { key: 'price_bein_hazmanim', label: 'בין הזמנים' },
  { key: 'price_summer', label: 'קיץ (יולי-אוגוסט)' },
] as const

export default function PricingModal({ property }: { property: Property }) {
  const available = rows.filter(r => property[r.key] != null)

  return (
    <div className="p-6 space-y-3" dir="rtl">
      {available.map(r => (
        <div key={r.key} className="flex justify-between items-center py-2 border-b border-gray-50 last:border-0">
          <span className="text-gray-700">{r.label}</span>
          <span className="font-semibold text-green-700">₪{(property[r.key] as number).toLocaleString()} / לילה</span>
        </div>
      ))}

      {property.discount_nights_threshold && property.discount_percent && (
        <div className="bg-teal-50 rounded-xl p-4 mt-4">
          <p className="text-sm text-teal-700">
            🎉 הנחה של <strong>{property.discount_percent}%</strong> על הזמנות מעל{' '}
            <strong>{property.discount_nights_threshold} לילות</strong>
          </p>
        </div>
      )}

      {property.min_nights > 1 && (
        <p className="text-sm text-gray-500 mt-2">מינימום: {property.min_nights} לילות</p>
      )}
    </div>
  )
}
