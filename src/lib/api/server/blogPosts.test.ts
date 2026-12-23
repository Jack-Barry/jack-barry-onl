import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getLatestPost, getPosts, readPost } from './blogPosts';

const FIXTURES = resolve(import.meta.dirname, '../../../../tests/fixtures/content/blog');

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * `readPost` resolves uids against the real `content/blog` directory, so the
 * fixture posts are reached with a relative uid that escapes that directory.
 * This also characterizes (and flags for the migration plan) that `readPost`
 * performs no sanitization of the uid it receives from route params.
 */
const FIXTURE_UID = '../../tests/fixtures/content/blog/valid/valid-post';
const INVALID_UID = '../../tests/fixtures/content/blog/invalid/missing-description';

/** Depth-first collection of hast elements with the given tag name */
function findElements(node: any, tagName: string): any[] {
  const found: any[] = [];
  const walk = (current: any) => {
    if (!current || typeof current !== 'object') {
      return;
    }
    if (Array.isArray(current)) {
      current.forEach(walk);
      return;
    }
    if (current.type === 'element' && current.tagName === tagName) {
      found.push(current);
    }
    if (current.children) {
      walk(current.children);
    }
  };
  walk(node);
  return found;
}

describe('getPosts (real content directory)', () => {
  it('collects posts recursively with well-formed uids', async () => {
    const posts = await getPosts();
    expect(posts.length).toBeGreaterThan(15);
    for (const post of posts) {
      expect(post.uid.startsWith('/')).toBe(false);
      expect(post.uid.endsWith('.md')).toBe(false);
      expect(post.metadata.title).toBeTruthy();
    }
    expect(posts.some((p) => p.uid === 'adventures-in-home-networking-part-one')).toBe(true);
    expect(posts.some((p) => p.uid.startsWith('2026/'))).toBe(true);
  });
});

describe('readPost', () => {
  it('parses frontmatter metadata', async () => {
    const post = await readPost(FIXTURE_UID);
    expect(post.metadata.title).toBe('Valid Fixture Post');
    expect(post.metadata.description).toBe('A fixture post used by unit tests');
    expect(new Date(post.metadata.published).toISOString()).toBe('2024-01-02T03:04:05.000Z');
    expect(post.metadata.tags).toEqual(['test', 'fixture']);
  });

  it('strips frontmatter and code fence markers from raw text', async () => {
    const post = await readPost(FIXTURE_UID);
    expect(post.rawText).toContain('Some paragraph');
    expect(post.rawText).not.toContain('title:');
    expect(post.rawText).not.toContain('description:');
    expect(post.rawText).not.toContain('```');
  });

  it('rewrites local filesystem image urls to site-relative urls', async () => {
    const post = await readPost(FIXTURE_UID);
    const images = findElements(post.postAsHtml, 'img');
    expect(images).toHaveLength(1);
    expect(images[0].properties.src).toBe('/images/blog/fixture.png');
    expect(images[0].properties.alt).toBe('fixture image');
  });

  it('marks all links to open in a new tab', async () => {
    const post = await readPost(FIXTURE_UID);
    const links = findElements(post.postAsHtml, 'a');
    expect(links.length).toBeGreaterThan(0);
    expect(links.every((link) => link.properties.target === '_blank')).toBe(true);
  });

  it('passes raw HTML through (rehype-raw)', async () => {
    const post = await readPost(FIXTURE_UID);
    const spans = findElements(post.postAsHtml, 'span');
    expect(spans.some((s) => (s.properties.className as string[])?.includes('raw-html'))).toBe(
      true
    );
  });

  it('renders fenced code blocks as pre > code with language class', async () => {
    const post = await readPost(FIXTURE_UID);
    const pres = findElements(post.postAsHtml, 'pre');
    expect(pres).toHaveLength(1);
    const code = pres[0].children[0];
    expect(code.tagName).toBe('code');
    expect(code.properties.className).toContain('language-ts');
  });

  it('rejects posts missing required metadata', async () => {
    await expect(readPost(INVALID_UID)).rejects.toThrow('metadata is missing "title"');
  });

  it('reads a real published post end-to-end', async () => {
    const post = await readPost('going-full-nerd-why-and-how-i-switched-to-neovim');
    expect(post.metadata.title).toBe('Going Full Nerd: Why and How I Switched to Neovim');
    const images = findElements(post.postAsHtml, 'img');
    expect(images.length).toBeGreaterThan(0);
    // local image urls must be rewritten away from filesystem paths
    expect(images.every((img) => !String(img.properties.src).includes('..'))).toBe(true);
    expect(images.every((img) => String(img.properties.src).startsWith('/images/'))).toBe(true);
  });
});

describe('getLatestPost', () => {
  it('parses the compiled latest post json', async () => {
    const latest = await getLatestPost(resolve(FIXTURES, 'latest-fixture'));
    expect(latest.uid).toBe('fixture/latest-post');
    expect(latest.metadata.title).toBe('Fixture Latest');
  });
});
