'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { AlertTriangle, CheckCircle2, Clock, TrendingUp, Activity, Users, Zap, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import type { Profile, BenchmarkOverview } from '@/lib/types'
import { PHASES } from '@/lib/types'
import { format, differenceInDays } from 'date-fns'
import clsx from 'clsx'

const PHASE_ORDER: (keyof typeof PHASES)[] = ['A','B','C','D','E','F','G','MCA']

export default function HoODashboard({ profile }: { profile: Profile | null }) {
  const [benchmarks, setBenchmarks] = useState<BenchmarkOverview[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    supabase.from('benchmark_overview').select('*').then(({ data }) => {
      setBenchmarks(data || [])
      setLoading(false)
    })
  }, [])

  const gfsi = benchmarks.filter(b => b.initiative === 'GFSI')
  const ssci = benchmarks.filter(b => b.initiative === 'SSCI')
  const active = benchmarks.filter(b => b.status === 'active')
  const overdue = benchmarks.filter(b => b.next_deadline && differenceInDays(new Date(b.next_deadline), new Date()) < 0)
  const openFindings = benchmarks.reduce((sum, b) => sum + b.open_findings_count, 0)
  const pendingCapas = benchmarks.reduce((sum, b) => sum + b.pending_capas_count, 0)

  // Phase distribution
  const phaseDist = PHASE_ORDER.map(phase => ({
    phase,
    label: PHASES[phase].fullName,
    count: active.filter(b => b.current_phase === phase).length,
  }))

  const maxPhaseCount = Math.max(...phaseDist.map(p => p.count), 1)

  const kpis = [
    { label: 'Active Benchmarks', value: active.length, sub: `${gfsi.filter(b=>b.status==='active').length} GFSI · ${ssci.filter(b=>b.status==='active').length} SSCI`, color: '#3668f5', icon: Activity },
    { label: 'Open Findings', value: openFindings, sub: 'Across all CPOs', color: '#dc2626', icon: AlertTriangle },
    { label: 'Pending CAPAs', value: pendingCapas, sub: 'Awaiting STM review', color: '#d97706', icon: Clock },
    { label: 'Overdue Items', value: overdue.length, sub: 'Deadlines passed', color: '#7c3aed', icon: TrendingUp },
  ]

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Executive Overview</h2>
          <p className="text-sm text-gray-500 mt-0.5">GFSI × SSCI — {format(new Date(), 'd MMMM yyyy')}</p>
        </div>
        <div className="flex gap-2">
          <span className="badge-gfsi">GFSI {gfsi.length} CPOs</span>
          <span className="badge-ssci">SSCI {ssci.length} CPOs</span>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(k => {
          const Icon = k.icon
          return (
            <div key={k.label} className="card p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="p-2 rounded-lg" style={{ background: k.color + '15' }}>
                  <Icon size={16} style={{ color: k.color }} />
                </div>
              </div>
              <div className="text-3xl font-bold text-gray-900 mb-1">{loading ? '—' : k.value}</div>
              <div className="text-sm font-medium text-gray-700">{k.label}</div>
              <div className="text-xs text-gray-400 mt-0.5">{k.sub}</div>
            </div>
          )
        })}
      </div>

      {/* Two-col layout */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Phase distribution - 2/3 */}
        <div className="lg:col-span-2 card p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-semibold text-gray-900">Pipeline by Phase</h3>
            <div className="flex gap-3 text-xs">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{background:'var(--color-gfsi)'}} />GFSI</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{background:'var(--color-ssci)'}} />SSCI</span>
            </div>
          </div>
          <div className="space-y-3">
            {phaseDist.map(p => {
              const gfsiCount = gfsi.filter(b => b.status === 'active' && b.current_phase === p.phase).length
              const ssciCount = ssci.filter(b => b.status === 'active' && b.current_phase === p.phase).length
              const total = gfsiCount + ssciCount
              return (
                <div key={p.phase} className="flex items-center gap-3">
                  <div className="w-16 flex-shrink-0">
                    <span className={`phase-badge phase-${p.phase} text-xs`}>{p.phase}</span>
                  </div>
                  <div className="text-xs text-gray-500 w-36 flex-shrink-0 truncate">{p.label}</div>
                  <div className="flex-1 h-5 bg-gray-100 rounded-full overflow-hidden flex">
                    {gfsiCount > 0 && (
                      <div 
                        className="h-full rounded-l-full transition-all"
                        style={{ width: `${(gfsiCount / maxPhaseCount) * 80}%`, background: 'var(--color-gfsi)' }}
                      />
                    )}
                    {ssciCount > 0 && (
                      <div 
                        className="h-full transition-all"
                        style={{ width: `${(ssciCount / maxPhaseCount) * 80}%`, background: 'var(--color-ssci)', marginLeft: gfsiCount > 0 ? '2px' : 0 }}
                      />
                    )}
                  </div>
                  <div className="text-sm font-semibold text-gray-700 w-6 text-right">{total}</div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Alerts panel - 1/3 */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Attention Required</h3>
            <Zap size={14} className="text-amber-500" />
          </div>
          {loading ? (
            <div className="space-y-2">
              {[1,2,3].map(i => <div key={i} className="h-14 rounded-lg bg-gray-50 animate-pulse" />)}
            </div>
          ) : overdue.length === 0 && openFindings === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <CheckCircle2 size={32} className="text-green-500 mb-2" />
              <p className="text-sm text-gray-500">All clear — no urgent items</p>
            </div>
          ) : (
            <div className="space-y-2">
              {overdue.map(b => (
                <Link key={b.id} href={`/dashboard/benchmarks/${b.id}`}
                  className="flex items-start gap-3 p-3 rounded-lg bg-red-50 hover:bg-red-100 transition group">
                  <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-800 truncate">{b.cpo_name}</div>
                    <div className="text-xs text-red-600">Deadline overdue · Phase {b.current_phase}</div>
                  </div>
                  <ArrowRight size={12} className="text-gray-400 group-hover:text-red-500 mt-1 flex-shrink-0" />
                </Link>
              ))}
              {benchmarks
                .filter(b => b.next_deadline && differenceInDays(new Date(b.next_deadline), new Date()) <= 14 && differenceInDays(new Date(b.next_deadline), new Date()) >= 0)
                .slice(0, 4)
                .map(b => (
                  <Link key={b.id + 'warn'} href={`/dashboard/benchmarks/${b.id}`}
                    className="flex items-start gap-3 p-3 rounded-lg bg-amber-50 hover:bg-amber-100 transition group">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-800 truncate">{b.cpo_name}</div>
                      <div className="text-xs text-amber-700">
                        Due in {differenceInDays(new Date(b.next_deadline!), new Date())}d · Phase {b.current_phase}
                      </div>
                    </div>
                    <ArrowRight size={12} className="text-gray-400 group-hover:text-amber-500 mt-1 flex-shrink-0" />
                  </Link>
                ))
              }
            </div>
          )}
          <Link href="/dashboard/pipeline" className="mt-4 flex items-center gap-1 text-xs text-blue-600 hover:underline">
            View full pipeline <ArrowRight size={10} />
          </Link>
        </div>
      </div>

      {/* Active benchmarks table */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">Active Benchmarks</h3>
          <Link href="/dashboard/pipeline" className="text-xs text-blue-600 hover:underline flex items-center gap-1">
            View all <ArrowRight size={10} />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">CPO</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Initiative</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Phase</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">STM</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Findings</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Next Deadline</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                Array(5).fill(0).map((_, i) => (
                  <tr key={i}>
                    {Array(7).fill(0).map((_, j) => (
                      <td key={j} className="px-4 py-4"><div className="h-4 bg-gray-100 rounded animate-pulse" /></td>
                    ))}
                  </tr>
                ))
              ) : active.slice(0, 8).map(b => {
                const daysToDeadline = b.next_deadline ? differenceInDays(new Date(b.next_deadline), new Date()) : null
                return (
                  <tr key={b.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-3.5">
                      <div className="font-medium text-gray-900">{b.cpo_name}</div>
                      <div className="text-xs text-gray-400">{b.cpo_code}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={b.initiative === 'GFSI' ? 'badge-gfsi' : 'badge-ssci'}>{b.initiative}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`phase-badge phase-${b.current_phase}`}>{b.current_phase}</span>
                    </td>
                    <td className="px-4 py-3.5 text-gray-600">{b.stm_name || '—'}</td>
                    <td className="px-4 py-3.5">
                      {b.open_findings_count > 0 ? (
                        <span className="inline-flex items-center gap-1 text-red-600 font-medium">
                          <AlertTriangle size={12} /> {b.open_findings_count}
                        </span>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {b.next_deadline ? (
                        <span className={clsx('text-xs font-medium', 
                          daysToDeadline !== null && daysToDeadline < 0 ? 'text-red-600' :
                          daysToDeadline !== null && daysToDeadline <= 7 ? 'text-amber-600' : 'text-gray-600'
                        )}>
                          {daysToDeadline !== null && daysToDeadline < 0 
                            ? `${Math.abs(daysToDeadline)}d overdue`
                            : daysToDeadline !== null ? `In ${daysToDeadline}d`
                            : format(new Date(b.next_deadline), 'd MMM')}
                        </span>
                      ) : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-3.5">
                      <Link href={`/dashboard/benchmarks/${b.id}`} 
                        className="text-blue-600 hover:text-blue-800 text-xs font-medium">
                        View →
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
