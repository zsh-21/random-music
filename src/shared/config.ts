import type { PublicRuntimeConfig } from './types.js';

/** 窗口宽度，集中管理以避免主进程和 UI 出现分歧。 */
const WINDOW_WIDTH = 450;

/** 窗口高度，集中管理以避免主进程和 UI 出现分歧。 */
const WINDOW_HEIGHT = 129;

/** 设计稿基准宽度，用于高清等比缩放计算。 */
const WINDOW_BASE_WIDTH = 1050;

/** 设计稿基准高度，用于高清等比缩放计算。 */
const WINDOW_BASE_HEIGHT = 300;

/** 最小窗口宽度，防止缩小后控件不可用。 */
const WINDOW_MIN_WIDTH = 360;

/** 最大窗口宽度，避免超过设计稿导致视觉发散。 */
const WINDOW_MAX_WIDTH = 1050;

/** 队列最大曲目数量，来自交互设计书的队列上限。 */
const QUEUE_MAX_SIZE = 5;

/** 最近播放去重数量，确保最近五首内尽量不重复。 */
const RECENT_LIMIT = 5;

/** 队列补充阈值，低于该数量时允许后台补满。 */
const REFILL_THRESHOLD = 3;

/** 默认全局呼出快捷键。 */
const DEFAULT_SHORTCUT = 'Alt+M';

/** 连续播放失败上限，超过后停止自动请求新曲。 */
const MAX_CONSECUTIVE_FAILURES = 3;

/** 键盘方向键调整音量的步长，0.1 表示每次 10%。 */
const VOLUME_STEP = 0.1;

/** 单次在线搜索候选数量，用于降低空结果概率。 */
const ARCHIVE_SEARCH_ROWS = 18;

/** 在线请求超时时间，避免界面长期卡在加载态。 */
const ARCHIVE_TIMEOUT_MS = 12_000;

/** 默认固定锁定状态，首启时允许点击外部区域自动隐藏。 */
const DEFAULT_WINDOW_PINNED = false;

/** 是否启用失焦自动隐藏，用于集中控制点击外部区域关闭到托盘的行为。 */
const AUTO_HIDE_ON_BLUR = true;

/** 隐藏动画持续时间，必须和 CSS 透明度过渡保持一致。 */
const HIDE_ANIMATION_MS = 150;

/** 音量面板离开后的延迟关闭时间，避免图标到面板的 hover 断层。 */
const VOLUME_PANEL_CLOSE_DELAY_MS = 250;

/** 托盘悬停提示文案。 */
const TRAY_TOOLTIP = 'SONICGLASS 在线随机音乐';

/** 托盘菜单显示窗口文案。 */
const TRAY_SHOW_LABEL = '显示 SONICGLASS';

/** 托盘菜单退出文案。 */
const TRAY_EXIT_LABEL = '退出';

/** Chromium 命令行开关，关闭磁盘缓存以避免透明悬浮窗烟雾验证时产生缓存占用错误。 */
const CHROMIUM_COMMAND_LINE_SWITCHES: PublicRuntimeConfig['chromium']['commandLineSwitches'] = [
  { name: 'disable-gpu-shader-disk-cache' },
  { name: 'disable-http-cache' },
  { name: 'disk-cache-size', value: '0' }
];

/** 创建运行配置快照，作为主进程和测试的单一配置入口。 */
export const createRuntimeConfig = (): PublicRuntimeConfig => ({
  /** 窗口固定规格。 */
  window: {
    width: WINDOW_WIDTH,
    height: WINDOW_HEIGHT,
    baseWidth: WINDOW_BASE_WIDTH,
    baseHeight: WINDOW_BASE_HEIGHT,
    minWidth: WINDOW_MIN_WIDTH,
    maxWidth: WINDOW_MAX_WIDTH
  },
  /** 队列运行参数。 */
  queue: {
    maxSize: QUEUE_MAX_SIZE,
    recentLimit: RECENT_LIMIT,
    refillThreshold: REFILL_THRESHOLD
  },
  /** 快捷键运行参数。 */
  shortcut: {
    defaultAccelerator: DEFAULT_SHORTCUT
  },
  /** 音频错误恢复参数。 */
  audio: {
    maxConsecutiveFailures: MAX_CONSECUTIVE_FAILURES,
    volumeStep: VOLUME_STEP
  },
  /** 在线音乐抓取参数。 */
  archive: {
    searchRows: ARCHIVE_SEARCH_ROWS,
    timeoutMs: ARCHIVE_TIMEOUT_MS,
    defaultTagId: 'focus'
  },
  /** Electron 底层 Chromium 参数。 */
  chromium: {
    commandLineSwitches: CHROMIUM_COMMAND_LINE_SWITCHES
  },
  /** 悬浮窗口交互参数。 */
  windowInteraction: {
    defaultPinned: DEFAULT_WINDOW_PINNED,
    autoHideOnBlur: AUTO_HIDE_ON_BLUR,
    hideAnimationMs: HIDE_ANIMATION_MS,
    volumePanelCloseDelayMs: VOLUME_PANEL_CLOSE_DELAY_MS
  },
  /** 系统托盘参数。 */
  tray: {
    tooltip: TRAY_TOOLTIP,
    showLabel: TRAY_SHOW_LABEL,
    exitLabel: TRAY_EXIT_LABEL
  }
});

/** 默认运行配置，供运行时代码直接读取。 */
export const runtimeConfig = createRuntimeConfig();
