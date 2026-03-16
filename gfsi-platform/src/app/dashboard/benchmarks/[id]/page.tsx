import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import BenchmarkDetail from '@/components/benchmarks/BenchmarkDetail'

export default async function BenchmarkPage({ params }: { params: { id: string } }) {
  const supabase = createClient()

  const { data: benchmark } = await supabase
    .from('benchmarks')
    .select('*, cpo:cpos(*), stm:profiles(*)')
    .eq('id', params.id)
    .single()

  if (!benchmark) notFound()

  const { data: phases } = await supabase
    .from('benchmark_phases')
    .select('*')
    .eq('benchmark_id', params.id)
    .order('phase')

  const { data: findings } = await supabase
    .from('findings')
    .select('*, criterion:criteria(*), stm_author:profiles(*), capas(*)')
    .eq('benchmark_id', params.id)
    .order('raised_at', { ascending: false })

  const { data: messages } = await supabase
    .from('messages')
    .select('*, sender:profiles(*)')
    .eq('benchmark_id', params.id)
    .order('created_at', { ascending: true })

  const { data: documents } = await supabase
    .from('documents')
    .select('*')
    .eq('benchmark_id', params.id)
    .order('created_at', { ascending: false })

  return (
    <BenchmarkDetail
      benchmark={benchmark}
      phases={phases || []}
      findings={findings || []}
      messages={messages || []}
      documents={documents || []}
    />
  )
}
