'use client';

/**
 * Global error boundary — thay the root layout khi co loi nghiem trong
 * Phai co <html> va <body> vi no thay the root layout
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="vi">
      <body>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', fontFamily: 'system-ui, sans-serif', gap: '16px', padding: '24px' }}>
          <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#DC2626', margin: 0 }}>Có lỗi xảy ra!</h2>
          <p style={{ color: '#6B7280', maxWidth: '400px', textAlign: 'center', margin: 0 }}>
            {error.message ?? 'Lỗi không xác định. Vui lòng thử lại.'}
          </p>
          <button
            onClick={reset}
            style={{ padding: '8px 16px', background: '#2563EB', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '14px' }}
          >
            Thử lại
          </button>
        </div>
      </body>
    </html>
  );
}
