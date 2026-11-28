import type { Metadata } from 'next'
import { Camera as Instagram, Mail, MapPin, MessageCircle } from 'lucide-react'
import { ContactForm } from '@/components/site/contact-form'
import { PageHero } from '@/components/site/section-heading'
import { getPublicSettings } from '@/lib/db/queries'
import { whatsappLink } from '@/lib/utils/format'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Contact Ahwa,zZ Henna Studio by WhatsApp, email or Instagram.',
}

export default async function ContactPage() {
  const s = await getPublicSettings()
  const items = [
    s.whatsapp_number && { icon: MessageCircle, label: 'WhatsApp', value: s.whatsapp_number, href: whatsappLink(s.whatsapp_number) },
    s.email && { icon: Mail, label: 'Email', value: s.email, href: `mailto:${s.email}` },
    s.instagram_url && { icon: Instagram, label: 'Instagram', value: 'Follow our work', href: s.instagram_url },
    s.location && { icon: MapPin, label: 'Location', value: s.location },
  ].filter(Boolean) as { icon: typeof Mail; label: string; value: string; href?: string }[]

  return (
    <>
      <PageHero eyebrow="Contact" title="Get in touch" description="Questions about designs, events or availability? We would love to hear from you." />
      <section className="px-4 py-16 md:px-6 md:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-5">
          <ul className="flex flex-col gap-4 md:col-span-2">
            {items.map((item) => (
              <li key={item.label} className="flex items-start gap-4 rounded-xl border border-border bg-card p-5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-champagne text-primary">
                  <item.icon className="size-5" aria-hidden="true" />
                </span>
                <div className="flex flex-col">
                  <span className="text-xs uppercase tracking-widest text-gold">{item.label}</span>
                  {item.href ? (
                    <a href={item.href} target="_blank" rel="noopener noreferrer" className="font-medium text-ink hover:text-primary">
                      {item.value}
                    </a>
                  ) : (
                    <span className="font-medium text-ink">{item.value}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <div className="rounded-2xl border border-border bg-card p-6 md:col-span-3 md:p-8">
            <h2 className="mb-6 font-serif text-2xl text-forest">Send a message</h2>
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  )
}
