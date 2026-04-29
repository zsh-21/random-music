import type { Track } from '../shared/types.js';

/** 最近播放去重器配置。 */
export interface RecentDeduperOptions {
  /** 最近记录容量，超过后从队头移除旧曲目。 */
  limit: number;
}

/** 最近播放去重器，对外只暴露必要的记录和查询能力。 */
export interface RecentDeduper {
  /** 判断曲目是否处在最近播放窗口内。 */
  isRecentlyPlayed: (track: Track) => boolean;
  /** 记录已经成功播放的曲目。 */
  markPlayed: (track: Track) => void;
  /** 获取最近播放 URL 快照，主要用于测试和诊断。 */
  getRecentUrls: () => string[];
}

/** 创建最近播放去重器。 */
export const createRecentDeduper = (options: RecentDeduperOptions): RecentDeduper => {
  /** 最近播放 URL 列表，只保存固定容量内的数据。 */
  const recentUrls: string[] = [];

  return {
    /** 查询传入曲目 URL 是否已经在最近播放窗口内。 */
    isRecentlyPlayed: (track: Track): boolean => recentUrls.includes(track.url),

    /** 记录曲目并维护固定容量，避免数组无限增长造成内存风险。 */
    markPlayed: (track: Track): void => {
      /** 已存在索引，重复记录前先移除旧位置。 */
      const existingIndex = recentUrls.indexOf(track.url);
      if (existingIndex >= 0) {
        recentUrls.splice(existingIndex, 1);
      }

      recentUrls.push(track.url);

      while (recentUrls.length > options.limit) {
        recentUrls.shift();
      }
    },

    /** 返回副本，防止调用方修改内部状态。 */
    getRecentUrls: (): string[] => [...recentUrls]
  };
};
