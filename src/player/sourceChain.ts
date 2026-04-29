import type { Track } from '../shared/types.js';
import type { FetchTrack } from './queueManager.js';

/** 创建按顺序尝试的音源链，前面的音源优先级更高。 */
export const createFallbackSource = (sources: FetchTrack[]): FetchTrack => async (): Promise<Track | null> => {
  for (const source of sources) {
    /** 当前音源返回的曲目。 */
    const track = await source();
    if (track) {
      return track;
    }
  }

  return null;
};
