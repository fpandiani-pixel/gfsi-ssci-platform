'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { AlertTriangle, Clock, CheckCircle2, ArrowRight, FileText, MessageSquare } from 'lucide-react'
import Link from 'next/link'
import type { Profile, BenchmarkOverview } from '@/lib/types'
import { PHASES } from '@/lib/types'
import { format, differenceInDays } from 'date-fns'
import clsx from 'clsx'

export default function STMDashboard({ profile }: { profile: Profile | null }) {
  const [benchmarks, setBenchmarks] = useState<BenchmarkOverview[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  const initiative = profile?.role === 'stm_gfsi' ? 'GFSI' : 'SSCI'

  useEffect(() => {
    supabase.from('benchmark_overview')
      .select('*')
      .eq('initiative', initiative)
      .then(({ data }) => {
        setBenchmarks(data || [])
        setLoading(false)
      })
  }, [])

  const active = benchmarks.filter(b => b.status === 'active')
  const urgent = benchmarks.filter(b => b.next_deadline && differenceInDays(new Date(b.next_deadline), new Date()) <= 7)

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Welcome, {profile?.full_name?.split(' ')[0]}</h2>
          <p className="text-sm text-gray-500 mt-0.5">{initiative} Technical Manager · {format(new Date(), 'd MMMM yyyy')}</p>
        </div>
        <span className={initiative === 'GFSI' ? 'badge-gfsi text-sm px-3 py-1' : 'badge-ssci text-sm px-3 py-1'}>{initiative}</span>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'My CPOs', value: active.length, color: initiative === 'GFSI' ? 'var(--color-gfsi)' : 'var(--color-ssci)', icon: '🏢' },
          { label: 'Open Findings', value: benchmarks.reduce((s,b) => s+b.open_findings_count,0), color: '#dc2626', icon: '⚠️' },
          { label: 'Pending CAPAs', value: benchmarks.reduce((s,b) => s+b.pending_capas_count,0), color: '#d97706', icon: '📋' },
          { label: 'Unread Messages', value: benchmarks.reduce((s,b) => s+b.unread_messages,0), color: '#7c3aed', icon: '💬' },
        ].map(k => (
          <div key={k.label} className="card p-5">
            <div className="text-2xl mb-2">{k.icon}</div>
            <div className="text-2xl font-bold text-gray-900">{loading ? '—' : k.value}</div>
            <div className="text-sm text-gray-500 mt-0.5">{k.label}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Urgent items */}
        <div className="card p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <AlertTriangle size={16} className="text-amber-500" /> Urgent — Next 7 Days
          </h3>
          {urgent.length === 0 ? (
            <div className="flex flex-col items-center py-6 text-center">
              <CheckCircle2 size={28} className="text-green-500 mb-2" />
              <p className="text-sm text-gray-400">No urgent deadlines</p>
            </div>
          ) : (
            <div className="space-y-2">
              {urgent.map(b => {
                const days = differenceInDays(new Date(b.next_deadline!), new Date())
                return (
                  <Link key={b.id} href={`/dashboard/benchmarks/${b.id}`}
                    className="flex items-center gap-3 p-3 rounded-lg bg-amber-50 hover:bg-amber-100 transition">
                    <span className={`phase-badge phase-${b.current_phase}`}>{b.current_phase}</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{b.cpo_name}</div>
                      <div className="text-xs text-amber-700">
                        {days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? 'Due today' : `${days}d remaining`}
                      </div>
                    </div>
                    <ArrowRight size={12} className="text-gray-400" />
                  </Link>
                )
              })}
            </div>
          )}
        </div>

        {/* My pipeline */}
        <div className="card p-6">
          <h3 className="font-semibold text-gray-900 mb-4">My CPO Pipeline</h3>
          {loading ? (
            <div className="space-y-2">
              {[1,2,3,4].map(i => <div key={i} className="h-12 bg-gray-50 rounded-lg animate-pulse" />)}
            </div>
          ) : (
            <div className="space-y-2">
              {active.slice(0, 6).map(b => (
                <Link key={b.id} href={`/dashboard/benchmarks/${b.id}`}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition group">
                  <span className={`phase-badge phase-${b.current_phase}`}>{b.current_phase}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900 truncate">{b.cpo_name}</div>
                    <div className="text-xs text-gray-400">{PHASES[b.current_phase]?.fullName}</div>
                  </div>
                  {b.open_findings_count > 0 && (
                    <span className="text-xs text-red-500 font-medium">{b.open_findings_count} findings</span>
                  )}
                  <ArrowRight size={12} className="text-gray-300 group-hover:text-gray-500" />
                </Link>
              ))}
            </div>
          )}
          <Link href="/dashboard/pipeline" className="mt-3 flex items-center gap-1 text-xs text-blue-600 hover:underline">
            Full pipeline view <ArrowRight size={10} />
          </Link>
        </div>
      </div>
    </div>
  )
}
