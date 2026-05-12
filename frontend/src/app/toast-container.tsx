'use client';

import dynamic from 'next/dynamic';

/**
 * ToastContainer — lazy load Toaster de tranh loi SSR prerender
 * Toaster can browser environment (useEffect, useTheme)
 */
const Toaster = dynamic(
  () => import('@/components/ui/sonner').then((m) => ({ default: m.Toaster })),
  { ssr: false },
);

export function ToastContainer() {
  return <Toaster richColors position="top-right" />;
}
