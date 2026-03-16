import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { stmNotes, criterionNumber, criterionTitle, criterionDescription, cpoName, initiative } = await req.json()

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: `You are an expert technical writer for ${initiative} benchmarking assessments.
Draft a professional, formal finding report entry based on STM notes.
Respond ONLY with JSON — no markdown. Format:
{
  "title": "concise finding title",
  "classification": "major" | "minor" | "observation",
  "description": "formal 2-3 sentence finding description with BmRs reference",
  "capaCategory": "suggested CAPA category",
  "suggestedCapaAction": "one sentence corrective action suggestion"
}`,
        messages: [{
          role: 'user',
          content: `CPO: ${cpoName}
Initiative: ${initiative}
Criterion: ${criterionNumber} — ${criterionTitle}
Requirement: ${criterionDescription}

STM Notes from Office Visit:
${stmNotes}

Draft a formal finding report entry as JSON.`
        }]
      })
    })

    const data = await response.json()
    const text = data.content?.map((b: any) => b.text || '').join('') || '{}'
    const result = JSON.parse(text.replace(/```json|```/g, '').trim())
    return NextResponse.json(result)
  } catch (err) {
    console.error('Findings drafting error:', err)
    return NextResponse.json({ error: 'AI drafting failed' }, { status: 500 })
  }
}
