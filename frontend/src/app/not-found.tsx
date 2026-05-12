import Link from 'next/link';

/**
 * Trang 404 — không tìm thấy
 */
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6">
      <h1 className="text-6xl font-bold text-muted-foreground">404</h1>
      <h2 className="text-2xl font-semibold">Trang không tìm thấy</h2>
      <p className="text-muted-foreground text-center max-w-md">
        Trang bạn đang tìm không tồn tại hoặc đã bị xoá.
      </p>
      <Link
        href="/"
        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
      >
        Về trang chủ
      </Link>
    </div>
  );
}
