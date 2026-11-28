import { act, renderHook } from '@testing-library/react';
import type { AsyncDetector } from '@trusted-ai-lab/pii-cz';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePiiFindings } from './usePiiFindings.ts';

describe('usePiiFindings with the NER plugin', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('reports a failed plugin run and keeps the rule findings, then recovers', async () => {
    let fail = true;
    const plugin: AsyncDetector = () =>
      fail ? Promise.reject(new Error('wasm')) : Promise.resolve([]);
    const { result, rerender } = renderHook(({ text }) => usePiiFindings(text, plugin), {
      initialProps: { text: 'Volejte 777 123 456.' },
    });
    await act(() => vi.advanceTimersByTimeAsync(250));
    expect(result.current.pluginError).toBe(true);
    expect(result.current.pluginPending).toBe(false);
    expect(result.current.findings.map((f) => f.type)).toEqual(['PHONE']);

    fail = false;
    rerender({ text: 'Volejte 777 123 457.' });
    await act(() => vi.advanceTimersByTimeAsync(250));
    expect(result.current.pluginError).toBe(false);
  });
});
