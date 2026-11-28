'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CalendarClock, CalendarDays, Images, LayoutDashboard, LogOut, Mail, MessageSquareQuote, Scissors, Settings } from 'lucide-react'
import { logoutAction } from '@/app/actions/auth'
import { cn } from '@/lib/utils'

const LINKS = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/bookings', label: 'Bookings', icon: CalendarDays, countKey: 'pending' as const },
  { href: '/admin/services', label: 'Services', icon: Scissors },
  { href: '/admin/gallery', label: 'Gallery', icon: Images },
  { href: '/admin/availability', label: 'Availability', icon: CalendarClock },
  { href: '/admin/testimonials', label: 'Testimonials', icon: MessageSquareQuote, countKey: 'testimonials' as const },
  { href: '/admin/messages', label: 'Messages', icon: Mail, countKey: 'messages' as const },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
]

export function AdminNav({ counts, userName }: { counts: { pending: number; testimonials: number; messages: number }; userName: string }) {
  const pathname = usePathname()
  return (
    <aside className="flex flex-col bg-forest text-champagne md:sticky md:top-0 md:h-svh md:w-64 md:shrink-0">
      <div className="flex items-center justify-between gap-4 px-5 py-4 md:flex-col md:items-start md:py-6">
        <Link href="/admin/dashboard" className="font-serif text-xl text-gold">
          Ahwa,zZ Admin
        </Link>
        <p className="hidden text-xs text-champagne/60 md:block">{`Signed in as ${userName}`}</p>
      </div>
      <nav aria-label="Admin" className="overflow-x-auto md:flex-1 md:overflow-visible">
        <ul className="flex gap-1 px-3 pb-3 md:flex-col md:pb-0">
          {LINKS.map((link) => {
            const active = pathname.startsWith(link.href)
            const count = link.countKey ? counts[link.countKey] : 0
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors',
                    active ? 'bg-gold text-forest' : 'text-champagne/80 hover:bg-white/10 hover:text-champagne',
                  )}
                >
                  <link.icon className="size-4" aria-hidden="true" />
                  {link.label}
                  {count > 0 && (
                    <span className={cn('ml-auto rounded-full px-2 text-xs font-semibold', active ? 'bg-forest text-gold' : 'bg-gold text-forest')}>
                      {count}
                      <span className="sr-only"> pending</span>
                    </span>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
      <div className="hidden flex-col gap-1 border-t border-white/10 p-3 md:flex">
        <Link href="/" className="rounded-lg px-3 py-2 text-sm text-champagne/80 hover:bg-white/10">
          View website
        </Link>
        <form action={logoutAction}>
          <button type="submit" className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-champagne/80 hover:bg-white/10">
            <LogOut className="size-4" aria-hidden="true" /> Sign out
          </button>
        </form>
      </div>
    </aside>
  )
}
