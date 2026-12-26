import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Toaster } from 'sonner';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Falta Uno | Buscador de Partidos, Jugadores y Canchas - Zona Oeste',
  description:
    'Armá partidos, sumate con amigos y generá turnos colaborativos para reservar canchas en San Antonio de Padua, Ituzaingó, Castelar, Merlo y Morón.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`dark ${inter.variable}`}>
      <body className="pb-24 md:pb-12 antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        {children}
        <Toaster
          position="top-center"
          richColors
          theme="dark"
          toastOptions={{
            style: {
              background: '#0b1611',
              border: '1px solid rgba(16, 185, 129, 0.35)',
              color: '#f3f4f6',
            },
          }}
        />
      </body>
    </html>
  );
}
