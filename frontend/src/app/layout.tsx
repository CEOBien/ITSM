// Bat buoc dynamic rendering cho toan bo app (auth-dependent UI)
export const dynamic = 'force-dynamic';

import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';
import { ToastContainer } from './toast-container';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Mini ITSM System',
  description: 'He thong quan ly su co va thay doi IT',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body className={inter.className}>
        <Providers>
          {children}
          <ToastContainer />
        </Providers>
      </body>
    </html>
  );
}
