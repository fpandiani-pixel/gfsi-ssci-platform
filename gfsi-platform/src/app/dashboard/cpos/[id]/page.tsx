import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import CPOProfile from '@/components/cpos/CPOProfile'

export default async function CPODetailPage({ params }: { params: { id: string } }) {
  const supabase = createClient()

  const { data: cpo } = await supabase
    .from('cpos')
    .select('*')
    .eq('id', params.id)
    .single()

  if (!cpo) notFound()

  const { data: benchmarks } = await supabase
    .from('benchmark_overview')
    .select('*')
    .eq('cpo_name', cpo.name) // simplified join

  return <CPOProfile cpo={cpo} benchmarks={benchmarks || []} />
}
