import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import HoODashboard from '@/components/dashboard/HoODashboard'
import STMDashboard from '@/components/dashboard/STMDashboard'
import CPODashboard from '@/components/dashboard/CPODashboard'

export default async function DashboardPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles').select('*').eq('id', user.id).single()

  const role = profile?.role || 'cpo'

  if (role === 'hoo' || role === 'admin') return <HoODashboard profile={profile} />
  if (role === 'stm_gfsi' || role === 'stm_ssci') return <STMDashboard profile={profile} />
  return <CPODashboard profile={profile} />
}
