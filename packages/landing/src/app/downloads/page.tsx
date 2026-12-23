import type { Metadata } from 'next';
import Link from 'next/link';
import type { FC } from 'react';
import { DOWNLOADS, RELEASES_URL } from '@/data/downloads';

export const metadata: Metadata = {
  title: 'Downloads',
  description:
    'Get Open Chat for macOS, Windows, Linux, Android and iOS — or use the web app right in your browser.',
  alternates: { canonical: '/downloads' },
};

const DownloadsPage: FC = () => (
  <div className="bg-base-200 text-base-content flex min-h-dvh flex-col">
    <header className="border-base-300 bg-base-100 border-b">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          Open Chat
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/" className="link link-hover">
            Workspace
          </Link>
          <span className="text-base-content/60">Downloads</span>
        </nav>
      </div>
    </header>

    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-12">
      <p className="text-primary text-sm font-medium tracking-wide uppercase">
        Downloads
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        Open Chat everywhere
      </h1>
      <p className="text-base-content/70 mt-3 max-w-2xl">
        The web app works in any modern browser today. Native desktop builds
        ship through the Tauri shell in <code>packages/apps/desktop/tauri</code>
        ; mobile builds follow on the Tauri mobile targets. Signed artifacts are
        published on{' '}
        <a
          href={RELEASES_URL}
          target="_blank"
          rel="noreferrer"
          className="link link-primary">
          GitHub Releases
        </a>
        .
      </p>

      <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {DOWNLOADS.map((platform) => {
          const Icon = platform.icon;
          const available = platform.status === 'available';
          return (
            <article
              key={platform.id}
              className="card border-base-300 bg-base-100 border shadow-sm">
              <div className="card-body gap-3">
                <div className="flex items-start justify-between">
                  <div className="bg-primary/10 text-primary rounded-box flex size-11 items-center justify-center">
                    <Icon className="size-6" aria-hidden />
                  </div>
                  {available ? (
                    <span className="badge badge-success badge-sm">
                      Available
                    </span>
                  ) : (
                    <span className="badge badge-ghost badge-sm">
                      Coming soon
                    </span>
                  )}
                </div>
                <div>
                  <h2 className="card-title text-base">{platform.name}</h2>
                  <p className="text-base-content/60 text-sm">{platform.os}</p>
                </div>
                <ul className="text-base-content/70 flex flex-wrap gap-1.5 text-xs">
                  {platform.formats.map((format) => (
                    <li
                      key={format}
                      className="bg-base-200 rounded-box px-2 py-0.5">
                      {format}
                    </li>
                  ))}
                </ul>
                {platform.note ? (
                  <p className="text-base-content/60 text-xs">
                    {platform.note}
                  </p>
                ) : null}
                <div className="card-actions mt-1">
                  {available ? (
                    <Link
                      href={platform.href ?? '/'}
                      className="btn btn-primary btn-sm">
                      Open web app
                    </Link>
                  ) : (
                    <a
                      href={RELEASES_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-outline btn-sm">
                      Watch releases
                    </a>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <section className="border-base-300 bg-base-100 rounded-box mt-10 border p-6">
        <h2 className="text-lg font-semibold">Self-host instead</h2>
        <p className="text-base-content/70 mt-1 text-sm">
          Prefer to run Open Chat on your own infrastructure? The Rust backend
          ships as a single container image with the web frontend bundled — see
          the repository for the Dockerfile, docker-compose and Kubernetes
          manifests.
        </p>
        <a
          href="https://github.com/hieudoanm/open.chat"
          target="_blank"
          rel="noreferrer"
          className="btn btn-outline btn-sm mt-4">
          View on GitHub
        </a>
      </section>
    </main>

    <footer className="border-base-300 text-base-content/50 border-t py-6 text-center text-xs">
      Open Chat — a clean-room team chat. MIT licensed.
    </footer>
  </div>
);

export default DownloadsPage;
