import type { PlaybackState, Track } from '../shared/types.js';

/** 音频播放器回调配置。 */
export interface AudioPlayerOptions {
  /** 连续失败上限。 */
  maxConsecutiveFailures: number;
  /** 状态变化回调。 */
  onStateChange: (state: PlaybackState) => void;
  /** 曲目变化回调。 */
  onTrackChange: (track: Track | null) => void;
  /** 音频成功开始播放回调。 */
  onPlaybackStarted: () => void;
  /** 曲目自然结束回调。 */
  onEnded: () => void;
  /** 播放失败回调，参数表示是否还能自动恢复。 */
  onFailure: (recoverable: boolean) => void;
}

/** 音频播放器对外能力。 */
export interface AudioPlayer {
  /** 播放指定曲目。 */
  play: (track: Track) => Promise<void>;
  /** 切换播放和暂停状态。 */
  toggle: () => Promise<void>;
  /** 获取当前曲目。 */
  getCurrentTrack: () => Track | null;
  /** 获取当前播放状态。 */
  getState: () => PlaybackState;
  /** 释放音频资源。 */
  destroy: () => void;
}

/** 创建基于原生 audio 元素的播放器。 */
export const createAudioPlayer = (audioElement: HTMLAudioElement, options: AudioPlayerOptions): AudioPlayer => {
  /** 当前曲目。 */
  let currentTrack: Track | null = null;
  /** 当前播放状态。 */
  let currentState: PlaybackState = 'empty';
  /** 连续播放失败次数。 */
  let consecutiveFailures = 0;

  /** 更新播放器状态并同步通知 UI。 */
  const setState = (state: PlaybackState): void => {
    currentState = state;
    options.onStateChange(state);
  };

  /** 处理播放失败，达到上限后停止自动恢复。 */
  const handleFailure = (): void => {
    consecutiveFailures += 1;
    setState('error');
    options.onFailure(consecutiveFailures < options.maxConsecutiveFailures);
  };

  audioElement.addEventListener('ended', () => {
    consecutiveFailures = 0;
    options.onEnded();
  });

  audioElement.addEventListener('error', () => {
    handleFailure();
  });

  return {
    /** 播放新曲目前复用同一个 audio 元素，避免频繁创建 DOM 节点。 */
    play: async (track: Track): Promise<void> => {
      currentTrack = track;
      options.onTrackChange(track);
      setState('loading');
      audioElement.pause();
      audioElement.src = track.url;
      audioElement.load();

      try {
        await audioElement.play();
        consecutiveFailures = 0;
        setState('playing');
        options.onPlaybackStarted();
      } catch {
        handleFailure();
      }
    },

    /** 根据当前状态在暂停和继续播放之间切换。 */
    toggle: async (): Promise<void> => {
      if (!currentTrack) {
        setState('empty');
        return;
      }

      if (audioElement.paused) {
        try {
          await audioElement.play();
          setState('playing');
          options.onPlaybackStarted();
        } catch {
          handleFailure();
        }
        return;
      }

      audioElement.pause();
      setState('paused');
    },

    /** 返回当前曲目快照。 */
    getCurrentTrack: (): Track | null => currentTrack,

    /** 返回当前状态。 */
    getState: (): PlaybackState => currentState,

    /** 停止播放并清理 src，释放媒体资源。 */
    destroy: (): void => {
      audioElement.pause();
      audioElement.removeAttribute('src');
      audioElement.load();
      currentTrack = null;
      setState('empty');
    }
  };
};
