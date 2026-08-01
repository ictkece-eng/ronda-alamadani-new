'use client';

import { useEffect } from 'react';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error ke console browser agar terlihat saat di-inspect
    console.error("Aplikasi menangkap Error:", error);
  }, [error]);

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-4">
      <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-2xl p-6 max-w-2xl w-full shadow-sm text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/50 mb-4">
          <svg className="h-6 w-6 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-red-800 dark:text-red-400 mb-2">Terjadi Kesalahan Aplikasi</h2>
        <p className="text-sm text-red-600 dark:text-red-300 mb-6">
          Mohon maaf, sistem menemukan error saat memuat halaman ini. Berikut adalah rincian errornya untuk dianalisis:
        </p>

        <div className="bg-white dark:bg-black/50 border border-red-100 dark:border-red-900/50 rounded-xl p-4 mb-6 text-left overflow-auto shadow-inner">
          <p className="text-sm font-mono text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words">
            <strong className="text-red-600 dark:text-red-400">Pesan Error:</strong> <br/>
            {error.message || "Unknown error occurred"}
          </p>
          {error.digest && (
            <p className="text-xs text-slate-500 mt-3 pt-3 border-t">
              Kode Pelacakan (Digest): {error.digest}
            </p>
          )}
        </div>

        <button
          onClick={() => reset()}
          className="inline-flex justify-center rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 transition-colors"
        >
          Coba Muat Ulang Halaman
        </button>
      </div>
    </div>
  );
}
