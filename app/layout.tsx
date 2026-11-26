import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'Vértice',
  description: 'Tablero de decisiones financieras',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&family=Sora:wght@600;700&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <nav className="sticky top-0 z-10 border-b border-grafito-800 bg-grafito-950/80 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center gap-5 overflow-x-auto px-4 py-3 text-sm">
            <Link href="/" className="mr-2 flex shrink-0 items-center gap-2 font-semibold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              <img src="/logo.svg" alt="" width={26} height={26} /> Vértice
            </Link>
            {[['/hoy', 'Hoy'], ['/conciliacion', 'Conciliación'], ['/reglas', 'Reglas'], ['/metas', 'Metas'],
              ['/simulador', 'Simulador'], ['/cargar', 'Cargar']].map(([href, label]) => (
              <Link key={href} href={href} className="shrink-0 hover:text-marca">{label}</Link>
            ))}
          </div>
        </nav>
        {children}
      </body>
    </html>
  );
}
