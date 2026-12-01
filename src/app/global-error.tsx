"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body className="flex min-h-screen flex-col items-center justify-center bg-[#050505] px-6 text-center text-[#f0f0f5] font-sans antialiased">
        <span className="font-mono text-xs uppercase tracking-[0.25em] text-[#00f0ff]">
          Application Error
        </span>
        <h2 className="mt-3 text-2xl font-bold sm:text-3xl">
          Unable to load the portfolio right now
        </h2>
        <p className="mt-2 max-w-md text-sm text-[#94a3b8]">
          {error?.message || "A critical error occurred while rendering the layout."}
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="mt-6 rounded-full bg-[#00f0ff] px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-black"
        >
          Retry
        </button>
      </body>
    </html>
  );
}
