'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  LayoutDashboard, Users, ClipboardList, AlertTriangle, 
  MessageSquare, FileText, BarChart3, Settings, 
  ChevronRight, LogOut, BookOpen, Gavel
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import type { Profile } from '@/lib/types'
import clsx from 'clsx'

interface SidebarProps {
  profile: Profile | null
}

const navItems = {
  cpo: [
    { href: '/dashboard', icon: LayoutDashboard, label: 'Overview' },
    { href: '/dashboard/benchmarks', icon: ClipboardList, label: 'My Benchmarks' },
    { href: '/dashboard/findings', icon: AlertTriangle, label: 'Findings & CAPAs' },
    { href: '/dashboard/documents', icon: FileText, label: 'Documents' },
    { href: '/dashboard/messages', icon: MessageSquare, label: 'Messages' },
  ],
  stm_gfsi: [
    { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { href: '/dashboard/pipeline', icon: ClipboardList, label: 'GFSI Pipeline' },
    { href: '/dashboard/findings', icon: AlertTriangle, label: 'Findings & CAPAs' },
    { href: '/dashboard/documents', icon: FileText, label: 'Documents' },
    { href: '/dashboard/messages', icon: MessageSquare, label: 'Messages' },
    { href: '/dashboard/criteria', icon: BookOpen, label: 'BmRs Library' },
    { href: '/dashboard/dossiers', icon: Gavel, label: 'SC Dossiers' },
  ],
  stm_ssci: [
    { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { href: '/dashboard/pipeline', icon: ClipboardList, label: 'SSCI Pipeline' },
    { href: '/dashboard/findings', icon: AlertTriangle, label: 'Findings & CAPAs' },
    { href: '/dashboard/documents', icon: FileText, label: 'Documents' },
    { href: '/dashboard/messages', icon: MessageSquare, label: 'Messages' },
    { href: '/dashboard/criteria', icon: BookOpen, label: 'BmRs Library' },
    { href: '/dashboard/dossiers', icon: Gavel, label: 'SC Dossiers' },
  ],
  hoo: [
    { href: '/dashboard', icon: LayoutDashboard, label: 'Executive View' },
    { href: '/dashboard/pipeline', icon: ClipboardList, label: 'All Benchmarks' },
    { href: '/dashboard/cpos', icon: Users, label: 'CPO Registry' },
    { href: '/dashboard/findings', icon: AlertTriangle, label: 'Findings & CAPAs' },
    { href: '/dashboard/documents', icon: FileText, label: 'Documents' },
    { href: '/dashboard/analytics', icon: BarChart3, label: 'Analytics' },
    { href: '/dashboard/dossiers', icon: Gavel, label: 'SC Dossiers' },
    { href: '/dashboard/criteria', icon: BookOpen, label: 'BmRs Library' },
  ],
  sc_member: [
    { href: '/dashboard', icon: LayoutDashboard, label: 'Overview' },
    { href: '/dashboard/dossiers', icon: Gavel, label: 'SC Dossiers' },
    { href: '/dashboard/pipeline', icon: ClipboardList, label: 'Pipeline View' },
  ],
  admin: [
    { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { href: '/dashboard/pipeline', icon: ClipboardList, label: 'All Benchmarks' },
    { href: '/dashboard/cpos', icon: Users, label: 'CPO Registry' },
    { href: '/dashboard/findings', icon: AlertTriangle, label: 'Findings & CAPAs' },
    { href: '/dashboard/documents', icon: FileText, label: 'Documents' },
    { href: '/dashboard/analytics', icon: BarChart3, label: 'Analytics' },
    { href: '/dashboard/dossiers', icon: Gavel, label: 'SC Dossiers' },
    { href: '/dashboard/criteria', icon: BookOpen, label: 'BmRs Library' },
    { href: '/dashboard/settings', icon: Settings, label: 'Settings' },
  ],
}

const roleLabels: Record<string, string> = {
  cpo: 'CPO',
  stm_gfsi: 'STM — GFSI',
  stm_ssci: 'STM — SSCI',
  hoo: 'Head of Operations',
  sc_member: 'SC Member',
  admin: 'Administrator',
}

const roleColors: Record<string, { bg: string; text: string }> = {
  cpo: { bg: '#eff6ff', text: '#2563eb' },
  stm_gfsi: { bg: '#f0fdf4', text: '#15803d' },
  stm_ssci: { bg: '#eff6ff', text: '#1d4ed8' },
  hoo: { bg: '#fef3c7', text: '#d97706' },
  sc_member: { bg: '#fdf4ff', text: '#9333ea' },
  admin: { bg: '#fef2f2', text: '#dc2626' },
}

export default function Sidebar({ profile }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  const role = profile?.role || 'cpo'
  const items = navItems[role as keyof typeof navItems] || navItems.cpo
  const roleColor = roleColors[role] || roleColors.cpo

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <aside 
      className="flex flex-col border-r border-gray-100"
      style={{ width: '256px', minWidth: '256px', background: '#ffffff' }}
    >
      {/* Logo */}
      <div className="px-5 py-5 border-b border-gray-100">
        <div className="flex items-center gap-2.5">
          <div className="flex gap-1">
            <div className="w-2.5 h-7 rounded-full" style={{ background: 'var(--color-gfsi)' }} />
            <div className="w-2.5 h-7 rounded-full" style={{ background: 'var(--color-ssci)' }} />
          </div>
          <div>
            <div className="text-sm font-bold text-gray-900 leading-tight">GFSI × SSCI</div>
            <div className="text-xs text-gray-400">Benchmarking Platform</div>
          </div>
        </div>
      </div>

      {/* Role badge */}
      <div className="px-4 py-3 border-b border-gray-50">
        <div 
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
          style={{ background: roleColor.bg, color: roleColor.text }}
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: roleColor.text }} />
          {roleLabels[role]}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto">
        <div className="space-y-0.5">
          {items.map(item => {
            const isActive = item.href === '/dashboard' 
              ? pathname === '/dashboard' 
              : pathname.startsWith(item.href)
            const Icon = item.icon

            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all group',
                  isActive
                    ? 'bg-gray-900 text-white font-medium'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                )}
              >
                <Icon size={16} className={isActive ? 'text-white' : 'text-gray-400 group-hover:text-gray-600'} />
                <span className="flex-1">{item.label}</span>
                {isActive && <ChevronRight size={12} className="text-gray-400" />}
              </Link>
            )
          })}
        </div>
      </nav>

      {/* User info & logout */}
      <div className="px-4 py-4 border-t border-gray-100">
        <div className="flex items-center gap-3 mb-3">
          <div 
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #1a3587, #3668f5)' }}
          >
            {profile?.full_name?.charAt(0) || '?'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-gray-900 truncate">{profile?.full_name}</div>
            <div className="text-xs text-gray-400 truncate">{profile?.email}</div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition"
        >
          <LogOut size={14} />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  )
}
