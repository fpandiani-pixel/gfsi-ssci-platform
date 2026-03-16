import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { differenceInDays } from 'date-fns'

export async function GET(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles').select('role').eq('id', user.id).single()

  // Fetch upcoming deadlines
  const { data: deadlines } = await supabase
    .from('deadlines')
    .select('*, benchmark:benchmarks(*, cpo:cpos(name, short_code))')
    .eq('is_resolved', false)
    .gte('due_date', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)) // last 7 days
    .order('due_date')

  const notifications = (deadlines || []).map(d => {
    const daysLeft = differenceInDays(new Date(d.due_date), new Date())
    return {
      id: d.id,
      type: daysLeft < 0 ? 'overdue' : daysLeft <= 7 ? 'urgent' : 'upcoming',
      title: d.title,
      benchmarkId: d.benchmark_id,
      cpoName: d.benchmark?.cpo?.name,
      dueDate: d.due_date,
      daysLeft,
      phase: d.phase,
    }
  })

  // Fetch unread messages count
  const { count: unreadCount } = await supabase
    .from('messages')
    .select('*', { count: 'exact', head: true })
    .eq('is_read', false)
    .neq('sender_id', user.id)

  return NextResponse.json({
    notifications,
    unreadMessages: unreadCount || 0,
    counts: {
      overdue: notifications.filter(n => n.type === 'overdue').length,
      urgent: notifications.filter(n => n.type === 'urgent').length,
      upcoming: notifications.filter(n => n.type === 'upcoming').length,
    }
  })
}
