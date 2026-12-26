import type { Metadata } from 'next'
import { CakeView } from '@/components/cake-view'

export const metadata: Metadata = {
  title: 'Happy Birthday - light a candle',
  description: 'Light a candle and leave a secret birthday wish on this cake.',
}

export default async function CakePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return <CakeView slug={slug} />
}
