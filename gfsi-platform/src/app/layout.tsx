import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'GFSI × SSCI Unified Benchmarking Platform',
  description: 'Unified benchmarking platform for GFSI and SSCI certification programme owners',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
