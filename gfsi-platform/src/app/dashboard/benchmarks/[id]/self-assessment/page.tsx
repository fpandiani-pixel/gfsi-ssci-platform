'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Sparkles, CheckCircle2, AlertTriangle, Clock, ChevronDown, ChevronRight, Save, Send } from 'lucide-react'
import { useParams } from 'next/navigation'
import clsx from 'clsx'

const ALIGNMENT_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  aligned: { bg: '#dcfce7', text: '#15803d', label: 'Aligned' },
  partial: { bg: '#fef3c7', text: '#d97706', label: 'Partial' },
  not_aligned: { bg: '#fee2e2', text: '#dc2626', label: 'Not Aligned' },
  pending: { bg: '#f3f4f6', text: '#6b7280', label: 'Pending' },
}

export default function SelfAssessmentPage() {
  const params = useParams()
  const benchmarkId = params.id as string
  const [benchmark, setBenchmark] = useState<any>(null)
  const [criteria, setCriteria] = useState<any[]>([])
  const [responses, setResponses] = useState<Record<string, any>>({})
  const [expanded, setExpanded] = useState<string | null>(null)
  const [analyzing, setAnalyzing] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    const load = async () => {
      const { data: bm } = await supabase
        .from('benchmarks')
        .select('*, cpo:cpos(*)')
        .eq('id', benchmarkId)
        .single()
      setBenchmark(bm)

      if (bm?.bmrs_version_id) {
        const { data: crit } = await supabase
          .from('criteria')
          .select('*')
          .eq('bmrs_version_id', bm.bmrs_version_id)
          .order('criterion_number')
        setCriteria(crit || [])
      }

      const { data: existing } = await supabase
        .from('self_assessments')
        .select('*')
        .eq('benchmark_id', benchmarkId)

      const map: Record<string, any> = {}
      existing?.forEach(r => { map[r.criterion_id] = r })
      setResponses(map)
      setLoading(false)
    }
    load()
  }, [benchmarkId])

  const updateResponse = (criterionId: string, field: string, value: any) => {
    setResponses(prev => ({
      ...prev,
      [criterionId]: { ...prev[criterionId], [field]: value }
    }))
  }

  const runAIAnalysis = async (criterion: any) => {
    const response = responses[criterion.id]?.response_text
    if (!response?.trim()) return
    setAnalyzing(criterion.id)

    try {
      const res = await fetch('/api/ai/gap-detection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          criterionText: `${criterion.criterion_number} — ${criterion.title}: ${criterion.description}`,
          cpoResponse: response
        })
      })
      const result = await res.json()
      setResponses(prev => ({
        ...prev,
        [criterion.id]: {
          ...prev[criterion.id],
          alignment_score: result.alignment,
          ai_confidence_score: result.confidence,
          ai_flags: result.gaps,
          ai_strengths: result.strengths,
          ai_recommendation: result.recommendation,
        }
      }))
    } catch (e) {
      console.error(e)
    }
    setAnalyzing(null)
  }

  const saveResponses = async () => {
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()

    for (const [criterionId, resp] of Object.entries(responses)) {
      if (!resp?.response_text) continue
      await supabase.from('self_assessments').upsert({
        benchmark_id: benchmarkId,
        criterion_id: criterionId,
        response_text: resp.response_text,
        alignment_score: resp.alignment_score || 'pending',
        ai_confidence_score: resp.ai_confidence_score,
        ai_flags: resp.ai_flags,
        last_updated_at: new Date().toISOString(),
      })
    }
    setSaving(false)
  }

  const chapters = [...new Set(criteria.map(c => c.chapter))]
  const completedCount = Object.values(responses).filter(r => r?.response_text?.trim()).length
  const alignedCount = Object.values(responses).filter(r => r?.alignment_score === 'aligned').length

  if (loading) {
    return (
      <div className="space-y-4">
        {Array(5).fill(0).map((_, i) => <div key={i} className="card h-16 animate-pulse" />)}
      </div>
    )
  }

  const initiative = benchmark?.initiative
  const color = initiative === 'GFSI' ? 'var(--color-gfsi)' : 'var(--color-ssci)'

  return (
    <div className="space-y-5 animate-slide-up">
      {/* Header */}
      <div className="card p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Self-Assessment</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              {benchmark?.cpo?.name} · {initiative} · Phase B — Desktop Review
            </p>
          </div>
          <button onClick={saveResponses} disabled={saving}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50"
            style={{ background: color }}>
            <Save size={14} /> {saving ? 'Saving…' : 'Save Progress'}
          </button>
        </div>

        {/* Progress bar */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs text-gray-500 mb-1.5">
            <span>{completedCount}/{criteria.length} criteria completed</span>
            <span>{alignedCount} aligned · {completedCount - alignedCount} pending review</span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all duration-500"
              style={{ width: `${criteria.length ? (completedCount / criteria.length) * 100 : 0}%`, background: color }} />
          </div>
        </div>

        {/* Legend */}
        <div className="flex gap-4 mt-4">
          {Object.entries(ALIGNMENT_COLORS).map(([key, val]) => (
            <div key={key} className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: val.text }} />
              <span className="text-xs text-gray-500">{val.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Criteria by chapter */}
      {chapters.map(chapter => {
        const chapterCriteria = criteria.filter(c => c.chapter === chapter)
        const chapterComplete = chapterCriteria.filter(c => responses[c.id]?.response_text?.trim()).length

        return (
          <div key={chapter} className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <h3 className="font-semibold text-gray-900">{chapter}</h3>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-400">{chapterComplete}/{chapterCriteria.length} completed</span>
                <div className="w-20 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${(chapterComplete/chapterCriteria.length)*100}%`, background: color }} />
                </div>
              </div>
            </div>

            <div className="divide-y divide-gray-50">
              {chapterCriteria.map(criterion => {
                const resp = responses[criterion.id] || {}
                const isOpen = expanded === criterion.id
                const alignment = resp.alignment_score || 'pending'
                const alignStyle = ALIGNMENT_COLORS[alignment]

                return (
                  <div key={criterion.id}>
                    {/* Criterion header */}
                    <button
                      onClick={() => setExpanded(isOpen ? null : criterion.id)}
                      className="w-full flex items-center gap-3 px-5 py-4 hover:bg-gray-50 transition text-left">
                      <code className="text-xs font-mono text-gray-400 bg-gray-100 px-2 py-1 rounded flex-shrink-0">
                        {criterion.criterion_number}
                      </code>
                      <span className="flex-1 text-sm font-medium text-gray-800">{criterion.title}</span>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {resp.response_text && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium"
                            style={{ background: alignStyle.bg, color: alignStyle.text }}>
                            {alignStyle.label}
                          </span>
                        )}
                        {resp.ai_confidence_score && (
                          <span className="flex items-center gap-1 text-xs text-purple-500">
                            <Sparkles size={10} /> {Math.round(resp.ai_confidence_score * 100)}%
                          </span>
                        )}
                        {isOpen ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
                      </div>
                    </button>

                    {/* Criterion body */}
                    {isOpen && (
                      <div className="px-5 pb-5 bg-gray-50/50 animate-fade-in">
                        {/* Requirement */}
                        <div className="mb-4 p-3 rounded-lg border-l-4 bg-white" style={{ borderColor: color }}>
                          <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Requirement</div>
                          <p className="text-sm text-gray-700 leading-relaxed">{criterion.description}</p>
                        </div>

                        {/* Response area */}
                        <div className="mb-3">
                          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Your Response</label>
                          <textarea
                            value={resp.response_text || ''}
                            onChange={e => updateResponse(criterion.id, 'response_text', e.target.value)}
                            placeholder="Describe how your scheme meets this requirement. Include references to documentation, processes, and evidence…"
                            rows={4}
                            className="w-full px-4 py-3 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none leading-relaxed"
                          />
                        </div>

                        {/* Manual alignment selector */}
                        <div className="flex items-center gap-2 mb-3">
                          <span className="text-xs text-gray-500">Self-assessment:</span>
                          {['aligned','partial','not_aligned'].map(a => (
                            <button key={a} onClick={() => updateResponse(criterion.id, 'alignment_score', a)}
                              className={clsx('px-3 py-1 rounded-full text-xs font-medium transition',
                                resp.alignment_score === a ? '' : 'opacity-40 hover:opacity-70'
                              )}
                              style={resp.alignment_score === a
                                ? { background: ALIGNMENT_COLORS[a].bg, color: ALIGNMENT_COLORS[a].text }
                                : { background: ALIGNMENT_COLORS[a].bg, color: ALIGNMENT_COLORS[a].text }
                              }>
                              {ALIGNMENT_COLORS[a].label}
                            </button>
                          ))}

                          {/* AI Analysis button */}
                          <button
                            onClick={() => runAIAnalysis(criterion)}
                            disabled={!resp.response_text?.trim() || analyzing === criterion.id}
                            className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 disabled:opacity-40 transition">
                            <Sparkles size={12} />
                            {analyzing === criterion.id ? 'Analysing…' : 'AI Gap Check'}
                          </button>
                        </div>

                        {/* AI Results */}
                        {resp.ai_flags?.length > 0 && (
                          <div className="space-y-2">
                            <div className="p-3 rounded-lg bg-amber-50 border border-amber-100">
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 mb-2">
                                <AlertTriangle size={12} /> AI-Detected Gaps
                              </div>
                              <ul className="space-y-1">
                                {resp.ai_flags.map((gap: string, i: number) => (
                                  <li key={i} className="text-xs text-amber-700 flex items-start gap-1.5">
                                    <span className="mt-0.5 flex-shrink-0">•</span> {gap}
                                  </li>
                                ))}
                              </ul>
                            </div>
                            {resp.ai_strengths?.length > 0 && (
                              <div className="p-3 rounded-lg bg-green-50 border border-green-100">
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-green-800 mb-2">
                                  <CheckCircle2 size={12} /> Strengths Noted
                                </div>
                                <ul className="space-y-1">
                                  {resp.ai_strengths.map((s: string, i: number) => (
                                    <li key={i} className="text-xs text-green-700 flex items-start gap-1.5">
                                      <span className="mt-0.5">•</span> {s}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            {resp.ai_recommendation && (
                              <div className="p-3 rounded-lg bg-purple-50 border border-purple-100 flex items-start gap-2">
                                <Sparkles size={12} className="text-purple-500 mt-0.5 flex-shrink-0" />
                                <p className="text-xs text-purple-700">{resp.ai_recommendation}</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}

      {/* Submit */}
      <div className="card p-5 flex items-center justify-between">
        <div>
          <div className="font-medium text-gray-900">{completedCount}/{criteria.length} criteria completed</div>
          <div className="text-sm text-gray-500">Run AI gap check before submitting for best results</div>
        </div>
        <div className="flex gap-3">
          <button onClick={saveResponses} disabled={saving}
            className="px-4 py-2 rounded-lg text-sm font-medium border border-gray-200 hover:bg-gray-50 transition">
            Save Draft
          </button>
          <button
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white"
            style={{ background: color }}>
            <Send size={14} /> Submit to STM
          </button>
        </div>
      </div>
    </div>
  )
}
