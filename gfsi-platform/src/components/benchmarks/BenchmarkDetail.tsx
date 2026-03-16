'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { 
  CheckCircle2, Circle, ArrowRight, AlertTriangle, 
  FileText, MessageSquare, ChevronDown, ChevronRight,
  Clock, Send, Upload, Sparkles
} from 'lucide-react'
import type { Benchmark, BenchmarkPhaseRecord, Finding, Message, Document } from '@/lib/types'
import { PHASES } from '@/lib/types'
import { format, differenceInDays } from 'date-fns'
import clsx from 'clsx'

const PHASE_ORDER = ['A','B','C','D','E','F','G','MCA'] as const

interface Props {
  benchmark: Benchmark & { cpo: any; stm: any }
  phases: BenchmarkPhaseRecord[]
  findings: Finding[]
  messages: Message[]
  documents: Document[]
}

type Tab = 'overview' | 'findings' | 'messages' | 'documents'

export default function BenchmarkDetail({ benchmark, phases, findings, messages: initialMessages, documents }: Props) {
  const [tab, setTab] = useState<Tab>('overview')
  const [messages, setMessages] = useState(initialMessages)
  const [newMessage, setNewMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [expandedFinding, setExpandedFinding] = useState<string | null>(null)
  const supabase = createClient()

  const initiative = benchmark.initiative
  const color = initiative === 'GFSI' ? 'var(--color-gfsi)' : 'var(--color-ssci)'

  const sendMessage = async () => {
    if (!newMessage.trim()) return
    setSending(true)
    const { data } = await supabase.from('messages').insert({
      benchmark_id: benchmark.id,
      body: newMessage.trim(),
      sender_id: (await supabase.auth.getUser()).data.user?.id,
    }).select('*, sender:profiles(*)').single()
    if (data) setMessages(prev => [...prev, data])
    setNewMessage('')
    setSending(false)
  }

  const currentPhaseIdx = PHASE_ORDER.indexOf(benchmark.current_phase as typeof PHASE_ORDER[number])
  const openFindings = findings.filter(f => f.status === 'open' || f.status === 'capa_submitted')

  return (
    <div className="space-y-5 animate-slide-up">
      {/* Header */}
      <div className="card p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold text-white"
              style={{ background: color }}>
              {benchmark.cpo?.short_code?.slice(0,2)}
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h2 className="text-lg font-bold text-gray-900">{benchmark.cpo?.name}</h2>
                <span className={initiative === 'GFSI' ? 'badge-gfsi' : 'badge-ssci'}>{initiative}</span>
              </div>
              <div className="text-sm text-gray-500">
                STM: {benchmark.stm?.full_name || 'Unassigned'} · 
                Started {format(new Date(benchmark.start_date), 'd MMM yyyy')}
                {benchmark.target_completion_date && ` · Target: ${format(new Date(benchmark.target_completion_date), 'd MMM yyyy')}`}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {openFindings.length > 0 && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 text-red-600">
                <AlertTriangle size={14} />
                <span className="text-sm font-medium">{openFindings.length} open</span>
              </div>
            )}
            <div className="text-center px-4 py-2 rounded-lg" style={{ background: color + '15' }}>
              <div className="text-xs text-gray-500 mb-0.5">Current Phase</div>
              <div className="font-bold" style={{ color }}>
                {benchmark.current_phase} — {PHASES[benchmark.current_phase]?.fullName}
              </div>
            </div>
          </div>
        </div>

        {/* Phase timeline */}
        <div className="mt-6 flex items-center gap-1 overflow-x-auto pb-1">
          {PHASE_ORDER.map((phase, i) => {
            const isCompleted = i < currentPhaseIdx
            const isCurrent = i === currentPhaseIdx
            const isFuture = i > currentPhaseIdx
            const phaseRecord = phases.find(p => p.phase === phase)

            return (
              <div key={phase} className="flex items-center gap-1 flex-shrink-0">
                <div className={clsx(
                  'flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition',
                  isCurrent ? 'text-white shadow-sm' : isCompleted ? 'bg-gray-50' : 'bg-gray-50 opacity-40'
                )} style={isCurrent ? { background: color } : {}}>
                  <div className="flex items-center gap-1.5">
                    {isCompleted ? (
                      <CheckCircle2 size={12} className="text-green-500" />
                    ) : isCurrent ? (
                      <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
                    ) : (
                      <Circle size={12} className="text-gray-300" />
                    )}
                    <span className={clsx('text-xs font-semibold', isCurrent ? 'text-white' : isCompleted ? 'text-gray-700' : 'text-gray-400')}>
                      {phase}
                    </span>
                  </div>
                  <span className={clsx('text-xs hidden sm:block', isCurrent ? 'text-white/80' : 'text-gray-400')}>
                    {phase === 'MCA' ? 'MCA' : PHASES[phase]?.fullName.split(' ')[0]}
                  </span>
                  {phaseRecord?.deadline && (
                    <span className={clsx('text-xs', isCurrent ? 'text-white/70' : 'text-gray-300')}>
                      {format(new Date(phaseRecord.deadline), 'd MMM')}
                    </span>
                  )}
                </div>
                {i < PHASE_ORDER.length - 1 && (
                  <div className={clsx('w-4 h-px', isCompleted ? 'bg-green-300' : 'bg-gray-200')} />
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 rounded-xl w-fit">
        {(['overview','findings','messages','documents'] as Tab[]).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={clsx('px-4 py-2 rounded-lg text-sm font-medium transition capitalize',
              tab === t ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            )}>
            {t}
            {t === 'findings' && openFindings.length > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 text-xs rounded-full bg-red-100 text-red-600">{openFindings.length}</span>
            )}
            {t === 'messages' && (
              <span className="ml-1.5 px-1.5 py-0.5 text-xs rounded-full bg-gray-200 text-gray-600">{messages.length}</span>
            )}
          </button>
        ))}
      </div>

      {/* Overview tab */}
      {tab === 'overview' && (
        <div className="grid lg:grid-cols-2 gap-5">
          <div className="card p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Phase Details</h3>
            <div className="space-y-3">
              {PHASE_ORDER.map((phase, i) => {
                const rec = phases.find(p => p.phase === phase)
                const isCurrent = phase === benchmark.current_phase
                const isCompleted = i < currentPhaseIdx
                return (
                  <div key={phase} className={clsx(
                    'flex items-center gap-3 p-3 rounded-lg',
                    isCurrent ? 'border-2' : 'border border-gray-100',
                    isCurrent ? 'bg-white' : isCompleted ? 'bg-gray-50' : 'bg-gray-50 opacity-50'
                  )} style={isCurrent ? { borderColor: color } : {}}>
                    <span className={`phase-badge phase-${phase} text-xs`}>{phase}</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-800">{PHASES[phase]?.fullName}</div>
                      {rec?.deadline && (
                        <div className="text-xs text-gray-400">
                          Deadline: {format(new Date(rec.deadline), 'd MMM yyyy')}
                          {rec.completed_at && ` · Completed ${format(new Date(rec.completed_at), 'd MMM')}`}
                        </div>
                      )}
                    </div>
                    {isCompleted && <CheckCircle2 size={16} className="text-green-500 flex-shrink-0" />}
                    {isCurrent && <div className="w-2 h-2 rounded-full flex-shrink-0 animate-pulse" style={{ background: color }} />}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="space-y-4">
            {/* CPO Info */}
            <div className="card p-5">
              <h3 className="font-semibold text-gray-900 mb-3">CPO Information</h3>
              <dl className="space-y-2 text-sm">
                {[
                  ['Country', benchmark.cpo?.country],
                  ['Contact', benchmark.cpo?.contact_name],
                  ['Email', benchmark.cpo?.contact_email],
                  ['GFSI Status', benchmark.cpo?.recognition_status_gfsi?.replace('_',' ')],
                  ['SSCI Status', benchmark.cpo?.recognition_status_ssci?.replace('_',' ')],
                ].map(([k, v]) => v && (
                  <div key={k} className="flex gap-3">
                    <dt className="text-gray-400 w-24 flex-shrink-0">{k}</dt>
                    <dd className="text-gray-700 font-medium capitalize">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Summary stats */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Total Findings', value: findings.length, color: '#3668f5' },
                { label: 'Open', value: openFindings.length, color: '#dc2626' },
                { label: 'Documents', value: documents.length, color: '#059669' },
              ].map(s => (
                <div key={s.label} className="card p-4 text-center">
                  <div className="text-2xl font-bold mb-0.5" style={{ color: s.color }}>{s.value}</div>
                  <div className="text-xs text-gray-400">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Notes */}
            {benchmark.notes && (
              <div className="card p-5">
                <h3 className="font-semibold text-gray-900 mb-2">Notes</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{benchmark.notes}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Findings tab */}
      {tab === 'findings' && (
        <div className="space-y-3">
          {findings.length === 0 ? (
            <div className="card p-12 text-center">
              <CheckCircle2 size={40} className="text-green-400 mx-auto mb-3" />
              <p className="text-gray-500">No findings recorded for this benchmark</p>
            </div>
          ) : findings.map(f => (
            <div key={f.id} className="card overflow-hidden">
              <button
                onClick={() => setExpandedFinding(expandedFinding === f.id ? null : f.id)}
                className="w-full flex items-center gap-4 p-5 text-left hover:bg-gray-50 transition">
                <div className={clsx('px-2 py-1 rounded text-xs font-bold uppercase',
                  f.classification === 'major' ? 'bg-red-100 text-red-700' :
                  f.classification === 'minor' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                )}>
                  {f.classification}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900">{f.title}</div>
                  {f.criterion && (
                    <div className="text-xs text-gray-400 mt-0.5">
                      Criterion {f.criterion.criterion_number}: {f.criterion.title}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className={clsx('text-xs font-medium px-2 py-1 rounded-full',
                    f.status === 'open' ? 'bg-red-50 text-red-600' :
                    f.status === 'capa_submitted' ? 'bg-amber-50 text-amber-600' :
                    f.status === 'capa_accepted' ? 'bg-blue-50 text-blue-600' : 'bg-green-50 text-green-600'
                  )}>
                    {f.status.replace('_', ' ')}
                  </span>
                  {f.ai_drafted && <Sparkles size={14} className="text-purple-400" />}
                  {expandedFinding === f.id ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
                </div>
              </button>

              {expandedFinding === f.id && (
                <div className="px-5 pb-5 border-t border-gray-100 pt-4 animate-fade-in">
                  <p className="text-sm text-gray-700 leading-relaxed mb-4">{f.description}</p>
                  {f.capas && f.capas.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">CAPAs</h4>
                      <div className="space-y-2">
                        {f.capas.map((capa: any) => (
                          <div key={capa.id} className="p-3 rounded-lg bg-gray-50 text-sm">
                            <div className="flex items-center justify-between mb-1">
                              <span className={clsx('text-xs font-medium px-2 py-0.5 rounded',
                                capa.status === 'accepted' || capa.status === 'closed' ? 'bg-green-100 text-green-700' :
                                capa.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                              )}>
                                {capa.status}
                              </span>
                              <span className="text-xs text-gray-400">Iteration {capa.iteration_count}</span>
                            </div>
                            <p className="text-gray-700">{capa.description}</p>
                            {capa.ai_suggestion && (
                              <div className="mt-2 flex items-start gap-2 p-2 rounded bg-purple-50">
                                <Sparkles size={12} className="text-purple-500 mt-0.5 flex-shrink-0" />
                                <p className="text-xs text-purple-700">{capa.ai_suggestion}</p>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="mt-3 text-xs text-gray-400">
                    Raised {format(new Date(f.raised_at), 'd MMM yyyy')} by {f.stm_author?.full_name}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Messages tab */}
      {tab === 'messages' && (
        <div className="card overflow-hidden flex flex-col" style={{ height: '520px' }}>
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <MessageSquare size={32} className="text-gray-300 mb-2" />
                <p className="text-sm text-gray-400">No messages yet — start the conversation</p>
              </div>
            ) : messages.map((m, i) => {
              const isFirst = i === 0 || messages[i-1].sender_id !== m.sender_id
              return (
                <div key={m.id} className={clsx('flex flex-col', isFirst && 'mt-2')}>
                  {isFirst && (
                    <div className="text-xs text-gray-400 mb-1 ml-1">{m.sender?.full_name}</div>
                  )}
                  <div className="flex items-end gap-2">
                    <div className="max-w-lg p-3.5 rounded-2xl text-sm leading-relaxed" 
                      style={{ background: '#f3f4f6', borderRadius: '4px 18px 18px 18px' }}>
                      {m.body}
                    </div>
                    <span className="text-xs text-gray-300 flex-shrink-0 mb-1">
                      {format(new Date(m.created_at), 'HH:mm')}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
          <div className="border-t border-gray-100 p-4 flex gap-3">
            <input
              value={newMessage}
              onChange={e => setNewMessage(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
              placeholder="Type a message…"
              className="flex-1 px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button onClick={sendMessage} disabled={sending || !newMessage.trim()}
              className="px-4 py-2.5 rounded-xl text-white text-sm font-medium disabled:opacity-40 transition flex items-center gap-2"
              style={{ background: color }}>
              <Send size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Documents tab */}
      {tab === 'documents' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white"
              style={{ background: color }}>
              <Upload size={14} /> Upload Document
            </button>
          </div>
          {documents.length === 0 ? (
            <div className="card p-12 text-center">
              <FileText size={40} className="text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No documents uploaded yet</p>
            </div>
          ) : (
            <div className="card overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Document</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Type</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Version</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Uploaded</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {documents.map(doc => (
                    <tr key={doc.id} className="hover:bg-gray-50 transition">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <FileText size={16} className="text-gray-400 flex-shrink-0" />
                          <div>
                            <div className="font-medium text-gray-900">{doc.title}</div>
                            <div className="text-xs text-gray-400">{doc.file_name}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs text-gray-500 capitalize">{doc.doc_type.replace('_',' ')}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs font-medium text-gray-700">v{doc.version}</span>
                        {doc.is_final && <span className="ml-2 text-xs text-green-600 font-medium">Final</span>}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-500">
                        {format(new Date(doc.created_at), 'd MMM yyyy')}
                      </td>
                      <td className="px-4 py-3.5">
                        <button className="text-blue-600 text-xs hover:underline">Download</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
