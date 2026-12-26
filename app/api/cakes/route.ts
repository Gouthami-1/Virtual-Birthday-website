import { NextResponse } from 'next/server'
import { db, ensureSchema } from '@/lib/db'
import { cakes, candles } from '@/lib/db/schema'
import { cleanName, DEFAULT_DECOR, parseConfig } from '@/lib/cake-options'
import { hashKey, isValidAudio, isValidPhoto, newOwnerKey, newSlug } from '@/lib/cake-server'

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const ownerName = cleanName(body.ownerName)
  const config = parseConfig(body.config)
  if (!ownerName || !config) {
    return NextResponse.json({ error: 'Name or cake choices are missing' }, { status: 400 })
  }

  let photo: string | null = null
  if (body.photo != null) {
    if (!isValidPhoto(body.photo)) {
      return NextResponse.json({ error: 'That photo is too large or not supported' }, { status: 400 })
    }
    photo = body.photo
  }

  let audio: string | null = null
  if (body.audio != null) {
    if (!isValidAudio(body.audio)) {
      return NextResponse.json({ error: 'That recording is too long or not supported' }, { status: 400 })
    }
    audio = body.audio
  }

  const slug = newSlug()
  const ownerKey = newOwnerKey()

  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: 'No database is connected yet. Add DATABASE_URL and redeploy.' }, { status: 503 })
  }

  try {
    await ensureSchema()
    await db.transaction(async (tx) => {
      const [cake] = await tx
        .insert(cakes)
        .values({
          slug,
          ownerKeyHash: hashKey(ownerKey),
          ownerName,
          config,
          decor: DEFAULT_DECOR,
          photo,
          photoV: photo ? 1 : 0,
        })
        .returning({ id: cakes.id })

      await tx.insert(candles).values({
        cakeId: cake.id,
        name: ownerName,
        design: config.candle,
        audio,
        isOwner: true,
      })
    })
  } catch (e) {
    console.error('Could not save the cake', e)
    return NextResponse.json({ error: 'The database could not save the cake. Check DATABASE_URL.' }, { status: 500 })
  }

  return NextResponse.json({ slug, ownerKey })
}
