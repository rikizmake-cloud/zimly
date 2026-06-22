import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Building2, Calendar, Eye, Plus } from 'lucide-react'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: propertiesRaw } = await supabase
    .from('properties')
    .select('id, title, city, is_active, slug')
    .eq('owner_id', user!.id)
    .order('created_at', { ascending: false })

  const properties = propertiesRaw as { id: string; title: string; city: string; is_active: boolean; slug: string }[] | null
  const propertyIds = properties?.map(p => p.id) ?? []

  const { count: totalBookings } = await supabase
    .from('bookings')
    .select('id', { count: 'exact', head: true })
    .in('property_id', propertyIds)
    .eq('status', 'confirmed')

  const { count: pendingBookings } = await supabase
    .from('bookings')
    .select('id', { count: 'exact', head: true })
    .in('property_id', propertyIds)
    .in('status', ['pending_approval', 'payment_uploaded'])

  const { count: totalViews } = await supabase
    .from('property_views')
    .select('id', { count: 'exact', head: true })
    .in('property_id', propertyIds)

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-gray-800">לוח הבקרה שלי</h1>
        <Link
          href="/dashboard/properties/new"
          className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2.5 rounded-lg font-medium transition-colors"
        >
          <Plus size={18} />
          הוספת דירה
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="bg-green-100 p-2 rounded-lg"><Building2 size={20} className="text-green-600" /></div>
            <span className="text-gray-500 text-sm">דירות פעילות</span>
          </div>
          <p className="text-3xl font-bold text-gray-800">{properties?.filter(p => p.is_active).length ?? 0}</p>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="bg-teal-100 p-2 rounded-lg"><Calendar size={20} className="text-teal-600" /></div>
            <span className="text-gray-500 text-sm">הזמנות מאושרות</span>
          </div>
          <p className="text-3xl font-bold text-gray-800">{totalBookings ?? 0}</p>
          {(pendingBookings ?? 0) > 0 && (
            <p className="text-xs text-orange-500 mt-1">{pendingBookings} ממתינות לאישור</p>
          )}
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="bg-blue-100 p-2 rounded-lg"><Eye size={20} className="text-blue-600" /></div>
            <span className="text-gray-500 text-sm">סה"כ צפיות</span>
          </div>
          <p className="text-3xl font-bold text-gray-800">{totalViews ?? 0}</p>
        </div>
      </div>

      {/* Properties list */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-700">הדירות שלי</h2>
          <Link href="/dashboard/properties" className="text-sm text-green-600 hover:underline">כל הדירות</Link>
        </div>

        {properties && properties.length > 0 ? (
          <ul className="divide-y divide-gray-50">
            {properties.map(property => (
              <li key={property.id} className="px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                <div>
                  <p className="font-medium text-gray-800">{property.title}</p>
                  <p className="text-sm text-gray-500">{property.city}</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                    property.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                  }`}>
                    {property.is_active ? 'פעילה' : 'מושבתת'}
                  </span>
                  <Link
                    href={`/p/${property.slug}`}
                    target="_blank"
                    className="text-xs text-blue-500 hover:underline"
                  >
                    צפייה
                  </Link>
                  <Link
                    href={`/dashboard/properties/${property.id}`}
                    className="text-xs text-green-600 hover:underline"
                  >
                    עריכה
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="px-6 py-12 text-center text-gray-400">
            <Building2 size={40} className="mx-auto mb-3 opacity-30" />
            <p>עוד לא הוספת דירות</p>
            <Link href="/dashboard/properties/new" className="text-green-600 text-sm font-medium hover:underline mt-2 inline-block">
              הוסף את הדירה הראשונה שלך
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
