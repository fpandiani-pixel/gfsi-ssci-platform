'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import Link from 'next/link'
import { PHASES } from '@/lib/types'
import { format } from 'date-fns'
import clsx from 'clsx'

const PHASE_ORDER = ['A','B','C','D','E','F','G','MCA'] as const

export default function MyBenchmarksPage() {
  const [benchmarks, setBenchmarks] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    supabase.from('benchmark_overview').select('*').then(({ data }) => {
      setBenchmarks(data || [])
      setLoading(false)
    })
  }, [])

  return (
    <div className="space-y-5 animate-slide-up">
      {loading ? (
        <div className="grid md:grid-cols-2 gap-5">
          {[1,2].map(i => <div key={i} className="card h-64 animate-pulse" />)}
        </div>
      ) : benchmarks.length === 0 ? (
        <div className="card p-12 text-center">
          <CheckCircle2 size={40} className="text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No benchmarks found for your account</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {benchmarks.map(b => {
            const color = b.initiative === 'GFSI' ? 'var(--color-gfsi)' : 'var(--color-ssci)'
            const currentIdx = PHASE_ORDER.indexOf(b.current_phase)
            return (
              <div key={b.id} className="card p-6">
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm"
                      style={{ background: color }}>
                      {b.initiative}
                    </div>
                    <div>
                      <div className="font-semibold text-gray-900">{b.cpo_name}</div>
                      <div className="text-xs text-gray-400">Since {format(new Date(b.start_date), 'd MMM yyyy')}</div>
                    </div>
                  </div>
                  <span className={clsx('text-xs font-medium px-2 py-1 rounded-full',
                    b.status === 'active' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'
                  )}>{b.status}</span>
                </div>

                {/* Phase dots */}
                <div className="mb-5">
                  <div className="flex gap-1.5 items-center mb-2">
                    {PHASE_ORDER.map((p, i) => (
                      <div key={p} className={clsx(
                        'flex-1 h-1.5 rounded-full transition-all',
                        i < currentIdx ? 'opacity-100' : i === currentIdx ? 'opacity-80' : 'opacity-20'
                      )} style={{ background: i <= currentIdx ? color : '#e5e7eb' }} />
                    ))}
                  </div>
                  <div className="text-xs text-gray-500">
                    Current: <strong style={{ color }}>{b.current_phase} — {PHASES[b.current_phase]?.fullName}</strong>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 mb-4">
                  {[
                    { label: 'Open Findings', value: b.open_findings_count, color: '#dc2626' },
                    { label: 'CAPAs', value: b.pending_capas_count, color: '#d97706' },
                    { label: 'Messages', value: b.unread_messages, color: '#7c3aed' },
                  ].map(s => (
                    <div key={s.label} className="text-center p-2 rounded-lg bg-gray-50">
                      <div className="text-lg font-bold" style={{ color: s.value > 0 ? s.color : '#d1d5db' }}>{s.value}</div>
                      <div className="text-xs text-gray-400">{s.label}</div>
                    </div>
                  ))}
                </div>

                <Link href={`/dashboard/benchmarks/${b.id}`}
                  className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg text-sm font-medium text-white"
                  style={{ background: color }}>
                  Open Benchmark <ArrowRight size={14} />
                </Link>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
