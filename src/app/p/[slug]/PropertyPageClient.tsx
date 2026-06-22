'use client'

import { useState } from 'react'
import type { Property, PropertyImage } from '@/types/database'
import { MapPin, Bed, Home, Waves, Car, Trees, UtensilsCrossed, Wind, Church, Bus, ShoppingCart, ChevronLeft, ChevronRight, X, Calendar, MessageCircle } from 'lucide-react'
import BookingCalendar from '@/components/BookingCalendar'
import PropertyChatbot from '@/components/PropertyChatbot'
import PricingModal from '@/components/PricingModal'

type Props = {
  property: Property
  images: PropertyImage[]
  blockedDates: string[]
}

const AMENITY_ICONS: Record<string, { icon: React.ReactNode; label: string }> = {
  has_pool: { icon: <Waves size={16} />, label: 'בריכה' },
  has_yard: { icon: <Trees size={16} />, label: 'חצר' },
  has_balcony: { icon: <Home size={16} />, label: 'מרפסת' },
  has_ac: { icon: <Wind size={16} />, label: 'מיזוג' },
  has_parking: { icon: <Car size={16} />, label: 'חניה' },
  has_kitchen: { icon: <UtensilsCrossed size={16} />, label: 'מטבח' },
  has_sukka: { icon: <Home size={16} />, label: 'סוכה' },
  has_shabbat_urn: { icon: <Home size={16} />, label: 'מיחם שבת' },
  has_stove: { icon: <Home size={16} />, label: 'פלטה' },
  has_linen: { icon: <Bed size={16} />, label: 'מצעים' },
  has_towels: { icon: <Home size={16} />, label: 'מגבות' },
  near_synagogue: { icon: <Church size={16} />, label: 'ליד בית כנסת' },
  near_public_transport: { icon: <Bus size={16} />, label: 'תחב"צ קרוב' },
  near_supermarket: { icon: <ShoppingCart size={16} />, label: 'סופר קרוב' },
}

const PERIOD_LABELS: Record<string, string> = {
  shabbat: 'שבתות', holidays: 'חגים', bein_hazmanim: 'בין הזמנים',
  weekends: 'סופ"ש', all_year: 'כל השנה', one_time: 'חד פעמי',
}

export default function PropertyPageClient({ property, images, blockedDates }: Props) {
  const [galleryOpen, setGalleryOpen] = useState(false)
  const [galleryIdx, setGalleryIdx] = useState(0)
  const [showPricing, setShowPricing] = useState(false)
  const [showBooking, setShowBooking] = useState(false)
  const [showChat, setShowChat] = useState(false)

  const cover = images.find(i => i.is_cover) ?? images[0]
  const minPrice = Math.min(...[
    property.price_weeknight, property.price_shabbat_fri, property.price_shabbat_thu,
    property.price_holiday, property.price_summer, property.price_bein_hazmanim,
  ].filter(Boolean) as number[])

  const activeAmenities = Object.entries(AMENITY_ICONS).filter(([key]) => property[key as keyof Property])

  return (
    <div className="min-h-screen bg-white" dir="rtl">
      {/* Hero */}
      <div className="relative h-72 md:h-96 bg-gray-200 overflow-hidden">
        {cover ? (
          <img src={cover.url} alt={property.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            <Home size={64} />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />

        {/* כותרת על התמונה */}
        <div className="absolute bottom-0 right-0 p-6 text-white">
          <h1 className="text-2xl md:text-3xl font-bold">{property.title}</h1>
          <div className="flex items-center gap-1 mt-1 text-white/80">
            <MapPin size={14} />
            <span className="text-sm">{property.city}{property.area ? ` · ${property.area}` : ''}</span>
          </div>
        </div>

        {images.length > 1 && (
          <button
            onClick={() => setGalleryOpen(true)}
            className="absolute bottom-4 left-4 bg-white/90 hover:bg-white text-gray-700 text-sm px-3 py-1.5 rounded-full font-medium transition-colors"
          >
            כל התמונות ({images.length})
          </button>
        )}
      </div>

      {/* Main Content */}
      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Quick stats */}
        <div className="flex flex-wrap gap-6 mb-6 pb-6 border-b border-gray-100">
          {property.num_rooms && (
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-800">{property.num_rooms}</p>
              <p className="text-xs text-gray-500">חדרים</p>
            </div>
          )}
          {property.num_mattresses && (
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-800">{property.num_mattresses}</p>
              <p className="text-xs text-gray-500">מזרונים</p>
            </div>
          )}
          {property.num_rooms_closed && (
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-800">{property.num_rooms_closed}</p>
              <p className="text-xs text-gray-500">חדרים לזוג</p>
            </div>
          )}
          {property.size_sqm && (
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-800">{property.size_sqm}</p>
              <p className="text-xs text-gray-500">מ"ר</p>
            </div>
          )}
          {minPrice && (
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">₪{minPrice.toLocaleString()}</p>
              <p className="text-xs text-gray-500">החל מ-ללילה</p>
            </div>
          )}
        </div>

        {/* תיאור */}
        {property.description && (
          <div className="mb-6">
            <p className="text-gray-700 leading-relaxed">{property.description}</p>
          </div>
        )}

        {/* תקופות */}
        {property.active_periods.length > 0 && (
          <div className="mb-6">
            <h2 className="font-semibold text-gray-700 mb-3">תקופות השכרה</h2>
            <div className="flex flex-wrap gap-2">
              {property.active_periods.map(p => (
                <span key={p} className="bg-green-50 border border-green-200 text-green-700 text-sm px-3 py-1 rounded-full">
                  {PERIOD_LABELS[p] ?? p}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* מאפיינים */}
        {activeAmenities.length > 0 && (
          <div className="mb-6">
            <h2 className="font-semibold text-gray-700 mb-3">מה כלול</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {activeAmenities.map(([key, { icon, label }]) => {
                const extraInfo =
                  key === 'near_synagogue' && property.synagogue_distance_meters ? ` (~${property.synagogue_distance_meters}מ')` :
                  key === 'near_public_transport' && property.transport_distance_meters ? ` (~${property.transport_distance_meters}מ')` :
                  key === 'near_supermarket' && property.supermarket_distance_meters ? ` (~${property.supermarket_distance_meters}מ')` :
                  key === 'has_linen' && property.linen_extra_cost ? ' (בתשלום)' : ''
                return (
                  <div key={key} className="flex items-center gap-2 text-sm text-gray-700 bg-gray-50 rounded-lg px-3 py-2">
                    <span className="text-green-600">{icon}</span>
                    <span>{label}{extraInfo}</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* מידע נוסף */}
        {property.extra_info && (
          <div className="mb-6 bg-teal-50 rounded-xl p-4">
            <p className="text-teal-800 text-sm leading-relaxed">{property.extra_info}</p>
          </div>
        )}

        {/* שעות כניסה/יציאה */}
        <div className="flex gap-6 text-sm text-gray-600 mb-8 bg-gray-50 rounded-xl p-4">
          <div><span className="font-medium">כניסה:</span> {property.checkin_time}</div>
          <div><span className="font-medium">יציאה:</span> {property.checkout_time}</div>
          {property.min_nights > 1 && <div><span className="font-medium">מינימום:</span> {property.min_nights} לילות</div>}
        </div>

        {/* כפתורי פעולה */}
        <div className="flex flex-col sm:flex-row gap-3 sticky bottom-4">
          <button
            onClick={() => setShowBooking(true)}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-lg"
          >
            <Calendar size={20} />
            בחרו תאריכים וסגרו
          </button>
          <button
            onClick={() => setShowPricing(true)}
            className="px-5 py-3 border-2 border-green-600 text-green-600 hover:bg-green-50 font-medium rounded-xl transition-colors"
          >
            מחירון
          </button>
          <button
            onClick={() => setShowChat(true)}
            className="px-5 py-3 border-2 border-teal-500 text-teal-600 hover:bg-teal-50 font-medium rounded-xl transition-colors flex items-center gap-2"
          >
            <MessageCircle size={18} />
            שאלות
          </button>
        </div>
      </div>

      {/* Gallery Modal */}
      {galleryOpen && (
        <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center">
          <button onClick={() => setGalleryOpen(false)} className="absolute top-4 left-4 text-white"><X size={28} /></button>
          <button
            onClick={() => setGalleryIdx(i => (i + 1) % images.length)}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-white bg-white/20 rounded-full p-2"
          >
            <ChevronLeft size={24} />
          </button>
          <img src={images[galleryIdx]?.url} alt="" className="max-h-[85vh] max-w-[90vw] object-contain rounded-lg" />
          <button
            onClick={() => setGalleryIdx(i => (i - 1 + images.length) % images.length)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white bg-white/20 rounded-full p-2"
          >
            <ChevronRight size={24} />
          </button>
          <p className="absolute bottom-6 text-white/60 text-sm">{galleryIdx + 1} / {images.length}</p>
        </div>
      )}

      {/* Booking Calendar Modal */}
      {showBooking && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
              <h2 className="font-semibold text-gray-800">בחירת תאריכים</h2>
              <button onClick={() => setShowBooking(false)}><X size={20} /></button>
            </div>
            <BookingCalendar property={property} blockedDates={blockedDates} onClose={() => setShowBooking(false)} />
          </div>
        </div>
      )}

      {/* Pricing Modal */}
      {showPricing && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h2 className="font-semibold text-gray-800">מחירון</h2>
              <button onClick={() => setShowPricing(false)}><X size={20} /></button>
            </div>
            <PricingModal property={property} />
          </div>
        </div>
      )}

      {/* Chatbot */}
      {showChat && (
        <PropertyChatbot property={property} onClose={() => setShowChat(false)} />
      )}
    </div>
  )
}
