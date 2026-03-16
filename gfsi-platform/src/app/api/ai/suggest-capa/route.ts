import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { findingTitle, findingDescription, classification, criterionText, initiative } = await req.json()

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 800,
        system: `You are a corrective action expert for ${initiative} certification benchmarking.
Suggest proven corrective actions for findings. Be specific and actionable.
Respond ONLY with JSON — no markdown. Format:
{
  "suggestedAction": "clear description of the corrective action (2-3 sentences)",
  "implementationSteps": ["step 1", "step 2", "step 3"],
  "evidenceRequired": ["evidence type 1", "evidence type 2"],
  "typicalTimeframe": "e.g. 4-6 weeks"
}`,
        messages: [{
          role: 'user',
          content: `Finding: ${findingTitle}
Classification: ${classification}
Description: ${findingDescription}
BmRs Requirement: ${criterionText || 'Not specified'}

Suggest a proven corrective action plan.`
        }]
      })
    })

    const data = await response.json()
    const text = data.content?.map((b: any) => b.text || '').join('') || '{}'
    const result = JSON.parse(text.replace(/```json|```/g, '').trim())
    return NextResponse.json(result)
  } catch (err) {
    console.error('CAPA suggestion error:', err)
    return NextResponse.json({ error: 'AI suggestion failed' }, { status: 500 })
  }
}
