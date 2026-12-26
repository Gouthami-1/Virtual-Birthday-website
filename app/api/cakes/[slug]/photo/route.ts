import { safely } from '@/lib/safely'
import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { cakes } from '@/lib/db/schema'
import { decodeDataUrl } from '@/lib/cake-server'

type Ctx = { params: Promise<{ slug: string }> }

async function handleGET(_req: Request, { params }: Ctx) {
  const { slug } = await params
  const [cake] = await db
    .select({ photo: cakes.photo })
    .from(cakes)
    .where(eq(cakes.slug, slug))
    .limit(1)
  const decoded = cake?.photo ? decodeDataUrl(cake.photo, 'photo') : null
  if (!decoded) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  return new Response(new Uint8Array(decoded.bytes), {
    headers: {
      'Content-Type': decoded.mime,
      'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
    },
  })
}

export const GET = safely(handleGET)
