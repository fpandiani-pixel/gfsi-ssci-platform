'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  const supabase = createClient()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      router.push('/dashboard')
    }
  }

  return (
    <div className="min-h-screen flex" style={{ background: 'linear-gradient(135deg, #0f1b35 0%, #1a3587 50%, #0f1b35 100%)' }}>
      {/* Left panel - branding */}
      <div className="hidden lg:flex lg:flex-1 flex-col justify-between p-12 text-white">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <div className="w-3 h-8 rounded-full" style={{ background: 'var(--color-gfsi)' }} />
            <div className="w-3 h-8 rounded-full" style={{ background: 'var(--color-ssci)' }} />
          </div>
          <span className="text-lg font-semibold tracking-tight">CGF Benchmarking</span>
        </div>

        <div>
          <div className="mb-6">
            <span className="inline-flex items-center gap-2 text-xs font-medium tracking-widest uppercase opacity-60 mb-4">
              <span className="w-8 h-px bg-white opacity-40" /> Consumer Goods Forum
            </span>
          </div>
          <h1 className="text-4xl font-bold leading-tight mb-4">
            GFSI × SSCI<br />
            Unified Benchmarking<br />
            Platform
          </h1>
          <p className="text-lg opacity-60 max-w-md leading-relaxed">
            Manage the full benchmarking lifecycle — from application to SC decision — 
            for food safety and sustainability certification programmes.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 max-w-sm">
          <div className="rounded-xl p-4" style={{ background: 'rgba(255,255,255,0.07)' }}>
            <div className="text-2xl font-bold mb-1">28</div>
            <div className="text-sm opacity-50">Active CPOs</div>
          </div>
          <div className="rounded-xl p-4" style={{ background: 'rgba(255,255,255,0.07)' }}>
            <div className="text-2xl font-bold mb-1">7+MCA</div>
            <div className="text-sm opacity-50">Phases tracked</div>
          </div>
          <div className="rounded-xl p-4 col-span-2" style={{ background: 'rgba(0,132,61,0.25)', border: '1px solid rgba(0,132,61,0.4)' }}>
            <div className="text-sm font-medium" style={{ color: '#4caf76' }}>GFSI — Global Food Safety Initiative</div>
            <div className="text-xs opacity-50 mt-0.5">12 active CPOs · BmRs v2023.1</div>
          </div>
          <div className="rounded-xl p-4 col-span-2" style={{ background: 'rgba(0,114,206,0.25)', border: '1px solid rgba(0,114,206,0.4)' }}>
            <div className="text-sm font-medium" style={{ color: '#4fa3e3' }}>SSCI — Sustainable Supply Chain Initiative</div>
            <div className="text-xs opacity-50 mt-0.5">16 active CPOs · BmRs v2022.2</div>
          </div>
        </div>
      </div>

      {/* Right panel - login form */}
      <div className="flex-1 lg:max-w-md flex items-center justify-center p-8" style={{ background: '#ffffff' }}>
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="flex gap-1">
              <div className="w-2 h-6 rounded-full" style={{ background: 'var(--color-gfsi)' }} />
              <div className="w-2 h-6 rounded-full" style={{ background: 'var(--color-ssci)' }} />
            </div>
            <span className="font-semibold text-gray-900">CGF Benchmarking</span>
          </div>

          <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome back</h2>
          <p className="text-sm text-gray-500 mb-8">Sign in to your benchmarking portal</p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Email address</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="you@organisation.com"
                className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              />
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold text-white transition disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg, #1a3587, #3668f5)' }}
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-gray-100">
            <p className="text-xs text-gray-400 text-center">
              Access is restricted to authorised CGF personnel and CPO contacts.<br />
              Contact your STM for access.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-2">
            {[
              { label: 'CPO Portal', color: '#f0f4ff', text: '#3668f5' },
              { label: 'STM Dashboard', color: '#f0fdf4', text: '#15803d' },
              { label: 'HoO View', color: '#fef3c7', text: '#d97706' },
            ].map(role => (
              <div key={role.label} className="rounded-lg p-2 text-center" style={{ background: role.color }}>
                <span className="text-xs font-medium" style={{ color: role.text }}>{role.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
