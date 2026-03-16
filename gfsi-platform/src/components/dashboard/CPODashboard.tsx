'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { ArrowRight, CheckCircle2, Clock, AlertTriangle, FileText, MessageSquare } from 'lucide-react'
import Link from 'next/link'
import type { Profile, BenchmarkOverview } from '@/lib/types'
import { PHASES } from '@/lib/types'
import { format, differenceInDays } from 'date-fns'
import clsx from 'clsx'

const PHASE_STEPS = ['A','B','C','D','E','F','G','MCA'] as const

export default function CPODashboard({ profile }: { profile: Profile | null }) {
  const [benchmarks, setBenchmarks] = useState<BenchmarkOverview[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    supabase.from('benchmark_overview').select('*').then(({ data }) => {
      setBenchmarks(data || [])
      setLoading(false)
    })
  }, [])

  const gfsiBenchmark = benchmarks.find(b => b.initiative === 'GFSI')
  const ssciBenchmark = benchmarks.find(b => b.initiative === 'SSCI')

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-gray-900">Welcome, {profile?.full_name?.split(' ')[0]}</h2>
        <p className="text-sm text-gray-500 mt-0.5">CPO Portal · {format(new Date(), 'd MMMM yyyy')}</p>
      </div>

      {/* Benchmark status cards */}
      <div className="grid md:grid-cols-2 gap-6">
        {[
          { initiative: 'GFSI' as const, benchmark: gfsiBenchmark, color: 'var(--color-gfsi)', bgColor: 'var(--color-gfsi-light)' },
          { initiative: 'SSCI' as const, benchmark: ssciBenchmark, color: 'var(--color-ssci)', bgColor: 'var(--color-ssci-light)' },
        ].map(({ initiative, benchmark, color, bgColor }) => (
          <div key={initiative} className="card p-6">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <div className="w-1 h-8 rounded-full" style={{ background: color }} />
                <div>
                  <div className="font-semibold text-gray-900">{initiative}</div>
                  <div className="text-xs text-gray-400">
                    {initiative === 'GFSI' ? 'Global Food Safety Initiative' : 'Sustainable Supply Chain Initiative'}
                  </div>
                </div>
              </div>
              {benchmark ? (
                <span className="text-xs font-medium px-2 py-1 rounded-full" 
                  style={{ background: bgColor, color }}>
                  Active
                </span>
              ) : (
                <span className="text-xs text-gray-400">Not enrolled</span>
              )}
            </div>

            {benchmark ? (
              <>
                {/* Phase progress */}
                <div className="mb-5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-gray-500 font-medium">Current Phase</span>
                    <span className="text-xs font-semibold" style={{ color }}>
                      {benchmark.current_phase} — {PHASES[benchmark.current_phase]?.fullName}
                    </span>
                  </div>
                  <div className="flex gap-1">
                    {PHASE_STEPS.map(p => {
                      const phaseIdx = PHASE_STEPS.indexOf(p)
                      const currentIdx = PHASE_STEPS.indexOf(benchmark.current_phase as typeof PHASE_STEPS[number])
                      const isDone = phaseIdx < currentIdx
                      const isCurrent = phaseIdx === currentIdx
                      return (
                        <div key={p} className="flex-1 flex flex-col items-center gap-1">
                          <div className={clsx(
                            'w-full h-1.5 rounded-full transition-all',
                            isDone ? 'opacity-100' : isCurrent ? 'opacity-70' : 'opacity-20'
                          )} style={{ background: isDone || isCurrent ? color : '#e5e7eb' }} />
                          <span className={clsx('text-xs', isCurrent ? 'font-bold' : 'text-gray-300')} 
                            style={{ color: isCurrent ? color : undefined }}>{p}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-3 mb-4">
                  {[
                    { label: 'Findings', value: benchmark.open_findings_count, color: '#dc2626' },
                    { label: 'CAPAs', value: benchmark.pending_capas_count, color: '#d97706' },
                    { label: 'Messages', value: benchmark.unread_messages, color: '#7c3aed' },
                  ].map(s => (
                    <div key={s.label} className="text-center p-2 rounded-lg bg-gray-50">
                      <div className="text-lg font-bold" style={{ color: s.value > 0 ? s.color : '#9ca3af' }}>{s.value}</div>
                      <div className="text-xs text-gray-400">{s.label}</div>
                    </div>
                  ))}
                </div>

                {/* Next deadline */}
                {benchmark.next_deadline && (
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-50 mb-4">
                    <Clock size={14} className="text-amber-600 flex-shrink-0" />
                    <div>
                      <span className="text-xs font-medium text-amber-800">Next deadline: </span>
                      <span className="text-xs text-amber-700">
                        {format(new Date(benchmark.next_deadline), 'd MMM yyyy')} 
                        ({differenceInDays(new Date(benchmark.next_deadline), new Date())}d)
                      </span>
                    </div>
                  </div>
                )}

                <Link href={`/dashboard/benchmarks/${benchmark.id}`}
                  className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg text-sm font-medium text-white transition"
                  style={{ background: color }}>
                  Open Benchmark <ArrowRight size={14} />
                </Link>
              </>
            ) : (
              <div className="flex flex-col items-center py-8 text-center">
                <div className="w-12 h-12 rounded-full flex items-center justify-center mb-3" style={{ background: bgColor }}>
                  <FileText size={20} style={{ color }} />
                </div>
                <p className="text-sm text-gray-500 mb-4">No active {initiative} benchmark</p>
                <button className="text-sm font-medium px-4 py-2 rounded-lg border transition hover:opacity-80"
                  style={{ borderColor: color, color }}>
                  Apply for {initiative}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { href: '/dashboard/benchmarks', icon: CheckCircle2, label: 'Submit Self-Assessment', color: '#3668f5' },
            { href: '/dashboard/findings', icon: AlertTriangle, label: 'Respond to Findings', color: '#dc2626' },
            { href: '/dashboard/documents', icon: FileText, label: 'Upload Documents', color: '#059669' },
            { href: '/dashboard/messages', icon: MessageSquare, label: 'Message STM', color: '#7c3aed' },
          ].map(a => {
            const Icon = a.icon
            return (
              <Link key={a.href} href={a.href}
                className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-100 hover:border-gray-200 hover:shadow-sm transition text-center">
                <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: a.color + '15' }}>
                  <Icon size={18} style={{ color: a.color }} />
                </div>
                <span className="text-xs font-medium text-gray-700">{a.label}</span>
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
