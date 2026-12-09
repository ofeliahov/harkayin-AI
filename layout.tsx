import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Հարկային AI | ՀՀ հարկային օրենսգրքի օգնական',
  description: 'ՀՀ հարկային օրենսգրքի հիման վրա հարցերի պատասխաններ։',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="hy"><body>{children}</body></html>;
}
