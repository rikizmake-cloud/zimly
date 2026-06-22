import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import BookingForm from './BookingForm'

export default async function BookPage({
  params,
  searchParams,
}: {
  params: { slug: string }
  searchParams: { checkin?: string; checkout?: string }
}) {
  const supabase = await createClient()
  const { data: property } = await supabase
    .from('properties')
    .select('*')
    .eq('slug', params.slug)
    .eq('is_active', true)
    .single()

  if (!property) notFound()
  if (!searchParams.checkin || !searchParams.checkout) {
    return (
      <div className="min-h-screen flex items-center justify-center" dir="rtl">
        <p className="text-gray-500">לא נבחרו תאריכים. <a href={`/p/${params.slug}`} className="text-green-600 underline">חזרה לדירה</a></p>
      </div>
    )
  }

  return (
    <BookingForm
      property={property}
      checkin={searchParams.checkin}
      checkout={searchParams.checkout}
    />
  )
}
