'use client';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center gap-3">
      <h2 className="text-base font-extrabold text-slate-900">
        Ocurrió un error al renderizar la pantalla
      </h2>
      <p className="text-xs text-slate-600 max-w-md break-words">
        {error.message || 'Error inesperado en la aplicación'}
      </p>
      <button
        type="button"
        onClick={reset}
        className="bg-rose-600 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
      >
        Reintentar
      </button>
    </main>
  );
}