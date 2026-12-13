import type { Metadata } from 'next'
import { ThemeProvider, ThemeToggle } from '@/components/ThemeProvider'
import './globals.css'

export const metadata: Metadata = {
  title: 'AI-Ledger',
  description: 'A double-entry ledger with a natural-language assistant.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">
        <ThemeProvider>
          <div className="app-shell">
            <div className="utility-bar"><a href="/" className="brand-mark"><span className="brand-glyph">L</span><span>ledger<span className="brand-dot">.</span></span></a><ThemeToggle /></div>
            <div className="mx-auto max-w-7xl px-4 pb-10 pt-3 sm:px-6 lg:px-8 lg:pb-14">{children}</div>
          </div>
        </ThemeProvider>
      </body>
    </html>
  )
}
