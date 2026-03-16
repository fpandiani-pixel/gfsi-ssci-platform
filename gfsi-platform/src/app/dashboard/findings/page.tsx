'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { AlertTriangle, ChevronDown, ChevronRight, Sparkles, Plus, CheckCircle2 } from 'lucide-react'
import type { Finding } from '@/lib/types'
import { format } from 'date-fns'
import clsx from 'clsx'
import Link from 'next/link'

export default function FindingsPage() {
  const [findings, setFindings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [filter, setFilter] = useState<string>('open')
  const supabase = createClient()

  useEffect(() => {
    supabase
      .from('findings')
      .select('*, criterion:criteria(*), stm_author:profiles(*), capas(*), benchmark:benchmarks(*, cpo:cpos(*))')
      .order('raised_at', { ascending: false })
      .then(({ data }) => { setFindings(data || []); setLoading(false) })
  }, [])

  const filtered = findings.filter(f => {
    if (filter === 'open') return f.status === 'open'
    if (filter === 'capa') return f.status === 'capa_submitted' || f.status === 'capa_accepted'
    if (filter === 'closed') return f.status === 'closed'
    return true
  })

  const counts = {
    all: findings.length,
    open: findings.filter(f => f.status === 'open').length,
    capa: findings.filter(f => f.status === 'capa_submitted' || f.status === 'capa_accepted').length,
    closed: findings.filter(f => f.status === 'closed').length,
  }

  return (
    <div className="space-y-5 animate-slide-up">
      {/* Summary */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { key: 'all', label: 'Total', color: '#3668f5' },
          { key: 'open', label: 'Open', color: '#dc2626' },
          { key: 'capa', label: 'CAPA in progress', color: '#d97706' },
          { key: 'closed', label: 'Closed', color: '#059669' },
        ].map(s => (
          <button key={s.key} onClick={() => setFilter(s.key)}
            className={clsx('card p-4 text-left transition', filter === s.key ? 'ring-2' : 'hover:shadow-md')}
            style={filter === s.key ? { ringColor: s.color } : {}}>
            <div className="text-2xl font-bold mb-0.5" style={{ color: s.color }}>{loading ? '—' : counts[s.key as keyof typeof counts]}</div>
            <div className="text-xs text-gray-500">{s.label}</div>
          </button>
        ))}
      </div>

      {/* Findings list */}
      <div className="space-y-3">
        {loading ? (
          Array(4).fill(0).map((_, i) => <div key={i} className="card h-16 animate-pulse" />)
        ) : filtered.length === 0 ? (
          <div className="card p-12 text-center">
            <CheckCircle2 size={40} className="text-green-400 mx-auto mb-3" />
            <p className="text-gray-500">No findings in this category</p>
          </div>
        ) : filtered.map(f => (
          <div key={f.id} className="card overflow-hidden">
            <button
              onClick={() => setExpanded(expanded === f.id ? null : f.id)}
              className="w-full flex items-center gap-4 p-5 text-left hover:bg-gray-50 transition">
              {/* Classification badge */}
              <div className={clsx('flex-shrink-0 px-2.5 py-1 rounded-lg text-xs font-bold uppercase',
                f.classification === 'major' ? 'bg-red-100 text-red-700' :
                f.classification === 'minor' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
              )}>
                {f.classification}
              </div>

              {/* Main info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="font-medium text-gray-900">{f.title}</span>
                  {f.ai_drafted && (
                    <span className="inline-flex items-center gap-1 text-xs text-purple-500 bg-purple-50 px-1.5 py-0.5 rounded">
                      <Sparkles size={10} /> AI
                    </span>
                  )}
                </div>
                <div className="text-xs text-gray-400">
                  {f.benchmark?.cpo?.name} · {f.benchmark?.initiative} · 
                  {f.criterion && ` Criterion ${f.criterion.criterion_number}`}
                  {` · Raised ${format(new Date(f.raised_at), 'd MMM yyyy')}`}
                </div>
              </div>

              {/* Status & CAPAs */}
              <div className="flex items-center gap-3 flex-shrink-0">
                {f.capas?.length > 0 && (
                  <span className="text-xs text-gray-400">{f.capas.length} CAPA{f.capas.length > 1 ? 's' : ''}</span>
                )}
                <span className={clsx('text-xs font-medium px-2.5 py-1 rounded-full',
                  f.status === 'open' ? 'bg-red-50 text-red-600' :
                  f.status === 'capa_submitted' ? 'bg-amber-50 text-amber-700' :
                  f.status === 'capa_accepted' ? 'bg-blue-50 text-blue-700' : 'bg-green-50 text-green-700'
                )}>
                  {f.status.replace(/_/g, ' ')}
                </span>
                <Link href={`/dashboard/benchmarks/${f.benchmark_id}`}
                  onClick={e => e.stopPropagation()}
                  className="text-xs text-blue-600 hover:underline">
                  Benchmark →
                </Link>
                {expanded === f.id ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
              </div>
            </button>

            {/* Expanded */}
            {expanded === f.id && (
              <div className="border-t border-gray-100 p-5 bg-gray-50 animate-fade-in">
                <p className="text-sm text-gray-700 leading-relaxed mb-5">{f.description}</p>

                {/* CAPAs */}
                {f.capas?.length > 0 && (
                  <div className="mb-4">
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Corrective Action Plans</h4>
                    <div className="space-y-3">
                      {f.capas.map((capa: any, idx: number) => (
                        <div key={capa.id} className="bg-white rounded-xl border border-gray-100 p-4">
                          <div className="flex items-start justify-between gap-3 mb-2">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-medium text-gray-400">CAPA #{idx + 1}</span>
                              <span className={clsx('text-xs font-medium px-2 py-0.5 rounded-full',
                                capa.status === 'accepted' || capa.status === 'closed' ? 'bg-green-100 text-green-700' :
                                capa.status === 'rejected' ? 'bg-red-100 text-red-700' :
                                capa.status === 'submitted' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
                              )}>
                                {capa.status}
                              </span>
                            </div>
                            {capa.due_date && (
                              <span className="text-xs text-gray-400">Due: {format(new Date(capa.due_date), 'd MMM yyyy')}</span>
                            )}
                          </div>
                          <p className="text-sm text-gray-700 mb-2">{capa.description}</p>
                          {capa.ai_suggestion && (
                            <div className="flex items-start gap-2 p-3 rounded-lg bg-purple-50 border border-purple-100">
                              <Sparkles size={12} className="text-purple-500 mt-0.5 flex-shrink-0" />
                              <div>
                                <div className="text-xs font-medium text-purple-700 mb-1">AI Suggestion</div>
                                <p className="text-xs text-purple-600">{capa.ai_suggestion}</p>
                              </div>
                            </div>
                          )}
                          {capa.stm_assessment && (
                            <div className="mt-2 p-2.5 rounded-lg bg-gray-50 text-xs text-gray-600">
                              <strong>STM:</strong> {capa.stm_assessment}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  <button className="px-3 py-1.5 text-xs font-medium rounded-lg bg-white border border-gray-200 hover:border-gray-300 transition">
                    Add CAPA
                  </button>
                  {f.status === 'capa_submitted' && (
                    <button className="px-3 py-1.5 text-xs font-medium rounded-lg bg-green-600 text-white hover:bg-green-700 transition">
                      Accept CAPA
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
