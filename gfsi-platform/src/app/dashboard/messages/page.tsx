'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { MessageSquare, Send, ArrowRight } from 'lucide-react'
import { format } from 'date-fns'
import clsx from 'clsx'

export default function MessagesPage() {
  const [threads, setThreads] = useState<any[]>([])
  const [selected, setSelected] = useState<any>(null)
  const [messages, setMessages] = useState<any[]>([])
  const [newMsg, setNewMsg] = useState('')
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    // Load benchmark threads
    supabase.from('benchmark_overview').select('*').then(({ data }) => {
      setThreads(data || [])
      setLoading(false)
    })
  }, [])

  useEffect(() => {
    if (!selected) return
    supabase.from('messages')
      .select('*, sender:profiles(*)')
      .eq('benchmark_id', selected.id)
      .order('created_at')
      .then(({ data }) => setMessages(data || []))
  }, [selected])

  const sendMessage = async () => {
    if (!newMsg.trim() || !selected) return
    const { data: { user } } = await supabase.auth.getUser()
    const { data } = await supabase.from('messages').insert({
      benchmark_id: selected.id, body: newMsg.trim(), sender_id: user?.id
    }).select('*, sender:profiles(*)').single()
    if (data) setMessages(prev => [...prev, data])
    setNewMsg('')
  }

  return (
    <div className="card overflow-hidden flex animate-slide-up" style={{ height: 'calc(100vh - 130px)' }}>
      {/* Thread list */}
      <div className="w-72 border-r border-gray-100 flex flex-col flex-shrink-0">
        <div className="p-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-900">Conversations</h3>
        </div>
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            Array(5).fill(0).map((_, i) => <div key={i} className="p-4 border-b border-gray-50"><div className="h-10 bg-gray-100 rounded animate-pulse" /></div>)
          ) : threads.length === 0 ? (
            <div className="p-6 text-center text-sm text-gray-400">No conversations yet</div>
          ) : threads.map(t => (
            <button key={t.id} onClick={() => setSelected(t)}
              className={clsx('w-full text-left p-4 border-b border-gray-50 hover:bg-gray-50 transition',
                selected?.id === t.id ? 'bg-blue-50 border-l-2 border-l-blue-500' : ''
              )}>
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-sm text-gray-900 truncate flex-1">{t.cpo_name}</span>
                <span className={t.initiative === 'GFSI' ? 'badge-gfsi ml-2' : 'badge-ssci ml-2'}>{t.initiative}</span>
              </div>
              <div className="text-xs text-gray-400">Phase {t.current_phase}</div>
              {t.unread_messages > 0 && (
                <div className="mt-1 w-5 h-5 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center">
                  {t.unread_messages}
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Message pane */}
      {selected ? (
        <div className="flex-1 flex flex-col min-w-0">
          <div className="px-5 py-3.5 border-b border-gray-100 flex items-center gap-3">
            <div>
              <div className="font-semibold text-gray-900">{selected.cpo_name}</div>
              <div className="text-xs text-gray-400">Phase {selected.current_phase} · {selected.initiative}</div>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <MessageSquare size={32} className="text-gray-200 mb-2" />
                <p className="text-sm text-gray-400">No messages yet</p>
              </div>
            ) : messages.map(m => (
              <div key={m.id}>
                <div className="text-xs text-gray-400 mb-1">{m.sender?.full_name} · {format(new Date(m.created_at), 'HH:mm d MMM')}</div>
                <div className="inline-block max-w-lg p-3.5 rounded-2xl text-sm bg-gray-100 leading-relaxed">
                  {m.body}
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-100 p-4 flex gap-3">
            <input value={newMsg} onChange={e => setNewMsg(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              placeholder="Type a message…"
              className="flex-1 px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <button onClick={sendMessage} disabled={!newMsg.trim()}
              className="px-4 py-2.5 rounded-xl text-white text-sm disabled:opacity-40"
              style={{ background: 'linear-gradient(135deg, #1a3587, #3668f5)' }}>
              <Send size={14} />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-center">
          <div>
            <MessageSquare size={48} className="text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400">Select a conversation</p>
          </div>
        </div>
      )}
    </div>
  )
}
