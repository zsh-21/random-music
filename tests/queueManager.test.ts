import { describe, expect, it } from 'vitest';
import { createQueueManager } from '../src/player/queueManager.js';
import type { Track } from '../src/shared/types.js';

/** 队列测试使用的固定曲目集合，避免依赖外部网络或真实音频文件。 */
const tracks: Track[] = [
  { url: 'local://一号', title: '一号', artist: '作者甲', source: 'local' },
  { url: 'local://二号', title: '二号', artist: '作者乙', source: 'local' },
  { url: 'local://三号', title: '三号', artist: '作者丙', source: 'local' },
  { url: 'local://四号', title: '四号', artist: '作者丁', source: 'local' },
  { url: 'local://五号', title: '五号', artist: '作者戊', source: 'local' },
  { url: 'local://六号', title: '六号', artist: '作者己', source: 'local' }
];

/** 创建可重复读取曲目的数据源，便于验证队列补充和去重策略。 */
const createSequentialSource = () => {
  /** 当前读取位置，超过末尾后从头循环。 */
  let index = 0;

  return async (): Promise<Track | null> => {
    /** 当前应该返回的曲目。 */
    const track = tracks[index % tracks.length];
    index += 1;
    return track;
  };
};

describe('播放队列管理器', () => {
  it('初始化后补满队列并按顺序返回下一首', async () => {
    /** 队列管理器实例，使用稳定数据源验证基础行为。 */
    const manager = createQueueManager({ fetchTrack: createSequentialSource() });

    await manager.init();
    /** 第一首应该来自已补满的队列头部。 */
    const firstTrack = await manager.getNextTrack();

    expect(firstTrack?.url).toBe('local://一号');
    expect(manager.getQueueSize()).toBe(4);
  });

  it('最近播放列表会阻止五首内重复曲目', async () => {
    /** 返回序列包含重复的一号，用于验证最近播放过滤。 */
    const sourceTracks = [tracks[0], tracks[0], tracks[1], tracks[2], tracks[3], tracks[4], tracks[5]];
    /** 当前数据源读取位置。 */
    let sourceIndex = 0;
    /** 队列管理器实例，使用重复数据源触发去重逻辑。 */
    const manager = createQueueManager({
      fetchTrack: async () => sourceTracks[sourceIndex++] ?? null
    });

    manager.markPlayed(tracks[0]);
    await manager.init();
    /** 被最近播放命中的一号应被跳过，下一首应为二号。 */
    const nextTrack = await manager.getNextTrack();

    expect(nextTrack?.url).toBe('local://二号');
  });

  it('并发补队时只允许一个补队流程运行', async () => {
    /** 数据源调用次数，用于验证并发保护。 */
    let fetchCount = 0;
    /** 队列管理器实例，补满后最多应调用五次数据源。 */
    const manager = createQueueManager({
      fetchTrack: async () => {
        fetchCount += 1;
        return tracks[(fetchCount - 1) % tracks.length];
      }
    });

    await Promise.all([manager.refillToFull(), manager.refillToFull(), manager.refillToFull()]);

    expect(fetchCount).toBe(5);
    expect(manager.getQueueSize()).toBe(5);
  });
});
