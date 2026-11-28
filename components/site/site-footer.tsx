import Link from 'next/link'
import { Camera as Instagram, Mail, MapPin, MessageCircle } from 'lucide-react'
import type { PublicSettings } from '@/lib/db/queries'
import { whatsappLink } from '@/lib/utils/format'
import { Logo } from './logo'

export function SiteFooter({ settings }: { settings: PublicSettings }) {
  return (
    <footer className="border-t border-gold/30 bg-forest text-champagne">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-3 md:px-6">
        <div className="flex flex-col gap-4">
          <Logo />
          <p className="max-w-xs text-sm leading-relaxed text-champagne/75">{settings.tagline}</p>
        </div>
        <nav aria-label="Footer" className="flex flex-col gap-3 text-sm">
          <h2 className="font-serif text-base text-gold">Explore</h2>
          <Link href="/services" className="text-champagne/80 hover:text-gold">Services &amp; Prices</Link>
          <Link href="/gallery" className="text-champagne/80 hover:text-gold">Design Gallery</Link>
          <Link href="/book" className="text-champagne/80 hover:text-gold">Book an Appointment</Link>
          <Link href="/about" className="text-champagne/80 hover:text-gold">About the Studio</Link>
        </nav>
        <div className="flex flex-col gap-3 text-sm">
          <h2 className="font-serif text-base text-gold">Get in touch</h2>
          {settings.location && (
            <p className="flex items-start gap-2 text-champagne/80">
              <MapPin className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
              {settings.location}
            </p>
          )}
          {settings.whatsapp_number && (
            <a href={whatsappLink(settings.whatsapp_number)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-champagne/80 hover:text-gold">
              <MessageCircle className="size-4 text-gold" aria-hidden="true" />
              WhatsApp {settings.whatsapp_number}
            </a>
          )}
          {settings.email && (
            <a href={`mailto:${settings.email}`} className="flex items-center gap-2 text-champagne/80 hover:text-gold">
              <Mail className="size-4 text-gold" aria-hidden="true" />
              {settings.email}
            </a>
          )}
          {settings.instagram_url && (
            <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-champagne/80 hover:text-gold">
              <Instagram className="size-4 text-gold" aria-hidden="true" />
              Instagram
            </a>
          )}
        </div>
      </div>
      <div className="border-t border-gold/15">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-champagne/60 md:px-6">
          {`© ${new Date().getFullYear()} ${settings.business_name}. All rights reserved.`}
        </p>
      </div>
    </footer>
  )
}
