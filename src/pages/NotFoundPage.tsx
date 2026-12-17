import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function NotFoundPage() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#FFF6F0] px-4 py-20 dark:bg-[#141016]">
      <div className="max-w-md text-center">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#CC5A7A] dark:text-[#E57A98]">
          404
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-[#1D1B1E] sm:text-4xl dark:text-[#F5EFF2]">
          Page Not Found
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#5C5458] dark:text-[#B8ADB3]">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#CC5A7A] px-6 py-2.5 text-xs font-semibold text-white hover:brightness-105 dark:bg-[#E57A98] dark:text-[#141016]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Return Home
        </Link>
      </div>
    </main>
  );
}
