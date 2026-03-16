'use client'

import { useEffect, useState, useRef } from 'react'
import { Bell, AlertTriangle, Clock, X, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { format, differenceInDays } from 'date-fns'
import clsx from 'clsx'

interface Notification {
  id: string
  type: 'overdue' | 'urgent' | 'upcoming'
  title: string
  benchmarkId: string
  cpoName: string
  dueDate: string
  daysLeft: number
  phase: string
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [counts, setCounts] = useState({ overdue: 0, urgent: 0, upcoming: 0 })
  const [unreadMessages, setUnreadMessages] = useState(0)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch('/api/notifications')
      .then(r => r.json())
      .then(data => {
        setNotifications(data.notifications || [])
        setCounts(data.counts || { overdue: 0, urgent: 0, upcoming: 0 })
        setUnreadMessages(data.unreadMessages || 0)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const totalAlerts = counts.overdue + counts.urgent + unreadMessages

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)}
        className="relative p-2 rounded-lg hover:bg-gray-100 transition">
        <Bell size={17} className="text-gray-500" />
        {totalAlerts > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 rounded-full text-white text-xs font-bold flex items-center justify-center">
            {totalAlerts > 9 ? '9+' : totalAlerts}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 z-50 overflow-hidden animate-slide-up">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
            <h4 className="font-semibold text-gray-900 text-sm">Notifications</h4>
            {totalAlerts > 0 && (
              <span className="text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded-full font-medium">
                {totalAlerts} new
              </span>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 && unreadMessages === 0 ? (
              <div className="p-6 text-center text-sm text-gray-400">All clear — no alerts</div>
            ) : (
              <>
                {unreadMessages > 0 && (
                  <Link href="/dashboard/messages" onClick={() => setOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition border-b border-gray-50">
                    <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
                      <span className="text-purple-600 text-xs font-bold">{unreadMessages}</span>
                    </div>
                    <div className="flex-1 text-sm">
                      <div className="font-medium text-gray-900">Unread messages</div>
                      <div className="text-xs text-gray-400">{unreadMessages} new message{unreadMessages > 1 ? 's' : ''}</div>
                    </div>
                    <ArrowRight size={12} className="text-gray-300" />
                  </Link>
                )}

                {notifications.map(n => (
                  <Link key={n.id} href={`/dashboard/benchmarks/${n.benchmarkId}`}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition border-b border-gray-50 last:border-0">
                    <div className={clsx('w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0',
                      n.type === 'overdue' ? 'bg-red-100' : n.type === 'urgent' ? 'bg-amber-100' : 'bg-blue-100'
                    )}>
                      {n.type === 'overdue'
                        ? <AlertTriangle size={14} className="text-red-600" />
                        : <Clock size={14} className={n.type === 'urgent' ? 'text-amber-600' : 'text-blue-600'} />
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-900 truncate">{n.cpoName}</div>
                      <div className={clsx('text-xs',
                        n.type === 'overdue' ? 'text-red-600' : n.type === 'urgent' ? 'text-amber-600' : 'text-gray-400'
                      )}>
                        {n.type === 'overdue'
                          ? `${Math.abs(n.daysLeft)}d overdue`
                          : n.daysLeft === 0 ? 'Due today'
                          : `Due in ${n.daysLeft}d`} · Phase {n.phase}
                      </div>
                    </div>
                    <ArrowRight size={12} className="text-gray-300 flex-shrink-0" />
                  </Link>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
