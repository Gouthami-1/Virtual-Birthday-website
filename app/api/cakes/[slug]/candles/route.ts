import { safely } from '@/lib/safely'
import { NextResponse } from 'next/server'
import { eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { candles } from '@/lib/db/schema'
import { CANDLES, cleanName, MAX_CANDLES } from '@/lib/cake-options'
import { isValidAudio } from '@/lib/cake-server'

type Ctx = { params: Promise<{ slug: string }> }

async function handlePOST(req: Request, { params }: Ctx) {
  const { slug } = await params
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const name = cleanName(body.name)
  const design = body.design
  if (!name) {
    return NextResponse.json({ error: 'Please add your name (up to 12 letters)' }, { status: 400 })
  }
  if (typeof design !== 'number' || !Number.isInteger(design) || design < 0 || design >= CANDLES.length) {
    return NextResponse.json({ error: 'Pick a candle first' }, { status: 400 })
  }

  let audio: string | null = null
  if (body.audio != null) {
    if (!isValidAudio(body.audio)) {
      return NextResponse.json({ error: 'That recording is too long or not supported' }, { status: 400 })
    }
    audio = body.audio
  }

  const result = await db.transaction(async (tx) => {
    const locked = await tx.execute(sql`select id from cakes where slug = ${slug} for update`)
    const cakeId = (locked.rows[0] as { id: string } | undefined)?.id
    if (!cakeId) return { status: 404 as const }

    const [{ count }] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(candles)
      .where(eq(candles.cakeId, cakeId))
    if (count >= MAX_CANDLES) return { status: 409 as const }

    const [row] = await tx
      .insert(candles)
      .values({ cakeId, name, design, audio, isOwner: false })
      .returning({ id: candles.id })
    return { status: 200 as const, id: row.id }
  })

  if (result.status === 404) return NextResponse.json({ error: 'Cake not found' }, { status: 404 })
  if (result.status === 409) {
    return NextResponse.json({ error: 'All 9 friend spots on this cake are taken' }, { status: 409 })
  }
  return NextResponse.json({ id: result.id })
}

export const POST = safely(handlePOST)
