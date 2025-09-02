import './globals.css';
import Providers from './providers';
export const metadata = { title: 'DocenteIA', description: 'Lección guiada por JSON' };

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es">
      <body className="min-h-screen">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
