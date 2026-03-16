'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Search, Filter, ArrowRight, AlertTriangle, Clock } from 'lucide-react'
import Link from 'next/link'
import type { BenchmarkOverview, BenchmarkPhase, BenchmarkStatus } from '@/lib/types'
import { PHASES } from '@/lib/types'
import { format, differenceInDays } from 'date-fns'
import clsx from 'clsx'

const PHASES_LIST: BenchmarkPhase[] = ['A','B','C','D','E','F','G','MCA']
const STATUS_OPTIONS: BenchmarkStatus[] = ['active','on_hold','completed','cancelled']

export default function PipelinePage() {
  const [benchmarks, setBenchmarks] = useState<BenchmarkOverview[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterInitiative, setFilterInitiative] = useState<string>('all')
  const [filterPhase, setFilterPhase] = useState<string>('all')
  const [filterStatus, setFilterStatus] = useState<string>('active')
  const supabase = createClient()

  useEffect(() => {
    supabase.from('benchmark_overview').select('*').then(({ data }) => {
      setBenchmarks(data || [])
      setLoading(false)
    })
  }, [])

  const filtered = benchmarks.filter(b => {
    if (search && !b.cpo_name.toLowerCase().includes(search.toLowerCase()) && !b.cpo_code.toLowerCase().includes(search.toLowerCase())) return false
    if (filterInitiative !== 'all' && b.initiative !== filterInitiative) return false
    if (filterPhase !== 'all' && b.current_phase !== filterPhase) return false
    if (filterStatus !== 'all' && b.status !== filterStatus) return false
    return true
  })

  return (
    <div className="space-y-5 animate-slide-up">
      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search CPO name or code…"
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        
        {[
          { label: 'Initiative', value: filterInitiative, set: setFilterInitiative, options: [['all','All'], ['GFSI','GFSI'], ['SSCI','SSCI']] },
          { label: 'Phase', value: filterPhase, set: setFilterPhase, options: [['all','All phases'], ...PHASES_LIST.map(p => [p, `Phase ${p}`])] },
          { label: 'Status', value: filterStatus, set: setFilterStatus, options: [['all','All'], ...STATUS_OPTIONS.map(s => [s, s.replace('_',' ')])] },
        ].map(f => (
          <select key={f.label} value={f.value} onChange={e => f.set(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
            {f.options.map(([val, label]) => <option key={val} value={val}>{label}</option>)}
          </select>
        ))}

        <span className="text-sm text-gray-400">{filtered.length} benchmarks</span>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">CPO</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Initiative</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Phase</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">STM</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Findings / CAPAs</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Next Deadline</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                Array(6).fill(0).map((_, i) => (
                  <tr key={i}>{Array(8).fill(0).map((_, j) => (
                    <td key={j} className="px-4 py-4"><div className="h-4 bg-gray-100 rounded animate-pulse" /></td>
                  ))}</tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-gray-400">No benchmarks match your filters</td>
                </tr>
              ) : filtered.map(b => {
                const daysToDeadline = b.next_deadline ? differenceInDays(new Date(b.next_deadline), new Date()) : null
                const isOverdue = daysToDeadline !== null && daysToDeadline < 0
                const isWarning = daysToDeadline !== null && daysToDeadline >= 0 && daysToDeadline <= 14

                return (
                  <tr key={b.id} className={clsx('hover:bg-gray-50 transition', isOverdue && 'bg-red-50/30')}>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-gray-900">{b.cpo_name}</div>
                      <div className="text-xs text-gray-400">{b.cpo_code}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={b.initiative === 'GFSI' ? 'badge-gfsi' : 'badge-ssci'}>{b.initiative}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className={`phase-badge phase-${b.current_phase}`}>{b.current_phase}</span>
                        <span className="text-xs text-gray-500 hidden xl:block">{PHASES[b.current_phase]?.fullName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={clsx('text-xs font-medium capitalize', 
                        b.status === 'active' ? 'text-green-600' :
                        b.status === 'on_hold' ? 'text-amber-600' :
                        b.status === 'completed' ? 'text-gray-400' : 'text-red-400'
                      )}>
                        {b.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-gray-600 text-sm">{b.stm_name || '—'}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        {b.open_findings_count > 0 && (
                          <span className="flex items-center gap-1 text-xs text-red-600 font-medium">
                            <AlertTriangle size={11} /> {b.open_findings_count}
                          </span>
                        )}
                        {b.pending_capas_count > 0 && (
                          <span className="flex items-center gap-1 text-xs text-amber-600 font-medium">
                            <Clock size={11} /> {b.pending_capas_count}
                          </span>
                        )}
                        {b.open_findings_count === 0 && b.pending_capas_count === 0 && (
                          <span className="text-gray-300 text-xs">—</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      {b.next_deadline ? (
                        <span className={clsx('text-xs font-medium',
                          isOverdue ? 'text-red-600' : isWarning ? 'text-amber-600' : 'text-gray-600'
                        )}>
                          {isOverdue ? `${Math.abs(daysToDeadline!)}d overdue` 
                            : daysToDeadline === 0 ? 'Today'
                            : `${format(new Date(b.next_deadline), 'd MMM')}`}
                        </span>
                      ) : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-3.5">
                      <Link href={`/dashboard/benchmarks/${b.id}`}
                        className="text-blue-600 hover:text-blue-800 text-xs font-medium flex items-center gap-1">
                        Open <ArrowRight size={10} />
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
