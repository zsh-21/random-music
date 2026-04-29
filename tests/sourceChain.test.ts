import { describe, expect, it } from 'vitest';
import { createFallbackSource } from '../src/player/sourceChain.js';
import type { Track } from '../src/shared/types.js';

/** 在线曲目样例，用于验证在线优先策略。 */
const onlineTrack: Track = { url: 'https://example.com/a.mp3', title: '在线音乐', source: 'archive' };

/** 本地曲目样例，用于验证兜底策略。 */
const localTrack: Track = { url: 'file:///local.mp3', title: '本地音乐', source: 'local' };

describe('音源组合策略', () => {
  it('在线音源有结果时优先返回在线曲目', async () => {
    /** 组合后的音源。 */
    const source = createFallbackSource([async () => onlineTrack, async () => localTrack]);

    await expect(source()).resolves.toEqual(onlineTrack);
  });

  it('在线音源为空时返回本地兜底曲目', async () => {
    /** 组合后的音源。 */
    const source = createFallbackSource([async () => null, async () => localTrack]);

    await expect(source()).resolves.toEqual(localTrack);
  });
});
