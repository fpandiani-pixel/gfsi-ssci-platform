'use client'

import { Search } from 'lucide-react'
import type { Profile } from '@/lib/types'
import { usePathname } from 'next/navigation'
import NotificationBell from './NotificationBell'

const pageTitles: Record<string, string> = {
  '/dashboard': 'Overview',
  '/dashboard/pipeline': 'Benchmark Pipeline',
  '/dashboard/benchmarks': 'My Benchmarks',
  '/dashboard/findings': 'Findings & CAPAs',
  '/dashboard/documents': 'Documents',
  '/dashboard/messages': 'Messages',
  '/dashboard/analytics': 'Analytics',
  '/dashboard/dossiers': 'SC Dossiers',
  '/dashboard/criteria': 'BmRs Criteria Library',
  '/dashboard/cpos': 'CPO Registry',
  '/dashboard/settings': 'Settings',
}

interface TopBarProps {
  profile: Profile | null
}

export default function TopBar({ profile }: TopBarProps) {
  const pathname = usePathname()
  const title = pageTitles[pathname] || 'Platform'

  return (
    <header className="bg-white border-b border-gray-100 px-6 py-3 flex items-center gap-4">
      <div className="flex-1">
        <h1 className="text-base font-semibold text-gray-900">{title}</h1>
      </div>

      <div className="flex items-center gap-2">
        {/* Search */}
        <div className="relative hidden md:block">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search CPOs, benchmarks…"
            className="pl-9 pr-4 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition w-64"
          />
        </div>

        {/* Notifications */}
        <NotificationBell />

        {/* Today's date */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-50 border border-gray-200">
          <span className="text-xs text-gray-400">
            {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
        </div>
      </div>
    </header>
  )
}
