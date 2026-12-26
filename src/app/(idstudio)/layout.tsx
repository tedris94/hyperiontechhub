import type { Metadata } from 'next'
import './idstudio-globals.css'

export const metadata: Metadata = {
  title: 'Hyperion ID Studio — Design. Manage. Verify. Print.',
  description: 'Organization ID & Badge Management Platform by Hyperion Tech Hub',
}

export default function IdStudioRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="idstudio-root min-h-screen antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  )
}
