'use client'

import { useState } from 'react'
import { Sparkles, X, Save, AlertTriangle } from 'lucide-react'
import clsx from 'clsx'

interface Props {
  benchmarkId: string
  initiative: string
  criteria: any[]
  onSave: (finding: any) => void
  onClose: () => void
}

export default function DraftFindingModal({ benchmarkId, initiative, criteria, onSave, onClose }: Props) {
  const [step, setStep] = useState<'notes' | 'ai-draft' | 'review'>('notes')
  const [selectedCriterion, setSelectedCriterion] = useState<any>(null)
  const [stmNotes, setStmNotes] = useState('')
  const [draft, setDraft] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [cpoName, setCpoName] = useState('')

  const runAIDraft = async () => {
    if (!stmNotes.trim() || !selectedCriterion) return
    setLoading(true)
    try {
      const res = await fetch('/api/ai/draft-finding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stmNotes,
          criterionNumber: selectedCriterion.criterion_number,
          criterionTitle: selectedCriterion.title,
          criterionDescription: selectedCriterion.description,
          cpoName: cpoName || 'CPO',
          initiative,
        })
      })
      const result = await res.json()
      setDraft(result)
      setStep('ai-draft')
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  const color = initiative === 'GFSI' ? 'var(--color-gfsi)' : 'var(--color-ssci)'

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-purple-500" />
            <h3 className="font-semibold text-gray-900">Draft Finding with AI</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 transition">
            <X size={16} className="text-gray-500" />
          </button>
        </div>

        {/* Steps indicator */}
        <div className="px-6 py-3 border-b border-gray-100 flex gap-4">
          {[['notes','1. Enter Notes'],['ai-draft','2. AI Draft'],['review','3. Review & Save']].map(([s, label]) => (
            <div key={s} className={clsx('flex items-center gap-2 text-sm',
              step === s ? 'text-gray-900 font-medium' : 'text-gray-400'
            )}>
              <div className={clsx('w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold',
                step === s ? 'text-white' : 'bg-gray-100 text-gray-400'
              )} style={step === s ? { background: color } : {}}>
                {s === 'notes' ? '1' : s === 'ai-draft' ? '2' : '3'}
              </div>
              {label}
            </div>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {step === 'notes' && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Criterion</label>
                <select value={selectedCriterion?.id || ''}
                  onChange={e => setSelectedCriterion(criteria.find(c => c.id === e.target.value))}
                  className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                  <option value="">Select a criterion…</option>
                  {criteria.map(c => (
                    <option key={c.id} value={c.id}>{c.criterion_number} — {c.title}</option>
                  ))}
                </select>
                {selectedCriterion && (
                  <div className="mt-2 p-3 rounded-lg bg-gray-50 text-xs text-gray-600">
                    {selectedCriterion.description}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">STM Notes (from Office Visit)</label>
                <textarea value={stmNotes} onChange={e => setStmNotes(e.target.value)}
                  placeholder="Enter your observation notes, what was discussed during the visit, what was found to be non-compliant…"
                  rows={6}
                  className="w-full px-4 py-3 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none leading-relaxed" />
              </div>
            </div>
          )}

          {step === 'ai-draft' && draft && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex items-start gap-2 p-3 rounded-lg bg-purple-50 border border-purple-100 mb-4">
                <Sparkles size={14} className="text-purple-500 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-purple-700">AI has drafted this finding. Review carefully and edit as needed before saving.</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Title</label>
                <input value={draft.title || ''} onChange={e => setDraft({...draft, title: e.target.value})}
                  className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Classification</label>
                <div className="flex gap-2">
                  {['major','minor','observation'].map(c => (
                    <button key={c} onClick={() => setDraft({...draft, classification: c})}
                      className={clsx('px-4 py-2 rounded-lg text-sm font-medium capitalize transition',
                        draft.classification === c
                          ? c === 'major' ? 'bg-red-100 text-red-700 ring-2 ring-red-300'
                            : c === 'minor' ? 'bg-amber-100 text-amber-700 ring-2 ring-amber-300'
                            : 'bg-blue-100 text-blue-700 ring-2 ring-blue-300'
                          : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                      )}>
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
                <textarea value={draft.description || ''} onChange={e => setDraft({...draft, description: e.target.value})}
                  rows={4} className="w-full px-4 py-3 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
              </div>

              {draft.suggestedCapaAction && (
                <div className="p-3 rounded-lg bg-gray-50 border border-gray-200">
                  <div className="text-xs font-semibold text-gray-500 mb-1">Suggested CAPA</div>
                  <p className="text-sm text-gray-700">{draft.suggestedCapaAction}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex justify-between">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 transition">
            Cancel
          </button>
          <div className="flex gap-2">
            {step === 'notes' && (
              <button onClick={runAIDraft} disabled={loading || !stmNotes.trim() || !selectedCriterion}
                className="flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-40 transition"
                style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)' }}>
                <Sparkles size={14} /> {loading ? 'Generating…' : 'Generate AI Draft'}
              </button>
            )}
            {step === 'ai-draft' && (
              <button onClick={() => onSave({ ...draft, ai_drafted: true, benchmark_id: benchmarkId })}
                className="flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium text-white"
                style={{ background: color }}>
                <Save size={14} /> Save Finding
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
