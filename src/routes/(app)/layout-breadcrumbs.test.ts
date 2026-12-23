import { describe, expect, it } from 'vitest';
import { load as appLayoutLoad } from './+layout.server';
import { load as blogLayoutLoad } from './blog/+layout.server';
import { load as privacyPolicyLoad } from './privacy-policy/+page.server';
import { load as projectsLayoutLoad } from './projects/+layout.server';
import { load as uglyJsonViewerLoad } from './projects/ugly-json-viewer/+page.server';

const HOME_BREADCRUMB = { label: 'Home', href: '/home' };
const parent = async () => ({ breadcrumbs: [HOME_BREADCRUMB] });

describe('breadcrumb loading', () => {
  it('app layout seeds breadcrumbs with Home', async () => {
    expect(await appLayoutLoad()).toEqual({ breadcrumbs: [HOME_BREADCRUMB] });
  });

  it('blog layout appends Blog', async () => {
    const data = await blogLayoutLoad({ parent } as never);
    expect(data.breadcrumbs).toEqual([HOME_BREADCRUMB, { label: 'Blog', href: '/blog' }]);
  });

  it('privacy policy page appends its own pathname', async () => {
    const data = await privacyPolicyLoad({
      url: new URL('http://localhost/privacy-policy'),
      parent
    } as never);
    expect(data.breadcrumbs).toEqual([
      HOME_BREADCRUMB,
      { label: 'Privacy Policy', href: '/privacy-policy' }
    ]);
  });

  it('projects layout appends Projects', async () => {
    const data = await projectsLayoutLoad({ parent } as never);
    expect(data.breadcrumbs).toEqual([HOME_BREADCRUMB, { label: 'Projects', href: '/projects' }]);
  });

  it('ugly json viewer appends a label-only breadcrumb (no href)', async () => {
    const data = await uglyJsonViewerLoad({ parent } as never);
    expect(data.breadcrumbs).toEqual([HOME_BREADCRUMB, { label: 'Ugly JSON Viewer' } as never]);
    expect((data.breadcrumbs[1] as { href?: string }).href).toBeUndefined();
  });
});
