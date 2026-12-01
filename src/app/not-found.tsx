import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[75vh] flex-col items-center justify-center px-6 text-center">
      <span className="font-mono text-xs uppercase tracking-[0.25em] text-[var(--accent)]">
        404 — Not Found
      </span>
      <h1 className="mt-3 text-3xl font-bold text-[var(--foreground)] sm:text-4xl">
        Page not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-[var(--muted)]">
        The requested route does not exist on this portfolio.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-full bg-[var(--accent)] px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-black transition-opacity hover:opacity-90"
      >
        Back to Portfolio
      </Link>
    </div>
  );
}
