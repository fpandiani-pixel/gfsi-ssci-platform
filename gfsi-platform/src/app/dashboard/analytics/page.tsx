'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { BarChart3, TrendingUp, Clock, CheckCircle2 } from 'lucide-react'
import { PHASES } from '@/lib/types'
import type { BenchmarkPhase } from '@/lib/types'
import clsx from 'clsx'

const PHASE_ORDER: BenchmarkPhase[] = ['A','B','C','D','E','F','G','MCA']

export default function AnalyticsPage() {
  const [benchmarks, setBenchmarks] = useState<any[]>([])
  const [findings, setFindings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    Promise.all([
      supabase.from('benchmark_overview').select('*'),
      supabase.from('findings').select('*'),
    ]).then(([b, f]) => {
      setBenchmarks(b.data || [])
      setFindings(f.data || [])
      setLoading(false)
    })
  }, [])

  const gfsi = benchmarks.filter(b => b.initiative === 'GFSI')
  const ssci = benchmarks.filter(b => b.initiative === 'SSCI')

  const phaseDistGFSI = PHASE_ORDER.map(p => ({
    phase: p, count: gfsi.filter(b => b.current_phase === p && b.status === 'active').length
  }))
  const phaseDistSSCI = PHASE_ORDER.map(p => ({
    phase: p, count: ssci.filter(b => b.current_phase === p && b.status === 'active').length
  }))

  const maxBar = Math.max(...[...phaseDistGFSI, ...phaseDistSSCI].map(p => p.count), 1)

  const findingStats = {
    total: findings.length,
    major: findings.filter(f => f.classification === 'major').length,
    minor: findings.filter(f => f.classification === 'minor').length,
    obs: findings.filter(f => f.classification === 'observation').length,
    closed: findings.filter(f => f.status === 'closed').length,
  }

  return (
    <div className="space-y-6 animate-slide-up">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Benchmarks', value: benchmarks.length, sub: `${gfsi.length} GFSI + ${ssci.length} SSCI`, color: '#3668f5' },
          { label: 'Active', value: benchmarks.filter(b=>b.status==='active').length, sub: 'Currently in progress', color: '#059669' },
          { label: 'Completed', value: benchmarks.filter(b=>b.status==='completed').length, sub: 'Successfully closed', color: '#6b7280' },
          { label: 'Finding Resolution', value: findingStats.total ? `${Math.round(findingStats.closed/findingStats.total*100)}%` : '—', sub: `${findingStats.closed}/${findingStats.total} closed`, color: '#d97706' },
        ].map(k => (
          <div key={k.label} className="card p-5">
            <div className="text-3xl font-bold mb-1" style={{ color: k.color }}>{loading ? '—' : k.value}</div>
            <div className="text-sm font-medium text-gray-700">{k.label}</div>
            <div className="text-xs text-gray-400 mt-0.5">{k.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Phase distribution charts */}
        {[
          { title: 'GFSI Pipeline by Phase', data: phaseDistGFSI, color: 'var(--color-gfsi)' },
          { title: 'SSCI Pipeline by Phase', data: phaseDistSSCI, color: 'var(--color-ssci)' },
        ].map(chart => (
          <div key={chart.title} className="card p-6">
            <h3 className="font-semibold text-gray-900 mb-5">{chart.title}</h3>
            <div className="space-y-3">
              {chart.data.map(p => (
                <div key={p.phase} className="flex items-center gap-3">
                  <span className={`phase-badge phase-${p.phase} text-xs flex-shrink-0`}>{p.phase}</span>
                  <div className="text-xs text-gray-400 w-28 flex-shrink-0">{PHASES[p.phase]?.fullName}</div>
                  <div className="flex-1 h-4 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${(p.count / maxBar) * 100}%`, background: chart.color, minWidth: p.count > 0 ? '8px' : '0' }} />
                  </div>
                  <span className="text-sm font-bold text-gray-700 w-5 text-right">{p.count}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Findings breakdown */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 mb-5">Findings Analysis</h3>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'Total Findings', value: findingStats.total, color: '#3668f5' },
            { label: 'Major', value: findingStats.major, color: '#dc2626' },
            { label: 'Minor', value: findingStats.minor, color: '#d97706' },
            { label: 'Observations', value: findingStats.obs, color: '#6b7280' },
            { label: 'Closed', value: findingStats.closed, color: '#059669' },
          ].map(s => (
            <div key={s.label} className="p-4 rounded-xl text-center" style={{ background: s.color + '10' }}>
              <div className="text-2xl font-bold mb-1" style={{ color: s.color }}>{loading ? '—' : s.value}</div>
              <div className="text-xs text-gray-500">{s.label}</div>
              {findingStats.total > 0 && s.label !== 'Total Findings' && (
                <div className="text-xs mt-1 font-medium" style={{ color: s.color }}>
                  {Math.round(s.value / findingStats.total * 100)}%
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Common CPOs summary */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Common CPOs (GFSI × SSCI)</h3>
        <p className="text-sm text-gray-500 mb-4">
          CPOs participating in both GFSI and SSCI benchmarking processes — highest coordination opportunity.
        </p>
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'GFSI only', count: benchmarks.filter(b=>b.cpo_initiative==='GFSI').length, color: 'var(--color-gfsi)' },
            { label: 'SSCI only', count: benchmarks.filter(b=>b.cpo_initiative==='SSCI').length, color: 'var(--color-ssci)' },
            { label: 'Both', count: benchmarks.filter(b=>b.cpo_initiative==='BOTH').length, color: '#7c3aed' },
          ].map(s => (
            <div key={s.label} className="p-4 rounded-xl border-2 text-center" style={{ borderColor: s.color + '40', background: s.color + '08' }}>
              <div className="text-3xl font-bold mb-1" style={{ color: s.color }}>{loading ? '—' : s.count}</div>
              <div className="text-sm text-gray-500">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
