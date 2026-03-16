-- ============================================================
-- DEMO DATA — Run after schema.sql to populate with sample data
-- Creates demo benchmarks, phases, findings, messages, CAPAs
-- ============================================================

-- Demo benchmark for GlobalGAP (GFSI)
INSERT INTO public.benchmarks (id, cpo_id, initiative, bmrs_version_id, current_phase, status, start_date, target_completion_date, notes)
VALUES (
  'c1000000-0000-0000-0000-000000000001',
  'b1000000-0000-0000-0000-000000000001', -- GlobalGAP
  'GFSI',
  'a1000000-0000-0000-0000-000000000001',
  'B',
  'active',
  '2026-01-15',
  '2026-09-30',
  'GlobalGAP GFSI benchmarking cycle 2026. Desktop review in progress.'
);

-- Demo benchmark for GlobalGAP (SSCI)
INSERT INTO public.benchmarks (id, cpo_id, initiative, bmrs_version_id, current_phase, status, start_date, target_completion_date, notes)
VALUES (
  'c1000000-0000-0000-0000-000000000002',
  'b1000000-0000-0000-0000-000000000001', -- GlobalGAP
  'SSCI',
  'a1000000-0000-0000-0000-000000000002',
  'C',
  'active',
  '2025-10-01',
  '2026-06-30',
  'GlobalGAP SSCI benchmarking — office visit scheduled.'
);

-- Demo benchmark for SQF (GFSI)
INSERT INTO public.benchmarks (id, cpo_id, initiative, bmrs_version_id, current_phase, status, start_date, target_completion_date)
VALUES (
  'c1000000-0000-0000-0000-000000000003',
  'b1000000-0000-0000-0000-000000000002', -- SQF
  'GFSI',
  'a1000000-0000-0000-0000-000000000001',
  'D',
  'active',
  '2025-09-01',
  '2026-05-31'
);

-- Demo benchmark for BSCI (SSCI)
INSERT INTO public.benchmarks (id, cpo_id, initiative, bmrs_version_id, current_phase, status, start_date, target_completion_date)
VALUES (
  'c1000000-0000-0000-0000-000000000004',
  'b1000000-0000-0000-0000-000000000003', -- BSCI
  'SSCI',
  'a1000000-0000-0000-0000-000000000002',
  'A',
  'active',
  '2026-03-01',
  '2026-12-31'
);

-- Demo benchmark for IFS (completed)
INSERT INTO public.benchmarks (id, cpo_id, initiative, bmrs_version_id, current_phase, status, start_date, actual_completion_date, recognition_outcome)
VALUES (
  'c1000000-0000-0000-0000-000000000005',
  'b1000000-0000-0000-0000-000000000004', -- IFS Food
  'GFSI',
  'a1000000-0000-0000-0000-000000000001',
  'MCA',
  'completed',
  '2024-03-01',
  '2025-01-15',
  'recognized'
);

-- Phase records for GlobalGAP GFSI benchmark
INSERT INTO public.benchmark_phases (benchmark_id, phase, started_at, deadline, completed_at)
VALUES
  ('c1000000-0000-0000-0000-000000000001', 'A', '2026-01-15', '2026-02-15', '2026-02-12'),
  ('c1000000-0000-0000-0000-000000000001', 'B', '2026-02-12', '2026-04-30', NULL);

-- Phase records for SQF GFSI benchmark
INSERT INTO public.benchmark_phases (benchmark_id, phase, started_at, deadline, completed_at)
VALUES
  ('c1000000-0000-0000-0000-000000000003', 'A', '2025-09-01', '2025-10-01', '2025-09-28'),
  ('c1000000-0000-0000-0000-000000000003', 'B', '2025-09-28', '2025-11-30', '2025-12-05'),
  ('c1000000-0000-0000-0000-000000000003', 'C', '2025-12-05', '2026-01-15', '2026-01-10'),
  ('c1000000-0000-0000-0000-000000000003', 'D', '2026-01-10', '2026-03-31', NULL);

-- Deadlines
INSERT INTO public.deadlines (benchmark_id, phase, title, due_date, alert_days_before)
VALUES
  ('c1000000-0000-0000-0000-000000000001', 'B', 'Desktop Review deadline', '2026-04-30', '{7,14,30}'),
  ('c1000000-0000-0000-0000-000000000003', 'D', 'CAPA submission deadline', '2026-03-31', '{7,14}'),
  ('c1000000-0000-0000-0000-000000000002', 'C', 'Office Visit report', '2026-03-25', '{7}'),
  ('c1000000-0000-0000-0000-000000000004', 'A', 'Application form deadline', '2026-03-20', '{7,14}');

-- Sample findings for SQF benchmark (Phase D - CAPA)
INSERT INTO public.findings (id, benchmark_id, criterion_id, classification, title, description, ai_drafted, status)
SELECT 
  'f1000000-0000-0000-0000-000000000001',
  'c1000000-0000-0000-0000-000000000003',
  c.id,
  'major',
  'Insufficient auditor qualification documentation',
  'The CPO has not provided sufficient evidence that all auditors meet the minimum qualification requirements specified in criterion 1.1. While a training programme exists, there is no systematic tracking of individual auditor compliance with education and experience thresholds.',
  true,
  'capa_submitted'
FROM public.criteria c WHERE c.criterion_number = '1.1' AND c.initiative = 'GFSI' LIMIT 1;

INSERT INTO public.findings (id, benchmark_id, criterion_id, classification, title, description, ai_drafted, status)
SELECT
  'f1000000-0000-0000-0000-000000000002',
  'c1000000-0000-0000-0000-000000000003',
  c.id,
  'minor',
  'Audit duration justification incomplete',
  'The audit protocol includes minimum duration requirements but lacks documented justification based on site complexity factors. The criteria for adjusting audit duration for complex sites are not systematically applied.',
  false,
  'open'
FROM public.criteria c WHERE c.criterion_number = '2.2' AND c.initiative = 'GFSI' LIMIT 1;

-- CAPA for the major finding
INSERT INTO public.capas (finding_id, benchmark_id, description, implementation_plan, ai_suggestion, status, iteration_count, due_date, submitted_at)
VALUES (
  'f1000000-0000-0000-0000-000000000001',
  'c1000000-0000-0000-0000-000000000003',
  'SQF will implement a centralised auditor competence register tracking education, experience, and training completions for each approved auditor. The register will be reviewed quarterly and linked to auditor approval renewals.',
  'Week 1-2: Design register template. Week 3: Populate with existing auditor data. Week 4: Implement quarterly review process. Week 5-6: Back-fill historical records and conduct management review.',
  'Consider implementing a digital competence management system that sends automated alerts when auditor certifications are approaching expiry. Link approval status directly to scheduling system to prevent unqualified auditors being assigned.',
  'submitted',
  1,
  '2026-03-31',
  NOW() - INTERVAL '3 days'
);

-- Sample SC dossier for IFS (completed)
INSERT INTO public.sc_dossiers (benchmark_id, stm_recommendation, findings_summary, capa_summary, ai_generated, submitted_at, sc_vote, sc_vote_date)
VALUES (
  'c1000000-0000-0000-0000-000000000005',
  'Full recognition recommended. IFS Food has demonstrated strong alignment across all BmRs chapters with all findings satisfactorily closed.',
  'Three findings raised during assessment: 1 minor (auditor documentation gap) and 2 observations. All findings were addressed within the CAPA period.',
  'All 3 CAPAs submitted within deadline. Evidence reviewed and accepted. No outstanding corrective actions.',
  true,
  '2025-01-05',
  'approved',
  '2025-01-15'
);

-- ============================================================
-- HOW TO CREATE DEMO USERS (via Supabase Dashboard)
-- ============================================================
-- After running this SQL, create users in Supabase Auth > Users:
-- 
-- 1. hoo@cgf-demo.org  | password: demo1234 | role: hoo
-- 2. stm.gfsi@cgf-demo.org | password: demo1234 | role: stm_gfsi
-- 3. stm.ssci@cgf-demo.org | password: demo1234 | role: stm_ssci
-- 4. cpo@globalgap-demo.org | password: demo1234 | role: cpo
--
-- Then update roles in profiles table:
-- UPDATE profiles SET role = 'hoo' WHERE email = 'hoo@cgf-demo.org';
-- UPDATE profiles SET role = 'stm_gfsi' WHERE email = 'stm.gfsi@cgf-demo.org';
-- UPDATE profiles SET role = 'stm_ssci' WHERE email = 'stm.ssci@cgf-demo.org';
--
-- For the CPO user, link to GlobalGAP:
-- INSERT INTO cpo_users (cpo_id, user_id, is_primary)
-- SELECT 'b1000000-0000-0000-0000-000000000001', id, true
-- FROM profiles WHERE email = 'cpo@globalgap-demo.org';
