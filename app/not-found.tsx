// app/not-found.tsx
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[rgb(var(--background))] text-[rgb(var(--foreground))]">
      <h1 className="text-6xl font-bold text-[rgb(var(--muted))] mb-4">404</h1>
      <p className="text-xl mb-8 text-[rgb(var(--muted))]">Page not found</p>
      <Link
        href="/"
        className="px-6 py-3 bg-[rgb(var(--accent))] text-white rounded-xl font-medium
                   hover:bg-[rgb(var(--accent-hover))] transition-colors"
      >
        Go home
      </Link>
    </div>
  );
}
