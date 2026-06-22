import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .single() as { data: { full_name: string } | null }

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      {/* Header */}
      <header className="bg-green-700 text-white shadow">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/dashboard" className="text-xl font-bold tracking-wide">Zimly</Link>
          <div className="flex items-center gap-6">
            <Link href="/dashboard/properties" className="text-sm hover:text-green-200 transition-colors">הדירות שלי</Link>
            <Link href="/dashboard/bookings" className="text-sm hover:text-green-200 transition-colors">הזמנות</Link>
            <span className="text-sm text-green-200">שלום, {profile?.full_name}</span>
            <form action="/api/auth/logout" method="POST">
              <button type="submit" className="text-sm hover:text-green-200 transition-colors">יציאה</button>
            </form>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  )
}
