import { safely } from '@/lib/safely'
import { NextResponse } from 'next/server'
import { asc, desc, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { cakes, candles } from '@/lib/db/schema'
import { parseDecor } from '@/lib/cake-options'
import { isValidPhoto, keyMatches } from '@/lib/cake-server'

type Ctx = { params: Promise<{ slug: string }> }

async function handleGET(_req: Request, { params }: Ctx) {
  const { slug } = await params
  const [cake] = await db.select().from(cakes).where(eq(cakes.slug, slug)).limit(1)
  if (!cake) return NextResponse.json({ error: 'Cake not found' }, { status: 404 })

  const rows = await db
    .select({
      id: candles.id,
      name: candles.name,
      design: candles.design,
      isOwner: candles.isOwner,
      hasAudio: sql<boolean>`${candles.audio} is not null`,
    })
    .from(candles)
    .where(eq(candles.cakeId, cake.id))
    .orderBy(desc(candles.isOwner), asc(candles.createdAt))

  return NextResponse.json({
    slug: cake.slug,
    ownerName: cake.ownerName,
    config: cake.config,
    decor: cake.decor,
    photoUrl: cake.photo ? `/api/cakes/${cake.slug}/photo?v=${cake.photoV}` : null,
    candles: rows.map((r) => ({
      id: r.id,
      name: r.name,
      design: r.design,
      isOwner: r.isOwner,
      hasAudio: Boolean(r.hasAudio),
    })),
  })
}

async function handlePATCH(req: Request, { params }: Ctx) {
  const { slug } = await params
  const [cake] = await db.select().from(cakes).where(eq(cakes.slug, slug)).limit(1)
  if (!cake) return NextResponse.json({ error: 'Cake not found' }, { status: 404 })

  if (!keyMatches(req.headers.get('x-owner-key'), cake.ownerKeyHash)) {
    return NextResponse.json({ error: 'Only the cake owner can do that' }, { status: 403 })
  }

  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const update: Partial<typeof cakes.$inferInsert> = {}

  if (body.decor !== undefined) {
    const decor = parseDecor(body.decor)
    if (!decor) return NextResponse.json({ error: 'Invalid decor' }, { status: 400 })
    update.decor = decor
  }

  if (body.photo !== undefined) {
    if (!isValidPhoto(body.photo)) {
      return NextResponse.json({ error: 'That photo is too large or not supported' }, { status: 400 })
    }
    update.photo = body.photo
    update.photoV = cake.photoV + 1
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 })
  }

  await db.update(cakes).set(update).where(eq(cakes.id, cake.id))
  return NextResponse.json({ ok: true })
}

export const GET = safely(handleGET)
export const PATCH = safely(handlePATCH)
