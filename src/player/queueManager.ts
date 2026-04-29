import { runtimeConfig } from '../shared/config.js';
import type { Track } from '../shared/types.js';
import { createRecentDeduper } from './dedup.js';

/** 异步获取候选曲目的函数类型。 */
export type FetchTrack = () => Promise<Track | null>;

/** 队列管理器创建参数。 */
export interface QueueManagerOptions {
  /** 曲目获取函数，可来自本地兜底或未来外部 API 聚合。 */
  fetchTrack: FetchTrack;
  /** 队列最大缓存数量。 */
  maxSize?: number;
  /** 最近播放去重窗口大小。 */
  recentLimit?: number;
  /** 单次候选曲目去重重试次数。 */
  dedupRetryLimit?: number;
}

/** 队列管理器对外能力。 */
export interface QueueManager {
  /** 初始化队列并尽量补满。 */
  init: () => Promise<void>;
  /** 获取下一首曲目，队列为空时会同步尝试抓取。 */
  getNextTrack: () => Promise<Track | null>;
  /** 后台补满队列，并通过锁避免并发重复抓取。 */
  refillToFull: () => Promise<void>;
  /** 记录成功播放的曲目，用于最近播放去重。 */
  markPlayed: (track: Track) => void;
  /** 清空待播放队列，用于搜索模式切换后避免播放旧模式缓存。 */
  clear: () => void;
  /** 获取当前队列长度。 */
  getQueueSize: () => number;
}

/** 默认去重重试次数，第四次候选允许被接受。 */
const DEFAULT_DEDUP_RETRY_LIMIT = 3;

/** 创建播放队列管理器。 */
export const createQueueManager = (options: QueueManagerOptions): QueueManager => {
  /** 队列最大容量，默认来自集中配置。 */
  const maxSize = options.maxSize ?? runtimeConfig.queue.maxSize;
  /** 最近去重容量，默认来自集中配置。 */
  const recentLimit = options.recentLimit ?? runtimeConfig.queue.recentLimit;
  /** 去重重试上限，避免数据源长期重复时无限循环。 */
  const dedupRetryLimit = options.dedupRetryLimit ?? DEFAULT_DEDUP_RETRY_LIMIT;
  /** 待播放曲目队列。 */
  const queue: Track[] = [];
  /** 最近播放去重器。 */
  const deduper = createRecentDeduper({ limit: recentLimit });
  /** 补队锁，防止多个异步调用同时抓取。 */
  let isRefilling = false;

  /** 获取一个尽量不在最近播放窗口内的曲目。 */
  const fetchRandomTrackWithDedup = async (): Promise<Track | null> => {
    /** 当前已尝试次数。 */
    let attempt = 0;

    while (attempt <= dedupRetryLimit) {
      /** 数据源返回的候选曲目。 */
      const track = await options.fetchTrack();
      if (!track) {
        return null;
      }

      if (!deduper.isRecentlyPlayed(track) || attempt === dedupRetryLimit) {
        return track;
      }

      attempt += 1;
    }

    return null;
  };

  /** 补满队列，异常由调用方测试和主进程处理。 */
  const refillToFull = async (): Promise<void> => {
    if (isRefilling) {
      return;
    }

    isRefilling = true;
    try {
      while (queue.length < maxSize) {
        /** 通过去重策略获取下一首候选曲目。 */
        const track = await fetchRandomTrackWithDedup();
        if (!track) {
          break;
        }
        queue.push(track);
      }
    } finally {
      isRefilling = false;
    }
  };

  return {
    /** 初始化时尽量补满队列。 */
    init: async (): Promise<void> => {
      await refillToFull();
    },

    /** 获取下一首，若队列为空则进行一次同步兜底抓取。 */
    getNextTrack: async (): Promise<Track | null> => {
      if (queue.length === 0) {
        /** 队列为空时的紧急候选曲目。 */
        const emergencyTrack = await fetchRandomTrackWithDedup();
        if (emergencyTrack) {
          queue.push(emergencyTrack);
        }
      }

      /** 从队头取出的下一首曲目。 */
      const nextTrack = queue.shift() ?? null;
      void refillToFull();
      return nextTrack;
    },

    /** 暴露补队能力，供启动和测试直接调用。 */
    refillToFull,

    /** 播放成功后记录最近曲目。 */
    markPlayed: (track: Track): void => {
      deduper.markPlayed(track);
    },

    /** 清空队列但保留最近播放去重记录。 */
    clear: (): void => {
      queue.splice(0, queue.length);
    },

    /** 返回当前队列长度。 */
    getQueueSize: (): number => queue.length
  };
};
