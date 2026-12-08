/**
 * Static assets under the API: how the widget reaches the page.
 *
 * These never touch the database, which is the point — the loader is the
 * hottest URL HelpWell serves, and it must answer even when settings cannot be
 * read.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createHelpWellHandler, type HelpWellHandler } from '../src/api.js';
import { createDb, type DbHandle, migrate } from '../src/db.js';

let handle: DbHandle;
let handler: HelpWellHandler;

beforeAll(async () => {
  handle = await createDb({ url: 'pglite://memory' });
  await migrate(handle.db);
  handler = createHelpWellHandler({
    db: handle.db,
    basePath: '/api/helpwell',
    assets: {
      'loader.js': {
        body: 'console.log("loader", "__HELPWELL_WIDGET_VERSION__")',
        type: 'text/javascript; charset=utf-8',
      },
      'widget.js': { body: new TextEncoder().encode('/* bundle */'), type: 'text/javascript' },
    },
  });
});

afterAll(async () => {
  await handle.close();
});

const get = (path: string, method = 'GET') =>
  handler(new Request(`http://localhost${path}`, { method }));

describe('assets', () => {
  it('serves the loader with the bundle version written in, cached briefly and revalidated', async () => {
    const response = await get('/api/helpwell/assets/loader.js');
    expect(response.status).toBe(200);
    const bundle = await get('/api/helpwell/assets/widget.js');
    const version = bundle.headers.get('etag')!.replaceAll('"', '');
    expect(version).toMatch(/^[0-9a-f]{12}$/);
    expect(await response.text()).toBe(`console.log("loader", "${version}")`);
    expect(response.headers.get('content-type')).toBe('text/javascript; charset=utf-8');
    expect(response.headers.get('cache-control')).toBe('public, max-age=300, must-revalidate');

    // Unchanged since the browser last had it: a 304, nothing sent again.
    const again = await handler(
      new Request('http://localhost/api/helpwell/assets/loader.js', {
        headers: { 'if-none-match': response.headers.get('etag')! },
      }),
    );
    expect(again.status).toBe(304);

    // Asked for by its version, as the loader asks, the bundle is cached for good.
    const pinned = await get(`/api/helpwell/assets/widget.js?v=${version}`);
    expect(pinned.headers.get('cache-control')).toContain('immutable');
    // An old version's name gets the current file, not cached for good.
    const old = await get('/api/helpwell/assets/widget.js?v=000000000000');
    expect(old.headers.get('cache-control')).not.toContain('immutable');
  });

  it('serves a byte body too, so a built bundle need not be decoded first', async () => {
    const response = await get('/api/helpwell/assets/widget.js');
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('/* bundle */');
  });

  it('404s an unknown file and names the ones that exist', async () => {
    const response = await get('/api/helpwell/assets/nope.js');
    expect(response.status).toBe(404);
    expect(await response.text()).toContain('assets/loader.js');
  });

  it('answers HEAD, which is what a CDN warms a cache with', async () => {
    const response = await get('/api/helpwell/assets/loader.js', 'HEAD');
    expect(response.status).toBe(200);
  });

  it('does not let a POST reach the asset path', async () => {
    const response = await get('/api/helpwell/assets/loader.js', 'POST');
    expect(response.status).toBe(404);
  });

  it('serves nothing when no assets were configured', async () => {
    const bare = createHelpWellHandler({ db: handle.db, basePath: '/api/helpwell' });
    const response = await bare(new Request('http://localhost/api/helpwell/assets/loader.js'));
    expect(response.status).toBe(404);
  });
});
