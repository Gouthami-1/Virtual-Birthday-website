import { safely } from '@/lib/safely'
import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { cakes, candles } from '@/lib/db/schema'
import { decodeDataUrl, keyMatches } from '@/lib/cake-server'

type Ctx = { params: Promise<{ slug: string; id: string }> }

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function handleGET(req: Request, { params }: Ctx) {
  const { slug, id } = await params
  if (!UUID_RE.test(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const [cake] = await db.select().from(cakes).where(eq(cakes.slug, slug)).limit(1)
  if (!cake) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  if (!keyMatches(req.headers.get('x-owner-key'), cake.ownerKeyHash)) {
    return NextResponse.json({ error: 'Only the cake owner can hear wishes' }, { status: 403 })
  }

  const [candle] = await db
    .select({ audio: candles.audio })
    .from(candles)
    .where(and(eq(candles.id, id), eq(candles.cakeId, cake.id)))
    .limit(1)
  if (!candle?.audio) return NextResponse.json({ error: 'No wish recorded' }, { status: 404 })

  const decoded = decodeDataUrl(candle.audio, 'audio')
  if (!decoded) return NextResponse.json({ error: 'No wish recorded' }, { status: 404 })

  return new Response(new Uint8Array(decoded.bytes), {
    headers: {
      'Content-Type': decoded.mime,
      'Cache-Control': 'private, no-store',
    },
  })
}

export const GET = safely(handleGET)
