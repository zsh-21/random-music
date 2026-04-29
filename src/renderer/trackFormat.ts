import type { Track } from '../shared/types.js';

/** 曲目信息最大可见字符数，避免文本破坏固定窗口布局。 */
const MAX_TRACK_TEXT_LENGTH = 30;

/** 缺失作者时的中文兜底文案。 */
const UNKNOWN_AUTHOR_LABEL = '未知作者';

/** 裁剪过长文本并追加省略号。 */
const trimText = (text: string): string => {
  if (text.length <= MAX_TRACK_TEXT_LENGTH) {
    return text;
  }

  return `${text.slice(0, MAX_TRACK_TEXT_LENGTH)}…`;
};

/** 格式化曲目主标题，存在作者时显示“曲名 - 作者”。 */
export const formatTrackTitle = (track: Track | null): string => {
  if (!track) {
    return '等待音乐';
  }

  /** 去除首尾空白后的曲名。 */
  const title = track.title.trim() || '未命名曲目';
  /** 去除首尾空白后的作者名。 */
  const artist = track.artist?.trim();
  /** 完整显示文本，之后统一进行长度边界处理。 */
  const fullText = artist ? `${title} - ${artist}` : title;

  return trimText(fullText);
};

/** 格式化底部作者标签，随当前歌曲变化而不是使用固定装饰词。 */
export const formatAuthorLabel = (track: Track | null): string => {
  /** 作者为空时使用中文兜底，避免英文硬编码装饰词。 */
  const artist = track?.artist?.trim();
  return artist || UNKNOWN_AUTHOR_LABEL;
};
