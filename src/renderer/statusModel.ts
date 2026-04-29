import type { PlaybackState } from '../shared/types.js';

/** 状态模型对外能力。 */
export interface StatusModel {
  /** 将播放器状态转换为状态点 CSS 类名。 */
  toIndicatorClass: (state: PlaybackState) => string;
  /** 将播放器状态转换为中文可见提示。 */
  toText: (state: PlaybackState) => string;
}

/** 状态到 CSS 类名的集中映射，避免 UI 代码散落字符串。 */
const INDICATOR_CLASS_MAP: Record<PlaybackState, string> = {
  empty: 'status-dot--idle',
  loading: 'status-dot--loading',
  playing: 'status-dot--playing',
  paused: 'status-dot--idle',
  error: 'status-dot--error'
};

/** 状态到中文提示文本的集中映射。 */
const STATUS_TEXT_MAP: Record<PlaybackState, string> = {
  empty: '暂无曲目',
  loading: '正在加载',
  playing: '正在播放',
  paused: '已暂停',
  error: '播放异常'
};

/** 创建播放器状态模型。 */
export const createStatusModel = (): StatusModel => ({
  /** 返回状态点 CSS 类名。 */
  toIndicatorClass: (state: PlaybackState): string => INDICATOR_CLASS_MAP[state],

  /** 返回中文状态提示。 */
  toText: (state: PlaybackState): string => STATUS_TEXT_MAP[state]
});
