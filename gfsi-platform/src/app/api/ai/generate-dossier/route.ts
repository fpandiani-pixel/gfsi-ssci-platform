import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { benchmarkId } = await req.json()
  if (!benchmarkId) return NextResponse.json({ error: 'Missing benchmarkId' }, { status: 400 })

  // Fetch all benchmark data
  const [
    { data: benchmark },
    { data: findings },
    { data: capas },
    { data: phases },
  ] = await Promise.all([
    supabase.from('benchmarks').select('*, cpo:cpos(*), stm:profiles(*)').eq('id', benchmarkId).single(),
    supabase.from('findings').select('*, criterion:criteria(*), capas(*)').eq('benchmark_id', benchmarkId),
    supabase.from('capas').select('*').eq('benchmark_id', benchmarkId),
    supabase.from('benchmark_phases').select('*').eq('benchmark_id', benchmarkId),
  ])

  if (!benchmark) return NextResponse.json({ error: 'Benchmark not found' }, { status: 404 })

  const contextData = {
    cpo: benchmark.cpo?.name,
    initiative: benchmark.initiative,
    startDate: benchmark.start_date,
    currentPhase: benchmark.current_phase,
    stm: benchmark.stm?.full_name,
    totalFindings: findings?.length || 0,
    majorFindings: findings?.filter((f: any) => f.classification === 'major').length || 0,
    minorFindings: findings?.filter((f: any) => f.classification === 'minor').length || 0,
    closedFindings: findings?.filter((f: any) => f.status === 'closed').length || 0,
    openFindings: findings?.filter((f: any) => f.status === 'open').length || 0,
    totalCapas: capas?.length || 0,
    closedCapas: capas?.filter((c: any) => c.status === 'closed').length || 0,
    findingsSummary: findings?.map((f: any) => `[${f.classification.toUpperCase()}] ${f.title}: ${f.description?.slice(0, 100)}`).join('\n') || 'None',
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1500,
        system: `You are a technical writer for ${benchmark.initiative} Steering Committee dossiers at the Consumer Goods Forum.
Write formal, professional SC dossier content. Be concise and factual.
Respond ONLY with JSON — no markdown. Format:
{
  "executiveSummary": "2-3 sentence overview for SC members",
  "processCompliance": "paragraph on timeline and phase compliance",
  "findingsSummary": "paragraph summarising all findings and their resolution status",
  "capaStatus": "paragraph on CAPA implementation",
  "stmRecommendation": "clear recommendation: Recognition / Conditional Recognition / Rejection with rationale",
  "conditions": ["condition 1 if conditional", "condition 2"],
  "nextSteps": "brief next steps paragraph"
}`,
        messages: [{
          role: 'user',
          content: `Generate a Steering Committee dossier for:

CPO: ${contextData.cpo}
Initiative: ${contextData.initiative}
STM: ${contextData.stm}
Start Date: ${contextData.startDate}
Current Phase: ${contextData.currentPhase}

Findings Summary:
- Total: ${contextData.totalFindings} (${contextData.majorFindings} major, ${contextData.minorFindings} minor)
- Closed: ${contextData.closedFindings} | Open: ${contextData.openFindings}
- CAPAs: ${contextData.closedCapas}/${contextData.totalCapas} closed

Findings detail:
${contextData.findingsSummary}

Generate the SC dossier JSON.`
        }]
      })
    })

    const data = await response.json()
    const text = data.content?.map((b: any) => b.text || '').join('') || '{}'
    const result = JSON.parse(text.replace(/```json|```/g, '').trim())

    // Save dossier to DB
    const { data: dossier } = await supabase.from('sc_dossiers').upsert({
      benchmark_id: benchmarkId,
      stm_recommendation: result.stmRecommendation,
      findings_summary: result.findingsSummary,
      capa_summary: result.capaStatus,
      ai_generated: true,
      ai_draft: JSON.stringify(result),
    }).select().single()

    return NextResponse.json({ dossier, content: result })
  } catch (err) {
    console.error('Dossier generation error:', err)
    return NextResponse.json({ error: 'AI generation failed' }, { status: 500 })
  }
}
