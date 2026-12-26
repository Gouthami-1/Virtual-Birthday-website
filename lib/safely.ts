import { NextResponse } from 'next/server'

/** Answers "busy, try again" instead of throwing when the database is overloaded or unreachable. */
export function safely<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args)
    } catch (e) {
      console.error('Request failed', e)
      return NextResponse.json(
        { error: 'The kitchen is busy. Please try again in a moment.' },
        { status: 503, headers: { 'Retry-After': '5' } },
      )
    }
  }
}
