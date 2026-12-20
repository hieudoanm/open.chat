import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import ErrorPage from '../error';
import NotFoundPage from '../not-found';
import DownloadsPage, {
  metadata as downloadsMetadata,
} from '../downloads/page';
import HomePage, { metadata } from '../page';
import sitemap from '../sitemap';

vi.mock('next/font/google', () => ({
  Inter: () => ({ className: 'inter-test' }),
}));

import RootLayout, { metadata as rootMetadata } from '../layout';

describe('app routes and metadata', () => {
  it('renders the chat workspace on the home page', () => {
    const html = renderToStaticMarkup(<HomePage />);
    expect(html).toContain('OpenChat HQ');
    expect(html).toContain('#general');
    expect(html).toContain('Morning all');
    expect(metadata.description).toContain('clean-room');
    expect(metadata.alternates?.canonical).toBe('/');
  });

  it('renders the root layout with theme initialization and JSON-LD', () => {
    const html = renderToStaticMarkup(
      <RootLayout>
        <main>route child</main>
      </RootLayout>
    );
    expect(html).toContain('<html');
    expect(html).toContain('inter-test');
    expect(html).toContain('open-chat-theme');
    expect(html).toContain('application/ld+json');
    expect(rootMetadata.metadataBase?.toString()).toBe(
      'https://hieudoanm.github.io/open.chat/'
    );
    expect(JSON.stringify(rootMetadata.icons)).toContain('favicon.svg');
    expect(JSON.stringify(rootMetadata.openGraph?.images)).toContain('og.png');
  });

  it('renders not-found and error states', () => {
    const notFound = renderToStaticMarkup(<NotFoundPage />);
    expect(notFound).toContain('404');
    expect(notFound).toContain('Channel not found');

    const error = renderToStaticMarkup(
      <ErrorPage error={new Error('render failed')} reset={vi.fn()} />
    );
    expect(error).toContain('Something went wrong');
    expect(error).toContain('Try again');
  });

  it('renders the downloads page with all platforms', () => {
    const html = renderToStaticMarkup(<DownloadsPage />);
    expect(html).toContain('Open Chat everywhere');
    for (const name of [
      'macOS',
      'Windows',
      'Linux',
      'Android',
      'iOS',
      'Web app',
    ]) {
      expect(html).toContain(name);
    }
    expect(html).toContain('Coming soon');
    expect(html).toContain('Available');
    expect(html).toContain('github.com/hieudoanm/open.chat/releases');
    expect(downloadsMetadata.alternates?.canonical).toBe('/downloads');
  });

  it('exposes sitemap entries for the workspace and downloads', () => {
    const entries = sitemap();
    expect(entries).toHaveLength(2);
    expect(entries[0].url).toBe('https://hieudoanm.github.io/open.chat/');
    expect(entries[1].url).toBe(
      'https://hieudoanm.github.io/open.chat/downloads'
    );
  });
});
