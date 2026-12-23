import { describe, expect, it } from 'vitest';
import { entries, load } from './+page.server';

const PARENT = async () => ({
  breadcrumbs: [
    { label: 'Home', href: '/home' },
    { label: 'Blog', href: '/blog' }
  ]
});

/* eslint-disable @typescript-eslint/no-explicit-any */

describe('blog post route', () => {
  it('entries generates uids for all published posts without leading slashes or extensions', async () => {
    const all = await (entries as any)();
    expect(Array.isArray(all)).toBe(true);
    expect(all.length).toBeGreaterThan(0);
    expect(all.some((p: any) => p.uid === 'going-full-nerd-why-and-how-i-switched-to-neovim')).toBe(
      true
    );
    expect(all.every((p: any) => !p.uid.startsWith('/') && !p.uid.endsWith('.md'))).toBe(true);
  });

  it('load reads the post and appends an active Post breadcrumb', async () => {
    const uid = 'going-full-nerd-why-and-how-i-switched-to-neovim';
    const data = await load({ params: { uid }, parent: PARENT } as any);

    expect(data.breadcrumbs.at(-1)).toEqual({ label: 'Post', href: `/blog/${uid}` });
    expect(data.content.type).toBe('root');
    expect(data.metadata.title).toBe('Going Full Nerd: Why and How I Switched to Neovim');
  });
});
