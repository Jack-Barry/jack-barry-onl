import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { getPosts } from '#lib/api/server/blogPosts.ts';
import { GET } from './+server';

const INDEX_PATH = resolve(import.meta.dirname, '../../../../../../static/content/blog/index.json');

/* eslint-disable @typescript-eslint/no-explicit-any */

/** The compiled index is a gitignored build artifact; generate it if absent. */
beforeAll(async () => {
  try {
    await access(INDEX_PATH);
  } catch {
    const posts = await getPosts();
    await mkdir(dirname(INDEX_PATH), { recursive: true });
    await writeFile(INDEX_PATH, JSON.stringify(posts), 'utf8');
  }
});

function fileOrder() {
  return readFile(INDEX_PATH, 'utf8').then((text) => JSON.parse(text));
}

function timestampsDesc(posts: any[]) {
  return posts.map((p) => new Date(p.metadata.published).valueOf());
}

describe('GET /api/content/blog/posts', () => {
  it('returns the compiled index in file order when no sort is requested', async () => {
    const response = await GET({ url: new URL('http://localhost/api/content/blog/posts') } as any);
    expect(await response.json()).toEqual(await fileOrder());
  });

  // Runs BEFORE the sorted request on purpose: the handler mutates the cached
  // module array in place when sorting, so any sorted call would leak into
  // later requests (see the characterization test below).
  it('warns and preserves order for unsupported sort_by values', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const response = await GET({
      url: new URL('http://localhost/api/content/blog/posts?sort_by=bogus')
    } as any);
    expect(warnSpy).toHaveBeenCalledWith('Unsupported sort_by value: bogus');
    expect(await response.json()).toEqual(await fileOrder());
    warnSpy.mockRestore();
  });

  it('sorts posts newest-first for sort_by=published', async () => {
    const response = await GET({
      url: new URL('http://localhost/api/content/blog/posts?sort_by=published')
    } as any);
    const posts = await response.json();
    expect(timestampsDesc(posts)).toEqual([...timestampsDesc(posts)].sort((a, b) => b - a));
    expect(posts.length).toBeGreaterThan(0);
  });

  it('mutates the cached index across requests (characterization of shared module cache)', async () => {
    // The previous test's sorted response mutated the dynamically-imported
    // index.json module in place. Because the module cache is shared across
    // requests in a single node process, an unsorted request AFTER a sorted
    // one returns the sorted order. This pins that (leaky) current behavior so
    // the migration can treat it as a known issue instead of a surprise.
    const response = await GET({ url: new URL('http://localhost/api/content/blog/posts') } as any);
    const posts = await response.json();
    expect(timestampsDesc(posts)).toEqual([...timestampsDesc(posts)].sort((a, b) => b - a));
  });
});
