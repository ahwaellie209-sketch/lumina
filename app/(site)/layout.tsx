import { MessageCircle } from 'lucide-react'
import { SiteFooter } from '@/components/site/site-footer'
import { SiteHeader } from '@/components/site/site-header'
import { getPublicSettings } from '@/lib/db/queries'
import { whatsappLink } from '@/lib/utils/format'

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getPublicSettings()
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-gold focus:px-4 focus:py-2 focus:text-forest">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter settings={settings} />
      {settings.whatsapp_number && (
        <a
          href={whatsappLink(settings.whatsapp_number, `Hello ${settings.business_name}, I would like to ask about henna.`)}
          target="_blank"
          rel="noopener noreferrer"
          className="fixed bottom-5 right-5 z-30 inline-flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg ring-2 ring-gold transition-transform hover:scale-105"
        >
          <MessageCircle className="size-6" aria-hidden="true" />
          <span className="sr-only">Chat with us on WhatsApp</span>
        </a>
      )}
    </div>
  )
}
