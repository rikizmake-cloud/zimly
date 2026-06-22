import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import PropertyPageClient from './PropertyPageClient'

export default async function PropertyPage({ params }: { params: { slug: string } }) {
  const supabase = await createClient()

  const { data: property } = await supabase
    .from('properties')
    .select('*')
    .eq('slug', params.slug)
    .eq('is_active', true)
    .single()

  if (!property) notFound()

  const { data: images } = await supabase
    .from('property_images')
    .select('*')
    .eq('property_id', property.id)
    .order('sort_order')

  const { data: blockedDates } = await supabase
    .from('blocked_dates')
    .select('date')
    .eq('property_id', property.id)

  // ספירת צפייה
  await supabase.from('property_views').insert({ property_id: property.id })

  return (
    <PropertyPageClient
      property={property}
      images={images ?? []}
      blockedDates={blockedDates?.map(d => d.date) ?? []}
    />
  )
}
