'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Users, Search, ArrowRight, Globe, CheckCircle2, Clock, XCircle } from 'lucide-react'
import clsx from 'clsx'
import Link from 'next/link'

const statusIcon: Record<string, React.ReactNode> = {
  recognized: <CheckCircle2 size={12} className="text-green-500" />,
  conditional: <Clock size={12} className="text-amber-500" />,
  not_recognized: <XCircle size={12} className="text-gray-300" />,
  suspended: <XCircle size={12} className="text-red-500" />,
}

export default function CPOsPage() {
  const [cpos, setCpos] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const supabase = createClient()

  useEffect(() => {
    supabase.from('cpos').select('*').order('name').then(({ data }) => {
      setCpos(data || [])
      setLoading(false)
    })
  }, [])

  const filtered = cpos.filter(c => {
    if (search && !c.name.toLowerCase().includes(search.toLowerCase()) && !c.short_code.toLowerCase().includes(search.toLowerCase())) return false
    if (filter === 'gfsi') return c.initiative === 'GFSI' || c.initiative === 'BOTH'
    if (filter === 'ssci') return c.initiative === 'SSCI' || c.initiative === 'BOTH'
    if (filter === 'both') return c.initiative === 'BOTH'
    return true
  })

  return (
    <div className="space-y-5 animate-slide-up">
      <div className="card p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search CPO name or code…"
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        {[['all','All CPOs'],['gfsi','GFSI'],['ssci','SSCI'],['both','Both initiatives']].map(([v,l]) => (
          <button key={v} onClick={() => setFilter(v)}
            className={clsx('px-3 py-2 text-sm rounded-lg transition',
              filter === v ? 'bg-gray-900 text-white' : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
            )}>
            {l}
          </button>
        ))}
        <span className="text-sm text-gray-400 ml-auto">{filtered.length} CPOs</span>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? Array(6).fill(0).map((_, i) => <div key={i} className="card h-36 animate-pulse" />) :
        filtered.map(cpo => (
          <div key={cpo.id} className="card p-5 hover:shadow-md transition group">
            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold text-white flex-shrink-0"
                style={{ background: cpo.initiative === 'GFSI' ? 'var(--color-gfsi)' : cpo.initiative === 'SSCI' ? 'var(--color-ssci)' : '#7c3aed' }}>
                {cpo.short_code.slice(0,2)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-gray-900 truncate">{cpo.name}</div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className={clsx(cpo.initiative === 'GFSI' ? 'badge-gfsi' : cpo.initiative === 'SSCI' ? 'badge-ssci' : 'badge-both')}>
                    {cpo.initiative}
                  </span>
                  {cpo.country && (
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                      <Globe size={10} /> {cpo.country}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-3">
              {[
                { label: 'GFSI', status: cpo.recognition_status_gfsi },
                { label: 'SSCI', status: cpo.recognition_status_ssci },
              ].map(({ label, status }) => (
                <div key={label} className="flex items-center gap-1.5 p-2 rounded-lg bg-gray-50">
                  {statusIcon[status] || statusIcon.not_recognized}
                  <span className="text-xs text-gray-600">{label}</span>
                  <span className="text-xs text-gray-400 capitalize ml-auto">{status?.replace('_',' ')}</span>
                </div>
              ))}
            </div>

            {cpo.contact_name && (
              <div className="text-xs text-gray-400 truncate mb-2">{cpo.contact_name} · {cpo.contact_email}</div>
            )}

            <Link href={`/dashboard/cpos/${cpo.id}`}
              className="flex items-center gap-1 text-xs text-blue-600 hover:underline opacity-0 group-hover:opacity-100 transition">
              View full profile <ArrowRight size={10} />
            </Link>
          </div>
        ))}
      </div>
    </div>
  )
}
