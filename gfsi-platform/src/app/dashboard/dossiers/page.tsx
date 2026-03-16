'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Gavel, Sparkles, CheckCircle2, Clock, ArrowRight } from 'lucide-react'
import { format } from 'date-fns'
import clsx from 'clsx'
import Link from 'next/link'

export default function DossiersPage() {
  const [dossiers, setDossiers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    supabase.from('sc_dossiers')
      .select('*, benchmark:benchmarks(*, cpo:cpos(*))')
      .order('created_at', { ascending: false })
      .then(({ data }) => { setDossiers(data || []); setLoading(false) })
  }, [])

  return (
    <div className="space-y-5 animate-slide-up">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">Steering Committee dossiers and voting records</p>
        <button className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white"
          style={{ background: 'linear-gradient(135deg, #1a3587, #3668f5)' }}>
          <Sparkles size={14} /> Generate AI Dossier
        </button>
      </div>

      {loading ? (
        Array(3).fill(0).map((_, i) => <div key={i} className="card h-24 animate-pulse" />)
      ) : dossiers.length === 0 ? (
        <div className="card p-12 text-center">
          <Gavel size={40} className="text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 mb-2">No dossiers yet</p>
          <p className="text-sm text-gray-400">Dossiers are generated at Phase G (SC Decision)</p>
        </div>
      ) : dossiers.map(d => (
        <div key={d.id} className="card p-6 hover:shadow-md transition">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
                style={{ background: d.benchmark?.initiative === 'GFSI' ? 'var(--color-gfsi)' : 'var(--color-ssci)' }}>
                G
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-900">{d.benchmark?.cpo?.name}</span>
                  <span className={d.benchmark?.initiative === 'GFSI' ? 'badge-gfsi' : 'badge-ssci'}>
                    {d.benchmark?.initiative}
                  </span>
                  {d.ai_generated && (
                    <span className="flex items-center gap-1 text-xs text-purple-500 bg-purple-50 px-2 py-0.5 rounded-full">
                      <Sparkles size={10} /> AI generated
                    </span>
                  )}
                </div>
                <div className="text-sm text-gray-500 mt-0.5">
                  Created {format(new Date(d.created_at), 'd MMM yyyy')}
                  {d.submitted_at && ` · Submitted ${format(new Date(d.submitted_at), 'd MMM')}`}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {d.sc_vote ? (
                <div className="flex items-center gap-2">
                  <span className={clsx('px-3 py-1.5 rounded-full text-sm font-semibold',
                    d.sc_vote === 'approved' ? 'bg-green-100 text-green-700' :
                    d.sc_vote === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                  )}>
                    {d.sc_vote === 'approved' ? '✓ Approved' : d.sc_vote === 'rejected' ? '✗ Rejected' : '⏸ Deferred'}
                  </span>
                  {d.sc_vote_date && <span className="text-xs text-gray-400">{format(new Date(d.sc_vote_date), 'd MMM yyyy')}</span>}
                </div>
              ) : d.submitted_at ? (
                <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 text-sm font-medium">
                  <Clock size={14} /> Awaiting vote
                </span>
              ) : (
                <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-100 text-gray-600 text-sm">
                  Draft
                </span>
              )}

              <Link href={`/dashboard/benchmarks/${d.benchmark_id}`}
                className="flex items-center gap-1 text-sm text-blue-600 hover:underline">
                View <ArrowRight size={12} />
              </Link>
            </div>
          </div>

          {d.stm_recommendation && (
            <div className="mt-4 p-3 rounded-lg bg-gray-50 text-sm text-gray-700">
              <strong className="text-gray-500 text-xs uppercase tracking-wide">STM Recommendation · </strong>
              {d.stm_recommendation}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
