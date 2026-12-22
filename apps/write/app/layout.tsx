import type { ReactNode } from 'react';

export const metadata = {
  title: 'Klaritee Writing Engine',
  description: 'Deterministic twelve-doctrine writing verification with replay, trace, and receipts.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif', background: '#0b1220', color: '#e8eefc' }}>
        {children}
      </body>
    </html>
  );
}
