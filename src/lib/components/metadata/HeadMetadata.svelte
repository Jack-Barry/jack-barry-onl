<script lang="ts">
  import { browser } from '$app/env';
  import { page } from '$app/state';
  import { JACK_BARRY, SITE_TITLE_PREFIX } from '#lib/utils/constants.ts';
  import { METADATA_IMAGE_DIMENSIONS } from './constants';

  interface Props {
    siteTitle: string;
    description: string;
    ogImageTitle?: string;
    ogImageSubtitle?: string | undefined;
    publishDate?: string | undefined;
    modifiedDate?: string | undefined;
  }

  let {
    siteTitle,
    description,
    ogImageTitle = siteTitle,
    ogImageSubtitle = undefined,
    publishDate = undefined,
    modifiedDate = undefined
  }: Props = $props();

  const ogImageUrl = '/api/metadata/og-images?';

  const baseUrl = $derived(
    page.url.protocol +
      '//' +
      page.url.hostname +
      (browser && page.url.protocol !== 'https' ? ':' + page.url.port : '')
  );

  function queryStringFor(platform: 'facebook' | 'twitter') {
    const parts: string[] = [];
    if (ogImageTitle) {
      parts.push(`title=${encodeURIComponent(ogImageTitle)}`);
    }
    if (ogImageSubtitle) {
      parts.push(`subtitle=${encodeURIComponent(ogImageSubtitle)}`);
    }
    parts.push(`platform=${platform}`);
    return parts.join('&');
  }

  const ogImageUrlFacebook = $derived(ogImageUrl + queryStringFor('facebook'));

  const ogImageUrlTwitter = $derived(baseUrl + ogImageUrl + queryStringFor('twitter'));
</script>

<svelte:head>
  <!-- Standard metadata -->
  <title>{SITE_TITLE_PREFIX + siteTitle}</title>
  <meta name="description" content={description} />
  <meta name="author" content={JACK_BARRY} />
  <!-- OpenGraph metadata -->
  <meta property="og:title" content={ogImageTitle} />
  <meta property="og:description" content={description} />
  <meta name="image" property="og:image" content={ogImageUrlFacebook} />
  <meta property="og:image:width" content={`${METADATA_IMAGE_DIMENSIONS.FACEBOOK.width}`} />
  <meta property="og:image:height" content={`${METADATA_IMAGE_DIMENSIONS.FACEBOOK.height}`} />
  <!-- Twitter metadata -->
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:site" content="@JackBarryOnl" />
  <meta name="twitter:creator" content="@JackBarryOnl" />
  <meta name="twitter:title" content={ogImageTitle} />
  <meta name="twitter:description" content={description} />
  <meta name="twitter:image:src" content={ogImageUrlTwitter} />
  <meta name="twitter:image:width" content={`${METADATA_IMAGE_DIMENSIONS.TWITTER.width}`} />
  <meta name="twitter:image:height" content={`${METADATA_IMAGE_DIMENSIONS.TWITTER.height}`} />
  <!-- Publish date(s) metadata -->
  {#if publishDate}
    <meta name="article-published_time" property="article:published_time" content={publishDate} />
    <meta name="publish_date" property="og:publish_date" content={publishDate} />
  {/if}
  {#if modifiedDate}
    <meta name="article-modified_time" property="article:modified_time" content={modifiedDate} />
  {/if}
</svelte:head>
