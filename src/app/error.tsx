"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Portfolio application error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <span className="font-mono text-xs uppercase tracking-[0.25em] text-[var(--accent)]">
        Runtime Recovery
      </span>
      <h2 className="mt-3 text-2xl font-bold text-[var(--foreground)] sm:text-3xl">
        Something went wrong while rendering this view
      </h2>
      <p className="mt-2 max-w-md text-sm text-[var(--muted)]">
        An unexpected client or server error occurred. You can retry rendering safely below.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-full bg-[var(--accent)] px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-black transition-opacity hover:opacity-90"
        >
          Try Again
        </button>
        <Link
          href="/"
          className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 font-mono text-xs uppercase tracking-wider text-[var(--foreground)] hover:border-[var(--accent)]"
        >
          Reload Home
        </Link>
      </div>
    </div>
  );
}
