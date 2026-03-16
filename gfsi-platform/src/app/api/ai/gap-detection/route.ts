import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { criterionText, cpoResponse } = await req.json()
  if (!criterionText || !cpoResponse) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: `You are a technical expert assisting GFSI and SSCI benchmarking assessors.
Your role is to analyse a CPO's self-assessment response against a BmRs criterion and identify gaps.
Respond ONLY with a JSON object — no preamble, no markdown fences. Format:
{
  "alignment": "aligned" | "partial" | "not_aligned",
  "confidence": 0.0–1.0,
  "gaps": ["gap 1", "gap 2"],
  "strengths": ["strength 1"],
  "recommendation": "one sentence recommendation for the CPO"
}`,
        messages: [{
          role: 'user',
          content: `BmRs Criterion:\n${criterionText}\n\nCPO Response:\n${cpoResponse}\n\nAnalyse this response and return the JSON assessment.`
        }]
      })
    })

    const data = await response.json()
    const text = data.content?.map((b: any) => b.text || '').join('') || '{}'
    const clean = text.replace(/```json|```/g, '').trim()
    const result = JSON.parse(clean)

    return NextResponse.json(result)
  } catch (err) {
    console.error('AI gap detection error:', err)
    return NextResponse.json({ error: 'AI analysis failed' }, { status: 500 })
  }
}
