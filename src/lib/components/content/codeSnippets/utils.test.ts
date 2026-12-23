import type { RootContent } from 'hast';
import { describe, expect, it } from 'vitest';
import { getCodeSnippetParamsForNode, isCodeSnippet } from './utils';

/* eslint-disable @typescript-eslint/no-explicit-any */

function codeSnippetNode(className?: string[]): RootContent {
  return {
    type: 'element',
    tagName: 'pre',
    properties: {},
    children: [
      {
        type: 'element',
        tagName: 'code',
        properties: className ? { className } : {},
        children: [{ type: 'text', value: 'const x = 1;' }]
      }
    ]
  } as any;
}

describe('isCodeSnippet', () => {
  it('is true for a pre element wrapping a code element', () => {
    expect(isCodeSnippet(codeSnippetNode())).toBe(true);
  });

  it('is false for a pre element without a code child', () => {
    const node = {
      type: 'element',
      tagName: 'pre',
      properties: {},
      children: [{ type: 'text', value: 'plain' }]
    } as any;
    expect(isCodeSnippet(node)).toBe(false);
  });

  it('is false for non-element nodes', () => {
    expect(isCodeSnippet({ type: 'text', value: 'hi' } as any)).toBe(false);
  });
});

describe('getCodeSnippetParamsForNode', () => {
  it('extracts language from the language- class and the code text', () => {
    const params = getCodeSnippetParamsForNode(codeSnippetNode(['language-typescript']));
    expect(params).toEqual({ lang: 'typescript', text: 'const x = 1;' });
  });

  it('throws when the code element has no className (latent bug, pinned as-is)', () => {
    // remark-rehype omits className for fences without a language; the current
    // implementation crashes on `[0].replace` of undefined. Pinned so that any
    // future fix is a deliberate, visible behavior change.
    expect(() => getCodeSnippetParamsForNode(codeSnippetNode())).toThrow(TypeError);
  });

  it('returns empty params for non-snippet nodes', () => {
    const params = getCodeSnippetParamsForNode({ type: 'text', value: 'hi' } as any);
    expect(params).toEqual({ lang: '', text: '' });
  });
});
