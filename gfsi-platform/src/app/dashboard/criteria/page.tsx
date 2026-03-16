'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { BookOpen, Search, ChevronDown, ChevronRight, Sparkles } from 'lucide-react'
import clsx from 'clsx'

export default function CriteriaPage() {
  const [versions, setVersions] = useState<any[]>([])
  const [criteria, setCriteria] = useState<any[]>([])
  const [selectedVersion, setSelectedVersion] = useState<string>('')
  const [search, setSearch] = useState('')
  const [expandedChapter, setExpandedChapter] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    supabase.from('bmrs_versions').select('*').order('published_at', { ascending: false })
      .then(({ data }) => {
        setVersions(data || [])
        if (data?.[0]) setSelectedVersion(data[0].id)
      })
  }, [])

  useEffect(() => {
    if (!selectedVersion) return
    supabase.from('criteria').select('*').eq('bmrs_version_id', selectedVersion)
      .order('criterion_number')
      .then(({ data }) => { setCriteria(data || []); setLoading(false) })
  }, [selectedVersion])

  const filtered = criteria.filter(c =>
    !search || c.title.toLowerCase().includes(search.toLowerCase()) ||
    c.description.toLowerCase().includes(search.toLowerCase()) ||
    c.criterion_number.includes(search)
  )

  const chapters = [...new Set(filtered.map(c => c.chapter))]

  return (
    <div className="space-y-5 animate-slide-up">
      {/* Version selector & search */}
      <div className="card p-4 flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2">
          <BookOpen size={16} className="text-gray-400" />
          <select value={selectedVersion} onChange={e => setSelectedVersion(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
            {versions.map(v => (
              <option key={v.id} value={v.id}>
                {v.version_label} {v.is_active ? '(Active)' : '(Archived)'}
              </option>
            ))}
          </select>
        </div>
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search criteria…"
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <span className="text-sm text-gray-400">{filtered.length} criteria</span>
      </div>

      {/* Stats row */}
      {!loading && (
        <div className="flex gap-4 text-sm">
          {[
            { label: 'GFSI criteria', count: criteria.filter(c => c.initiative === 'GFSI').length, color: 'var(--color-gfsi)' },
            { label: 'SSCI criteria', count: criteria.filter(c => c.initiative === 'SSCI').length, color: 'var(--color-ssci)' },
            { label: 'Both', count: criteria.filter(c => c.initiative === 'BOTH').length, color: '#7c3aed' },
          ].map(s => (
            <div key={s.label} className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
              <span className="text-gray-600">{s.count} {s.label}</span>
            </div>
          ))}
        </div>
      )}

      {/* Chapters */}
      {loading ? (
        Array(4).fill(0).map((_, i) => <div key={i} className="card h-14 animate-pulse" />)
      ) : chapters.map(chapter => {
        const chapterCriteria = filtered.filter(c => c.chapter === chapter)
        const isOpen = expandedChapter === chapter

        return (
          <div key={chapter} className="card overflow-hidden">
            <button
              onClick={() => setExpandedChapter(isOpen ? null : chapter)}
              className="w-full flex items-center gap-4 p-5 hover:bg-gray-50 transition">
              <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-sm font-bold text-gray-700">
                {chapterCriteria.length}
              </div>
              <span className="flex-1 text-left font-semibold text-gray-900">{chapter}</span>
              <div className="flex gap-2">
                {['GFSI','SSCI','BOTH'].map(init => {
                  const count = chapterCriteria.filter(c => c.initiative === init).length
                  return count > 0 ? (
                    <span key={init} className={clsx('text-xs px-1.5 py-0.5 rounded',
                      init === 'GFSI' ? 'badge-gfsi' : init === 'SSCI' ? 'badge-ssci' : 'text-purple-600 bg-purple-50 font-semibold'
                    )}>
                      {init} {count}
                    </span>
                  ) : null
                })}
              </div>
              {isOpen ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
            </button>

            {isOpen && (
              <div className="border-t border-gray-100 divide-y divide-gray-50 animate-fade-in">
                {chapterCriteria.map(c => (
                  <div key={c.id} className="px-6 py-4 hover:bg-gray-50 transition">
                    <div className="flex items-start gap-3">
                      <code className="text-xs font-mono text-gray-400 bg-gray-100 px-2 py-1 rounded flex-shrink-0">
                        {c.criterion_number}
                      </code>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium text-gray-900">{c.title}</span>
                          <span className={clsx('text-xs',
                            c.initiative === 'GFSI' ? 'badge-gfsi' : c.initiative === 'SSCI' ? 'badge-ssci' : 'text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded-full font-semibold text-xs'
                          )}>{c.initiative}</span>
                        </div>
                        <p className="text-sm text-gray-600 leading-relaxed">{c.description}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
