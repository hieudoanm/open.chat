import type { Metadata } from 'next';
import Link from 'next/link';
import type { FC } from 'react';

export const metadata: Metadata = {
  title: 'Page not found',
};

const NotFound: FC = () => (
  <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-8 text-center">
    <p className="text-base-content/50 text-sm font-bold tracking-widest uppercase">
      404
    </p>
    <h1 className="text-3xl font-black">Channel not found</h1>
    <p className="text-base-content/60 max-w-md text-sm">
      This conversation does not exist — it may have been archived or the link
      is wrong.
    </p>
    <Link className="btn btn-primary" href="/">
      Back to Open Chat
    </Link>
  </main>
);

export default NotFound;
