'use client';

import type { FC } from 'react';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

const ErrorPage: FC<ErrorProps> = ({ reset }) => (
  <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-8 text-center">
    <h1 className="text-2xl font-bold">Something went wrong</h1>
    <p className="text-base-content/60 max-w-md text-sm">
      The chat workspace hit an unexpected error. Your messages are safe — try
      again.
    </p>
    <button type="button" className="btn btn-primary" onClick={reset}>
      Try again
    </button>
  </main>
);

export default ErrorPage;
