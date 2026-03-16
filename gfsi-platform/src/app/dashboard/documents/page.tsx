'use client'

import { useEffect, useState, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { FileText, Upload, Search, CheckCircle2, Download, Eye } from 'lucide-react'
import { format } from 'date-fns'
import clsx from 'clsx'

const DOC_TYPES = ['all', 'application', 'self_assessment', 'evidence', 'capa', 'findings_report', 'contract', 'sc_dossier', 'other']

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const fileRef = useRef<HTMLInputElement>(null)
  const supabase = createClient()

  useEffect(() => {
    supabase
      .from('documents')
      .select('*, uploader:profiles(*)')
      .order('created_at', { ascending: false })
      .then(({ data }) => { setDocuments(data || []); setLoading(false) })
  }, [])

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)

    const { data: { user } } = await supabase.auth.getUser()
    const filePath = `${user?.id}/${Date.now()}-${file.name}`

    const { error: storageError } = await supabase.storage
      .from('documents').upload(filePath, file)

    if (!storageError) {
      const { data } = await supabase.from('documents').insert({
        title: file.name.replace(/\.[^.]+$/, ''),
        file_name: file.name,
        file_path: filePath,
        file_size_bytes: file.size,
        mime_type: file.type,
        doc_type: 'other',
        uploaded_by: user?.id,
      }).select('*, uploader:profiles(*)').single()

      if (data) setDocuments(prev => [data, ...prev])
    }
    setUploading(false)
  }

  const filtered = documents.filter(d => {
    if (search && !d.title.toLowerCase().includes(search.toLowerCase())) return false
    if (typeFilter !== 'all' && d.doc_type !== typeFilter) return false
    return true
  })

  const formatSize = (bytes: number) => {
    if (!bytes) return '—'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const iconColor: Record<string, string> = {
    application: '#3668f5', self_assessment: '#7c3aed', evidence: '#059669',
    capa: '#d97706', findings_report: '#dc2626', contract: '#0891b2',
    sc_dossier: '#1a3587', other: '#6b7280'
  }

  return (
    <div className="space-y-5 animate-slide-up">
      {/* Toolbar */}
      <div className="card p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search documents…"
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
          {DOC_TYPES.map(t => <option key={t} value={t}>{t === 'all' ? 'All types' : t.replace('_', ' ')}</option>)}
        </select>
        <span className="text-sm text-gray-400">{filtered.length} documents</span>
        <input ref={fileRef} type="file" className="hidden" onChange={handleUpload} />
        <button onClick={() => fileRef.current?.click()} disabled={uploading}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50 transition"
          style={{ background: 'linear-gradient(135deg, #1a3587, #3668f5)' }}>
          <Upload size={14} />
          {uploading ? 'Uploading…' : 'Upload'}
        </button>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array(6).fill(0).map((_, i) => <div key={i} className="card h-32 animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <FileText size={40} className="text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No documents found</p>
          <button onClick={() => fileRef.current?.click()}
            className="mt-4 px-4 py-2 text-sm font-medium text-blue-600 hover:underline">
            Upload your first document
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(doc => (
            <div key={doc.id} className="card p-5 hover:shadow-md transition group">
              <div className="flex items-start gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: (iconColor[doc.doc_type] || '#6b7280') + '15' }}>
                  <FileText size={18} style={{ color: iconColor[doc.doc_type] || '#6b7280' }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 truncate">{doc.title}</div>
                  <div className="text-xs text-gray-400 mt-0.5 capitalize">{doc.doc_type?.replace('_', ' ')}</div>
                </div>
                {doc.is_final && (
                  <span className="flex items-center gap-1 text-xs font-medium text-green-600">
                    <CheckCircle2 size={12} /> Final
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3 text-xs text-gray-400 mb-3">
                <span>v{doc.version}</span>
                <span>·</span>
                <span>{formatSize(doc.file_size_bytes)}</span>
                <span>·</span>
                <span>{format(new Date(doc.created_at), 'd MMM yyyy')}</span>
              </div>

              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition">
                <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 hover:bg-gray-50 transition">
                  <Eye size={12} /> Preview
                </button>
                <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 hover:bg-gray-50 transition">
                  <Download size={12} /> Download
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
