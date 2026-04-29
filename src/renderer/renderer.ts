import { runtimeConfig } from '../shared/config.js';
import { normalizeSearchTagLabel } from '../shared/searchTags.js';
import type { PlaybackState, SearchTag, Track } from '../shared/types.js';
import { createAudioPlayer } from './audioPlayer.js';
import { createUiScaleSynchronizer, getElement } from './domHelpers.js';
import { bindKeyboardMediaShortcuts } from './keyboardMediaBinding.js';
import { calculateSeekTime, clampVolume, formatProgressLabel } from './mediaControl.js';
import { createStatusModel } from './statusModel.js';
import { formatAuthorLabel, formatTrackTitle } from './trackFormat.js';
import { mutedIcon, pauseIcon, playIcon, volumeIcon } from './uiIcons.js';
import { bindVolumePanelVisibility } from './volumePanelBinding.js';
import {
  DEFAULT_TRACK_TITLE,
  EMPTY_RETRY_DELAY_MS,
  EMPTY_TRACK_TITLE,
  FATAL_AUDIO_ERROR_TITLE,
  NEXT_LABEL,
  PAUSE_LABEL,
  PIN_WINDOW_LABEL,
  PLAY_LABEL,
  UNPIN_WINDOW_LABEL
} from './uiText.js';

/** 状态模型实例，集中处理状态到 UI 的映射。 */
const statusModel = createStatusModel();

/** 界面缩放同步函数。 */
const syncUiScale = createUiScaleSynchronizer(runtimeConfig.window.baseWidth);
syncUiScale();
window.addEventListener('resize', syncUiScale);

/** 曲目标题元素。 */
const trackTitle = getElement<HTMLHeadingElement>('trackTitle');
/** 曲目作者元素。 */
const trackArtist = getElement<HTMLDivElement>('trackArtist');
/** 封面图片元素。 */
const coverArt = getElement<HTMLImageElement>('coverArt');
/** 封面兜底元素。 */
const coverFallback = getElement<HTMLDivElement>('coverFallback');
/** 状态点元素。 */
const statusDot = getElement<HTMLSpanElement>('statusDot');
/** 状态文本元素。 */
const statusText = getElement<HTMLDivElement>('statusText');
/** 播放暂停按钮。 */
const playToggleButton = getElement<HTMLButtonElement>('playToggleButton');
/** 上一首按钮。 */
const previousTrackButton = getElement<HTMLButtonElement>('previousTrackButton');
/** 下一首按钮。 */
const nextTrackButton = getElement<HTMLButtonElement>('nextTrackButton');
/** 静音按钮。 */
const muteButton = getElement<HTMLButtonElement>('muteButton');
/** 新增标签按钮。 */
const addTagButton = getElement<HTMLButtonElement>('addTagButton');
/** 固定窗口按钮。 */
const pinButton = getElement<HTMLButtonElement>('pinButton');
/** 搜索标签列表。 */
const tagList = getElement<HTMLDivElement>('tagList');
/** 新增标签输入框。 */
const tagInput = getElement<HTMLInputElement>('tagInput');
/** 进度轨道元素。 */
const progressTrack = getElement<HTMLDivElement>('progressTrack');
/** 进度填充元素。 */
const progressFill = getElement<HTMLDivElement>('progressFill');
/** 进度时间描述元素。 */
const progressTimeLabel = getElement<HTMLDivElement>('progressTimeLabel');
/** 音量滑杆。 */
const volumeSlider = getElement<HTMLInputElement>('volumeSlider');
/** 音量面板。 */
const volumePanel = getElement<HTMLDivElement>('volumePanel');
/** 根容器元素。 */
const appRoot = getElement<HTMLDivElement>('appRoot');
/** 隐藏的音频元素。 */
const audioElement = getElement<HTMLAudioElement>('audioElement');

/** 当前重试定时器，用于空曲库或网络失败时自动恢复。 */
let retryTimer: number | null = null;
/** 是否已经在本次显示周期内请求过首曲。 */
let hasRequestedInitialTrack = false;
/** 当前播放历史，用于上一首。 */
const historyStack: Track[] = [];
/** 当前是否静音。 */
let muted = false;
/** 拖拽进度条时暂存状态，避免 timeupdate 覆盖用户操作。 */
let isSeeking = false;
/** 当前搜索标签 ID。 */
let activeSearchTagId = runtimeConfig.archive.defaultTagId;

/** 音量面板显隐交互释放函数。 */
const disposeVolumePanelVisibility = bindVolumePanelVisibility({
  panel: volumePanel,
  closeDelayMs: runtimeConfig.windowInteraction.volumePanelCloseDelayMs
});

/** 清理空曲库重试定时器。 */
const clearRetryTimer = (): void => {
  if (retryTimer !== null) {
    window.clearTimeout(retryTimer);
    retryTimer = null;
  }
};

/** 更新播放按钮图标和无障碍标签。 */
const updatePlayIcon = (state: PlaybackState): void => {
  /** 是否处于播放状态。 */
  const isPlaying = state === 'playing';
  playToggleButton.setAttribute('aria-label', isPlaying ? PAUSE_LABEL : PLAY_LABEL);
  playToggleButton.innerHTML = isPlaying ? pauseIcon : playIcon;
};

/** 更新音量图标和滑杆状态。 */
const updateVolumeUi = (): void => {
  /** 当前有效音量百分比。 */
  const volumePercent = Math.round(audioElement.volume * 100);
  volumeSlider.value = String(volumePercent);
  muteButton.innerHTML = muted || audioElement.volume === 0 ? mutedIcon : volumeIcon;
  muteButton.setAttribute('aria-label', muted || audioElement.volume === 0 ? '取消静音' : `静音，当前音量 ${volumePercent}%`);
};

/** 设置播放器音量，并在大于 0 时自动取消静音。 */
const setVolume = (volume: number): void => {
  /** 归一化后的音量。 */
  const nextVolume = clampVolume(volume);
  audioElement.volume = nextVolume;
  if (nextVolume > 0) {
    muted = false;
    audioElement.muted = false;
  }
  updateVolumeUi();
};

/** 更新固定按钮状态，用于展示点击外部是否会自动隐藏。 */
const updatePinnedState = (state: { pinned: boolean }): void => {
  /** 当前窗口是否固定锁定。 */
  const pinned = state.pinned;
  pinButton.classList.toggle('pin-button--active', pinned);
  pinButton.setAttribute('aria-pressed', String(pinned));
  pinButton.setAttribute('aria-label', pinned ? UNPIN_WINDOW_LABEL : PIN_WINDOW_LABEL);
};

/** 更新播放器状态对应的可见 UI。 */
const updateState = (state: PlaybackState): void => {
  statusDot.className = `status-dot ${statusModel.toIndicatorClass(state)}`;
  statusText.textContent = statusModel.toText(state);
  updatePlayIcon(state);
  if (state === 'loading') {
    progressFill.classList.add('progress-fill--loading');
  }
};

/** 更新封面显示。 */
const updateArtwork = (track: Track | null): void => {
  /** 封面地址。 */
  const artworkUrl = track?.artworkUrl;
  if (!artworkUrl) {
    coverArt.removeAttribute('src');
    coverArt.classList.remove('cover-art--visible');
    coverFallback.hidden = false;
    return;
  }

  coverArt.src = artworkUrl;
  coverArt.classList.add('cover-art--visible');
  coverFallback.hidden = true;
};

/** 更新曲目信息区域。 */
const updateTrack = (track: Track | null): void => {
  trackTitle.textContent = formatTrackTitle(track);
  trackArtist.textContent = formatAuthorLabel(track);
  updateArtwork(track);
};

/** 设置所有需要防重复点击的控制按钮状态。 */
const setTransportDisabled = (disabled: boolean): void => {
  nextTrackButton.disabled = disabled;
};

/** 播放指定曲目，并按需写入历史栈。 */
const playTrack = async (track: Track, addToHistory: boolean): Promise<void> => {
  /** 当前正在播放的曲目。 */
  const currentTrack = player.getCurrentTrack();
  if (addToHistory && currentTrack) {
    historyStack.push(currentTrack);
  }

  await player.play(track);
};

/** 请求下一首曲目并播放。 */
const requestNextTrack = async (): Promise<void> => {
  clearRetryTimer();
  updateState('loading');
  setTransportDisabled(true);

  try {
    /** 主进程返回的下一首曲目。 */
    const track = await window.electronAPI.getNextTrack();
    if (!track) {
      updateState('empty');
      trackTitle.textContent = EMPTY_TRACK_TITLE;
      trackArtist.textContent = '正在重试在线音乐';
      retryTimer = window.setTimeout(() => {
        void requestNextTrack();
      }, EMPTY_RETRY_DELAY_MS);
      return;
    }

    playToggleButton.disabled = false;
    await playTrack(track, true);
  } finally {
    setTransportDisabled(false);
  }
};

/** 请求首首曲目，使用幂等标记规避重复启动问题。 */
const requestInitialTrack = (): void => {
  if (hasRequestedInitialTrack || player.getCurrentTrack()) {
    return;
  }

  hasRequestedInitialTrack = true;
  void requestNextTrack();
};

/** 音频播放器实例。 */
const player = createAudioPlayer(audioElement, {
  maxConsecutiveFailures: runtimeConfig.audio.maxConsecutiveFailures,
  onStateChange: updateState,
  onTrackChange: updateTrack,
  onPlaybackStarted: () => {
    progressFill.classList.remove('progress-fill--loading');
  },
  onEnded: () => {
    void requestNextTrack();
  },
  onFailure: (recoverable: boolean) => {
    if (recoverable) {
      void requestNextTrack();
      return;
    }
    trackTitle.textContent = FATAL_AUDIO_ERROR_TITLE;
    trackArtist.textContent = '连续失败过多，请稍后重试';
  }
});

/** 按指定秒数更新进度条和时间描述。 */
const renderProgress = (currentTime: number): void => {
  /** 当前音频总时长。 */
  const duration = audioElement.duration;
  if (!Number.isFinite(duration) || duration <= 0) {
    progressFill.classList.add('progress-fill--loading');
    progressFill.style.width = '';
    progressTrack.setAttribute('aria-valuenow', '0');
    progressTimeLabel.textContent = formatProgressLabel(0, duration);
    return;
  }

  /** 当前播放比例。 */
  const percent = Math.min(100, Math.max(0, (currentTime / duration) * 100));
  progressFill.classList.remove('progress-fill--loading');
  progressFill.style.width = `${percent}%`;
  progressTrack.setAttribute('aria-valuenow', String(Math.round(percent)));
  progressTimeLabel.textContent = formatProgressLabel(currentTime, duration);
};

/** 更新进度条，无法获取时长时保留加载动画。 */
const updateProgress = (): void => {
  if (isSeeking) {
    return;
  }

  renderProgress(audioElement.currentTime);
};

audioElement.addEventListener('timeupdate', updateProgress);
audioElement.addEventListener('loadedmetadata', updateProgress);
audioElement.volume = 1;
updateVolumeUi();

/** 根据指针位置计算进度条比例。 */
const getProgressRatioFromPointer = (event: PointerEvent): number => {
  /** 进度条边界。 */
  const rect = progressTrack.getBoundingClientRect();
  if (rect.width <= 0) {
    return 0;
  }

  return (event.clientX - rect.left) / rect.width;
};

/** 清理拖拽进度条时注册到 window 的临时监听。 */
const removeSeekWindowListeners = (): void => {
  window.removeEventListener('pointermove', handleSeekPointerMove);
  window.removeEventListener('pointerup', handleSeekPointerUp);
};

/** 拖拽过程中预览进度位置。 */
function handleSeekPointerMove(event: PointerEvent): void {
  /** 拖拽预览时间。 */
  const seekTime = calculateSeekTime(getProgressRatioFromPointer(event), audioElement.duration);
  if (seekTime === null) {
    return;
  }

  renderProgress(seekTime);
}

/** 拖拽结束后把音频跳转到目标位置。 */
function handleSeekPointerUp(event: PointerEvent): void {
  /** 拖拽结束时的目标时间。 */
  const seekTime = calculateSeekTime(getProgressRatioFromPointer(event), audioElement.duration);
  if (seekTime !== null) {
    audioElement.currentTime = seekTime;
  }

  isSeeking = false;
  removeSeekWindowListeners();
  updateProgress();
}

progressTrack.addEventListener('pointerdown', (event) => {
  /** 初始拖拽目标时间。 */
  const seekTime = calculateSeekTime(getProgressRatioFromPointer(event), audioElement.duration);
  if (seekTime === null) {
    return;
  }

  isSeeking = true;
  renderProgress(seekTime);
  window.addEventListener('pointermove', handleSeekPointerMove);
  window.addEventListener('pointerup', handleSeekPointerUp);
});

playToggleButton.addEventListener('click', () => {
  if (!player.getCurrentTrack()) {
    void requestNextTrack();
    return;
  }

  void player.toggle();
});

previousTrackButton.addEventListener('click', () => {
  /** 上一首历史曲目。 */
  const previousTrack = historyStack.pop();
  if (previousTrack) {
    void playTrack(previousTrack, false);
  }
});

nextTrackButton.addEventListener('click', () => {
  void requestNextTrack();
});

muteButton.addEventListener('click', () => {
  muted = !muted;
  audioElement.muted = muted;
  updateVolumeUi();
});

volumeSlider.addEventListener('input', () => {
  setVolume(Number(volumeSlider.value) / 100);
});

addTagButton.addEventListener('click', () => {
  tagInput.hidden = false;
  tagInput.value = '';
  tagInput.focus();
});

pinButton.addEventListener('click', () => {
  void window.electronAPI.toggleWindowPinned().then(updatePinnedState);
});

/** 渲染搜索标签按钮。 */
const renderSearchTags = (tags: SearchTag[]): void => {
  tagList.replaceChildren();
  tags.forEach((tag) => {
    /** 搜索标签按钮。 */
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `tag-button${tag.id === activeSearchTagId ? ' tag-button--active' : ''}`;
    button.textContent = tag.label;
    button.dataset.tagId = tag.id;
    button.addEventListener('click', () => {
      activeSearchTagId = tag.id;
      void window.electronAPI.setSearchTag(tag.id).then(() => {
        renderSearchTags(tags);
        requestNextTrack();
      });
    });
    tagList.append(button);
  });
};

/** 提交新增标签并立即切换到该标签。 */
const submitNewTag = async (): Promise<void> => {
  /** 归一化后的标签文本。 */
  const label = normalizeSearchTagLabel(tagInput.value);
  tagInput.hidden = true;
  if (!label) {
    return;
  }

  /** 新增或去重后的标签列表。 */
  const tags = await window.electronAPI.addSearchTag(label);
  /** 与输入文本匹配的标签。 */
  const matchedTag = tags.find((tag) => tag.label === label) ?? tags[0];
  if (matchedTag) {
    activeSearchTagId = matchedTag.id;
    await window.electronAPI.setSearchTag(matchedTag.id);
  }
  renderSearchTags(tags);
  void requestNextTrack();
};

tagInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    void submitNewTag();
    return;
  }

  if (event.key === 'Escape') {
    event.preventDefault();
    tagInput.hidden = true;
  }
});

/** 键盘媒体快捷键释放函数。 */
const disposeKeyboardMediaShortcuts = bindKeyboardMediaShortcuts({
  playPrevious: () => previousTrackButton.click(),
  playNext: () => nextTrackButton.click(),
  getVolume: () => audioElement.volume,
  setVolume
});

void window.electronAPI.getSearchTags().then(renderSearchTags);

void window.electronAPI.getWindowInteractionState().then(updatePinnedState);

/** 应用准备完成事件取消监听函数。 */
const removeAppReadyListener = window.electronAPI.onAppReady(() => {
  /** 应用准备完成时不自动播放，等待快捷键呼出触发。 */
  hasRequestedInitialTrack = false;
});

/** 窗口显示动画事件取消监听函数。 */
const removeShowAnimationListener = window.electronAPI.onShowAnimation(() => {
  appRoot.classList.remove('shell--hidden');
  appRoot.classList.add('shell--visible');
  requestInitialTrack();
});

/** 窗口隐藏动画事件取消监听函数。 */
const removeHideAnimationListener = window.electronAPI.onHideAnimation(() => {
  appRoot.classList.remove('shell--visible');
  appRoot.classList.add('shell--hidden');
  window.setTimeout(() => {
    window.electronAPI.notifyHideAnimationDone();
  }, runtimeConfig.windowInteraction.hideAnimationMs);
});

/** 窗口固定状态变化事件取消监听函数。 */
const removePinStateChangedListener = window.electronAPI.onWindowPinStateChanged(updatePinnedState);

window.addEventListener('beforeunload', () => {
  clearRetryTimer();
  window.removeEventListener('resize', syncUiScale);
  removeSeekWindowListeners();
  disposeKeyboardMediaShortcuts();
  removeAppReadyListener();
  removeShowAnimationListener();
  removeHideAnimationListener();
  removePinStateChangedListener();
  disposeVolumePanelVisibility();
  player.destroy();
});

trackTitle.textContent = DEFAULT_TRACK_TITLE;
trackArtist.textContent = '快捷键呼出后开始抓取';
nextTrackButton.setAttribute('aria-label', NEXT_LABEL);
updateState('empty');
