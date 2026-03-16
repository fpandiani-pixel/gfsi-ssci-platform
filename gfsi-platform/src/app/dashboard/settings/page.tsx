'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Save, Plus, BookOpen, Users, Shield, Bell, CheckCircle2 } from 'lucide-react'
import clsx from 'clsx'

type SettingsTab = 'profile' | 'users' | 'bmrs' | 'notifications'

const ROLE_OPTIONS = ['cpo','stm_gfsi','stm_ssci','hoo','sc_member','admin']
const ROLE_LABELS: Record<string, string> = {
  cpo: 'CPO', stm_gfsi: 'STM — GFSI', stm_ssci: 'STM — SSCI',
  hoo: 'Head of Operations', sc_member: 'SC Member', admin: 'Administrator'
}

export default function SettingsPage() {
  const [tab, setTab] = useState<SettingsTab>('profile')
  const [profile, setProfile] = useState<any>(null)
  const [users, setUsers] = useState<any[]>([])
  const [bmrsVersions, setBmrsVersions] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [newVersion, setNewVersion] = useState({ initiative: 'GFSI', version_label: '', notes: '' })
  const supabase = createClient()

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      const { data: p } = await supabase.from('profiles').select('*').eq('id', user?.id).single()
      setProfile(p)

      if (p?.role === 'admin') {
        const { data: u } = await supabase.from('profiles').select('*').order('full_name')
        setUsers(u || [])
      }

      const { data: v } = await supabase.from('bmrs_versions').select('*').order('published_at', { ascending: false })
      setBmrsVersions(v || [])
    }
    load()
  }, [])

  const saveProfile = async () => {
    setSaving(true)
    await supabase.from('profiles').update({
      full_name: profile.full_name,
      organisation: profile.organisation,
    }).eq('id', profile.id)
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const updateUserRole = async (userId: string, role: string) => {
    await supabase.from('profiles').update({ role }).eq('id', userId)
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, role } : u))
  }

  const publishBmRsVersion = async () => {
    if (!newVersion.version_label) return
    const { data } = await supabase.from('bmrs_versions').insert({
      initiative: newVersion.initiative,
      version_label: newVersion.version_label,
      notes: newVersion.notes,
      is_active: true,
    }).select().single()
    if (data) {
      setBmrsVersions(prev => [data, ...prev])
      setNewVersion({ initiative: 'GFSI', version_label: '', notes: '' })
    }
  }

  const tabs = [
    { key: 'profile', icon: Shield, label: 'My Profile' },
    { key: 'users', icon: Users, label: 'User Management' },
    { key: 'bmrs', icon: BookOpen, label: 'BmRs Versions' },
    { key: 'notifications', icon: Bell, label: 'Notifications' },
  ] as const

  return (
    <div className="flex gap-6 animate-slide-up">
      {/* Sidebar */}
      <div className="w-52 flex-shrink-0">
        <nav className="space-y-0.5">
          {tabs.map(t => {
            const Icon = t.icon
            return (
              <button key={t.key} onClick={() => setTab(t.key as SettingsTab)}
                className={clsx('w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition',
                  tab === t.key ? 'bg-gray-900 text-white font-medium' : 'text-gray-600 hover:bg-gray-100'
                )}>
                <Icon size={15} className={tab === t.key ? 'text-white' : 'text-gray-400'} />
                {t.label}
              </button>
            )
          })}
        </nav>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">

        {tab === 'profile' && profile && (
          <div className="card p-6 space-y-5 animate-fade-in">
            <h3 className="font-semibold text-gray-900">My Profile</h3>
            <div className="grid md:grid-cols-2 gap-4">
              {[
                { label: 'Full Name', key: 'full_name', type: 'text' },
                { label: 'Email', key: 'email', type: 'email', disabled: true },
                { label: 'Organisation', key: 'organisation', type: 'text' },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">{f.label}</label>
                  <input type={f.type} value={profile[f.key] || ''} disabled={f.disabled}
                    onChange={e => setProfile({...profile, [f.key]: e.target.value})}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-400" />
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Role</label>
                <div className="px-4 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-lg text-gray-600">
                  {ROLE_LABELS[profile.role] || profile.role}
                </div>
              </div>
            </div>
            <button onClick={saveProfile} disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium text-white disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg, #1a3587, #3668f5)' }}>
              {saved ? <><CheckCircle2 size={14} /> Saved!</> : <><Save size={14} /> {saving ? 'Saving…' : 'Save Changes'}</>}
            </button>
          </div>
        )}

        {tab === 'users' && (
          <div className="card overflow-hidden animate-fade-in">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">User Management</h3>
              <span className="text-sm text-gray-400">{users.length} users</span>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Email</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-gray-50 transition">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white"
                          style={{ background: 'linear-gradient(135deg, #1a3587, #3668f5)' }}>
                          {u.full_name?.charAt(0)}
                        </div>
                        <span className="font-medium text-gray-900">{u.full_name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-gray-500">{u.email}</td>
                    <td className="px-4 py-3.5">
                      <select value={u.role} onChange={e => updateUserRole(u.id, e.target.value)}
                        className="px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                        {ROLE_OPTIONS.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'bmrs' && (
          <div className="space-y-5 animate-fade-in">
            {/* Publish new version */}
            <div className="card p-6">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Plus size={16} /> Publish New BmRs Version
              </h3>
              <div className="grid md:grid-cols-3 gap-4 mb-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Initiative</label>
                  <select value={newVersion.initiative} onChange={e => setNewVersion({...newVersion, initiative: e.target.value})}
                    className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="GFSI">GFSI</option>
                    <option value="SSCI">SSCI</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Version Label</label>
                  <input value={newVersion.version_label} onChange={e => setNewVersion({...newVersion, version_label: e.target.value})}
                    placeholder="e.g. GFSI BmRs v2024.1"
                    className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Notes</label>
                  <input value={newVersion.notes} onChange={e => setNewVersion({...newVersion, notes: e.target.value})}
                    placeholder="What changed?"
                    className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <button onClick={publishBmRsVersion} disabled={!newVersion.version_label}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-40"
                style={{ background: 'linear-gradient(135deg, #1a3587, #3668f5)' }}>
                <Plus size={14} /> Publish Version
              </button>
            </div>

            {/* Version history */}
            <div className="card overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100">
                <h3 className="font-semibold text-gray-900">Version History</h3>
              </div>
              <div className="divide-y divide-gray-50">
                {bmrsVersions.map(v => (
                  <div key={v.id} className="px-6 py-4 flex items-center gap-4">
                    <span className={v.initiative === 'GFSI' ? 'badge-gfsi' : 'badge-ssci'}>{v.initiative}</span>
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">{v.version_label}</div>
                      {v.notes && <div className="text-xs text-gray-400 mt-0.5">{v.notes}</div>}
                    </div>
                    {v.is_active && (
                      <span className="flex items-center gap-1 text-xs text-green-600 font-medium bg-green-50 px-2 py-1 rounded-full">
                        <CheckCircle2 size={10} /> Active
                      </span>
                    )}
                    <span className="text-xs text-gray-400">
                      {new Date(v.published_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'notifications' && (
          <div className="card p-6 animate-fade-in">
            <h3 className="font-semibold text-gray-900 mb-5">Notification Preferences</h3>
            <div className="space-y-4">
              {[
                { label: 'Deadline approaching (7 days)', desc: 'Get notified when a benchmark deadline is 7 days away', defaultOn: true },
                { label: 'Deadline approaching (14 days)', desc: 'Earlier warning for upcoming deadlines', defaultOn: true },
                { label: 'New finding raised', desc: 'When an STM raises a finding on your benchmark', defaultOn: true },
                { label: 'CAPA response received', desc: 'When a CPO submits a corrective action plan', defaultOn: true },
                { label: 'New message', desc: 'When you receive a new platform message', defaultOn: true },
                { label: 'Phase transition', desc: 'When a benchmark moves to the next phase', defaultOn: false },
                { label: 'SC dossier submitted', desc: 'When a dossier is submitted for SC review', defaultOn: false },
              ].map(pref => (
                <div key={pref.label} className="flex items-start gap-4 py-3 border-b border-gray-100 last:border-0">
                  <input type="checkbox" defaultChecked={pref.defaultOn} id={pref.label}
                    className="mt-0.5 w-4 h-4 rounded accent-blue-600 cursor-pointer" />
                  <label htmlFor={pref.label} className="flex-1 cursor-pointer">
                    <div className="text-sm font-medium text-gray-800">{pref.label}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{pref.desc}</div>
                  </label>
                </div>
              ))}
            </div>
            <button className="mt-4 flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium text-white"
              style={{ background: 'linear-gradient(135deg, #1a3587, #3668f5)' }}>
              <Save size={14} /> Save Preferences
            </button>
          </div>
        )}

      </div>
    </div>
  )
}
