'use client'

import { Globe, Mail, MapPin, ArrowRight, CheckCircle2, Clock, XCircle, AlertTriangle } from 'lucide-react'
import Link from 'next/link'
import type { CPO, BenchmarkOverview } from '@/lib/types'
import { PHASES } from '@/lib/types'
import { format } from 'date-fns'
import clsx from 'clsx'

const statusConfig: Record<string, { icon: any; color: string; bg: string; label: string }> = {
  recognized: { icon: CheckCircle2, color: '#15803d', bg: '#f0fdf4', label: 'Recognized' },
  conditional: { icon: Clock, color: '#d97706', bg: '#fffbeb', label: 'Conditional' },
  not_recognized: { icon: XCircle, color: '#9ca3af', bg: '#f9fafb', label: 'Not Recognized' },
  suspended: { icon: AlertTriangle, color: '#dc2626', bg: '#fef2f2', label: 'Suspended' },
  withdrawn: { icon: XCircle, color: '#6b7280', bg: '#f3f4f6', label: 'Withdrawn' },
}

interface Props {
  cpo: CPO
  benchmarks: BenchmarkOverview[]
}

export default function CPOProfile({ cpo, benchmarks }: Props) {
  const gfsiStatus = statusConfig[cpo.recognition_status_gfsi] || statusConfig.not_recognized
  const ssciStatus = statusConfig[cpo.recognition_status_ssci] || statusConfig.not_recognized

  return (
    <div className="space-y-5 animate-slide-up">
      {/* Header card */}
      <div className="card p-6">
        <div className="flex items-start gap-5">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-bold text-white flex-shrink-0"
            style={{ background: cpo.initiative === 'GFSI' ? 'var(--color-gfsi)' : cpo.initiative === 'SSCI' ? 'var(--color-ssci)' : '#7c3aed' }}>
            {cpo.short_code.slice(0, 2)}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-xl font-bold text-gray-900">{cpo.name}</h2>
              <span className={clsx(cpo.initiative === 'GFSI' ? 'badge-gfsi' : cpo.initiative === 'SSCI' ? 'badge-ssci' : 'badge-both')}>
                {cpo.initiative}
              </span>
            </div>
            <div className="flex flex-wrap gap-4 text-sm text-gray-500">
              {cpo.country && (
                <span className="flex items-center gap-1.5"><MapPin size={13} /> {cpo.country}</span>
              )}
              {cpo.contact_email && (
                <span className="flex items-center gap-1.5"><Mail size={13} /> {cpo.contact_email}</span>
              )}
              {cpo.website && (
                <a href={cpo.website} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-blue-600 hover:underline">
                  <Globe size={13} /> Website
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Recognition status */}
      <div className="grid md:grid-cols-2 gap-4">
        {[
          { label: 'GFSI', status: gfsiStatus, raw: cpo.recognition_status_gfsi },
          { label: 'SSCI', status: ssciStatus, raw: cpo.recognition_status_ssci },
        ].map(({ label, status, raw }) => {
          const Icon = status.icon
          return (
            <div key={label} className="card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center"
                style={{ background: status.bg }}>
                <Icon size={22} style={{ color: status.color }} />
              </div>
              <div>
                <div className="text-xs text-gray-400 mb-0.5">{label} Recognition Status</div>
                <div className="text-base font-semibold" style={{ color: status.color }}>
                  {status.label}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Benchmark history */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">Benchmark History</h3>
          <span className="text-sm text-gray-400">{benchmarks.length} benchmark{benchmarks.length !== 1 ? 's' : ''}</span>
        </div>
        {benchmarks.length === 0 ? (
          <div className="p-12 text-center text-gray-400">No benchmark history</div>
        ) : (
          <div className="divide-y divide-gray-50">
            {benchmarks.map(b => (
              <div key={b.id} className="px-6 py-4 flex items-center gap-4 hover:bg-gray-50 transition">
                <span className={b.initiative === 'GFSI' ? 'badge-gfsi' : 'badge-ssci'}>{b.initiative}</span>
                <span className={`phase-badge phase-${b.current_phase}`}>{b.current_phase}</span>
                <div className="flex-1 text-sm text-gray-600">
                  {PHASES[b.current_phase]?.fullName}
                  {b.start_date && ` · Started ${format(new Date(b.start_date), 'd MMM yyyy')}`}
                </div>
                <span className={clsx('text-xs font-medium capitalize',
                  b.status === 'active' ? 'text-green-600' : b.status === 'completed' ? 'text-gray-400' : 'text-amber-600'
                )}>{b.status}</span>
                <Link href={`/dashboard/benchmarks/${b.id}`}
                  className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
                  Open <ArrowRight size={10} />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      {cpo.notes && (
        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-2">Internal Notes</h3>
          <p className="text-sm text-gray-600 leading-relaxed">{cpo.notes}</p>
        </div>
      )}
    </div>
  )
}
