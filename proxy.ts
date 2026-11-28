import { NextResponse, type NextRequest } from 'next/server'

/** Fast redirect for visitors without a session cookie. Every admin page and action also verifies the session server-side. */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname.startsWith('/admin') && pathname !== '/admin/login' && !request.cookies.has('ahwazz_session')) {
    return NextResponse.redirect(new URL('/admin/login', request.url))
  }
  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*'],
}
