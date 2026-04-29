/** 键盘媒体操作类型。 */
export type KeyboardMediaAction = 'previous' | 'next' | 'volumeUp' | 'volumeDown';

/** 键盘事件最小结构，便于单元测试不依赖 DOM。 */
export interface KeyboardMediaEventLike {
  /** 是否按下 Ctrl 键。 */
  ctrlKey: boolean;
  /** 键名。 */
  key: string;
}

/** 把秒数格式化为播放器时间文本。 */
export const formatMediaTime = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '--:--';
  }

  /** 向下取整后的总秒数。 */
  const totalSeconds = Math.floor(seconds);
  /** 分钟数。 */
  const minutes = Math.floor(totalSeconds / 60);
  /** 秒数余数。 */
  const remainingSeconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
};

/** 格式化进度条时间文案，无有效时长时显示单独的 00:00。 */
export const formatProgressLabel = (currentTime: number, duration: number): string => {
  if (!Number.isFinite(duration) || duration <= 0) {
    return '00:00';
  }

  return `${formatMediaTime(currentTime)} / ${formatMediaTime(duration)}`;
};

/** 把数值限制在 0 到 1 之间。 */
export const clampUnitValue = (value: number): number => Math.min(1, Math.max(0, value));

/** 把音量限制在 HTMLAudioElement 接受的 0 到 1 范围内。 */
export const clampVolume = (volume: number): number => clampUnitValue(Number.isFinite(volume) ? volume : 1);

/** 按指定步长调整音量。 */
export const stepVolume = (currentVolume: number, step: number): number => clampVolume(currentVolume + step);

/** 根据拖拽比例和音频总时长计算目标播放时间。 */
export const calculateSeekTime = (ratio: number, duration: number): number | null => {
  if (!Number.isFinite(duration) || duration <= 0) {
    return null;
  }

  return clampUnitValue(ratio) * duration;
};

/** 把 Ctrl 方向键解析为播放器动作，其他键不处理。 */
export const resolveKeyboardMediaAction = (event: KeyboardMediaEventLike): KeyboardMediaAction | null => {
  if (!event.ctrlKey) {
    return null;
  }

  /** Ctrl 方向键到媒体动作的映射。 */
  const actionMap: Record<string, KeyboardMediaAction> = {
    ArrowLeft: 'previous',
    ArrowRight: 'next',
    ArrowUp: 'volumeUp',
    ArrowDown: 'volumeDown'
  };
  return actionMap[event.key] ?? null;
};
