import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'QuestScroll', description: 'Gamified study planner' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Fredoka:wght@400;600;700&family=Righteous&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
