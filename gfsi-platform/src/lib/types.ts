export type InitiativeType = 'GFSI' | 'SSCI' | 'BOTH'
export type BenchmarkPhase = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'MCA'
export type BenchmarkStatus = 'active' | 'on_hold' | 'completed' | 'cancelled'
export type AlignmentScore = 'aligned' | 'partial' | 'not_aligned' | 'pending'
export type FindingClassification = 'major' | 'minor' | 'observation'
export type FindingStatus = 'open' | 'capa_submitted' | 'capa_accepted' | 'closed'
export type CapaStatus = 'draft' | 'submitted' | 'under_review' | 'accepted' | 'rejected' | 'closed'
export type UserRole = 'cpo' | 'stm_gfsi' | 'stm_ssci' | 'hoo' | 'sc_member' | 'admin'
export type RecognitionStatus = 'not_recognized' | 'conditional' | 'recognized' | 'suspended' | 'withdrawn'
export type DocumentType = 'application' | 'self_assessment' | 'evidence' | 'capa' | 'findings_report' | 'contract' | 'sc_dossier' | 'other'

export interface Profile {
  id: string
  full_name: string
  email: string
  role: UserRole
  organisation?: string
  avatar_url?: string
  created_at: string
  updated_at: string
}

export interface CPO {
  id: string
  name: string
  short_code: string
  initiative: InitiativeType
  contact_name?: string
  contact_email?: string
  website?: string
  country?: string
  recognition_status_gfsi: RecognitionStatus
  recognition_status_ssci: RecognitionStatus
  salesforce_account_id?: string
  notes?: string
  created_at: string
  updated_at: string
}

export interface BmRsVersion {
  id: string
  initiative: InitiativeType
  version_label: string
  published_at: string
  is_active: boolean
  notes?: string
  created_by?: string
  created_at: string
}

export interface Criterion {
  id: string
  bmrs_version_id: string
  chapter: string
  criterion_number: string
  title: string
  description: string
  initiative: InitiativeType
  is_active: boolean
  created_at: string
}

export interface Benchmark {
  id: string
  cpo_id: string
  initiative: 'GFSI' | 'SSCI'
  bmrs_version_id?: string
  current_phase: BenchmarkPhase
  status: BenchmarkStatus
  stm_owner_id?: string
  start_date: string
  target_completion_date?: string
  actual_completion_date?: string
  recognition_outcome?: RecognitionStatus
  notes?: string
  created_at: string
  updated_at: string
  // Joined
  cpo?: CPO
  stm?: Profile
}

export interface BenchmarkPhaseRecord {
  id: string
  benchmark_id: string
  phase: BenchmarkPhase
  started_at?: string
  deadline?: string
  completed_at?: string
  extended_deadline?: string
  extension_reason?: string
  stm_notes?: string
  created_at: string
  updated_at: string
}

export interface Finding {
  id: string
  benchmark_id: string
  criterion_id?: string
  classification: FindingClassification
  title: string
  description: string
  ai_drafted: boolean
  stm_author_id: string
  status: FindingStatus
  raised_at: string
  closed_at?: string
  created_at: string
  updated_at: string
  // Joined
  criterion?: Criterion
  stm_author?: Profile
  capas?: CAPA[]
}

export interface CAPA {
  id: string
  finding_id: string
  benchmark_id: string
  description: string
  implementation_plan?: string
  ai_suggestion?: string
  status: CapaStatus
  iteration_count: number
  due_date?: string
  submitted_at?: string
  stm_assessment?: string
  accepted_at?: string
  closed_at?: string
  closure_evidence?: string
  created_at: string
  updated_at: string
}

export interface Document {
  id: string
  benchmark_id?: string
  cpo_id?: string
  doc_type: DocumentType
  title: string
  description?: string
  file_path: string
  file_name: string
  file_size_bytes?: number
  mime_type?: string
  version: number
  is_final: boolean
  initiative?: InitiativeType
  bmrs_version_id?: string
  uploaded_by: string
  finding_id?: string
  capa_id?: string
  created_at: string
}

export interface Message {
  id: string
  benchmark_id: string
  sender_id: string
  body: string
  is_read: boolean
  read_at?: string
  created_at: string
  // Joined
  sender?: Profile
}

export interface Deadline {
  id: string
  benchmark_id: string
  phase: BenchmarkPhase
  title: string
  due_date: string
  alert_days_before: number[]
  is_resolved: boolean
  resolved_at?: string
  created_at: string
}

export interface SCDossier {
  id: string
  benchmark_id: string
  stm_recommendation?: string
  findings_summary?: string
  capa_summary?: string
  ai_generated: boolean
  ai_draft?: string
  final_text?: string
  submitted_at?: string
  sc_vote?: string
  sc_vote_date?: string
  sc_notes?: string
  created_at: string
  updated_at: string
}

export interface BenchmarkOverview {
  id: string
  initiative: 'GFSI' | 'SSCI'
  current_phase: BenchmarkPhase
  status: BenchmarkStatus
  start_date: string
  target_completion_date?: string
  cpo_name: string
  cpo_code: string
  cpo_initiative: InitiativeType
  stm_name?: string
  open_findings_count: number
  pending_capas_count: number
  next_deadline?: string
  unread_messages: number
}

// Phase metadata
export const PHASES: Record<BenchmarkPhase, { label: string; fullName: string; typicalWeeks: string }> = {
  A: { label: 'A', fullName: 'Application', typicalWeeks: '2–4 weeks' },
  B: { label: 'B', fullName: 'Desktop Review', typicalWeeks: '4–8 weeks' },
  C: { label: 'C', fullName: 'Office Visit', typicalWeeks: '1–2 weeks' },
  D: { label: 'D', fullName: 'CAPA', typicalWeeks: '4–8 weeks' },
  E: { label: 'E', fullName: 'Public Consultation', typicalWeeks: '4 weeks' },
  F: { label: 'F', fullName: 'CA Implementation', typicalWeeks: '4–8 weeks' },
  G: { label: 'G', fullName: 'SC Decision', typicalWeeks: '1–2 weeks' },
  MCA: { label: 'MCA', fullName: 'Monitoring of Continued Alignment', typicalWeeks: 'Annual' },
}
