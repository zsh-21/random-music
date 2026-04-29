/** 音乐来源类型，限制队列只能接收已知来源的曲目。 */
export type TrackSource = 'archive' | 'jamendo' | 'fma' | 'local';

/** 搜索标签结构，用于内置氛围标签和用户自定义标签。 */
export interface SearchTag {
  /** 标签唯一标识。 */
  id: string;
  /** 标签显示文本。 */
  label: string;
  /** Internet Archive 查询片段。 */
  query: string;
  /** 是否为内置标签。 */
  builtin: boolean;
}

/** 单首曲目的公共数据结构，供主进程、预加载脚本和渲染进程共享。 */
export interface Track {
  /** 可播放音频地址，可以是网络地址或本地文件 URL。 */
  url: string;
  /** 曲目标题，用于界面主信息展示。 */
  title: string;
  /** 曲目作者，缺失时渲染层会显示中文兜底文案。 */
  artist?: string;
  /** 曲目来源，用于后续扩展外部 API 与本地兜底策略。 */
  source: TrackSource;
  /** 曲目在 Internet Archive 中的条目标识，便于排查和去重。 */
  identifier?: string;
  /** 曲目封面地址，用于横向播放器左侧封面图。 */
  artworkUrl?: string;
  /** 曲目时长，单位秒；网络源缺失时由 audio 元素兜底。 */
  duration?: number;
}

/** 播放器状态类型，集中约束 UI 状态点和音频状态转换。 */
export type PlaybackState = 'empty' | 'loading' | 'playing' | 'paused' | 'error';

/** 窗口交互状态，供主进程和渲染进程同步固定锁定行为。 */
export interface WindowInteractionState {
  /** 是否固定锁定窗口；固定后点击外部区域不会自动隐藏。 */
  pinned: boolean;
}

/** Chromium 启动开关配置项，用于集中管理 Electron 底层运行参数。 */
export interface ChromiumCommandLineSwitch {
  /** 命令行开关名称，不包含前导双横线。 */
  name: string;
  /** 命令行开关可选值，无值时按布尔开关处理。 */
  value?: string;
}

/** 渲染层可读取的运行配置快照。 */
export interface PublicRuntimeConfig {
  /** 窗口固定宽高配置。 */
  window: {
    /** 默认窗口宽度，单位像素。 */
    width: number;
    /** 默认窗口高度，单位像素。 */
    height: number;
    /** 设计稿基准宽度，所有界面尺寸按该宽度等比计算。 */
    baseWidth: number;
    /** 设计稿基准高度，所有界面尺寸按该高度等比计算。 */
    baseHeight: number;
    /** 允许缩放到的最小窗口宽度。 */
    minWidth: number;
    /** 允许缩放到的最大窗口宽度。 */
    maxWidth: number;
  };
  /** 队列行为配置。 */
  queue: {
    /** 队列最大缓存曲目数。 */
    maxSize: number;
    /** 最近播放去重窗口大小。 */
    recentLimit: number;
    /** 队列低于该阈值时触发后台补充。 */
    refillThreshold: number;
  };
  /** 快捷键配置。 */
  shortcut: {
    /** 默认全局快捷键。 */
    defaultAccelerator: string;
  };
  /** 音频错误控制配置。 */
  audio: {
    /** 连续播放失败后停止自动切歌的最大次数。 */
    maxConsecutiveFailures: number;
    /** 键盘每次调整音量的步长。 */
    volumeStep: number;
  };
  /** 在线音乐抓取配置。 */
  archive: {
    /** 单次搜索候选数量。 */
    searchRows: number;
    /** 网络请求超时时间，单位毫秒。 */
    timeoutMs: number;
    /** 默认搜索标签 ID。 */
    defaultTagId: string;
  };
  /** Electron 底层 Chromium 运行配置。 */
  chromium: {
    /** 启动前应用的 Chromium 命令行开关列表。 */
    commandLineSwitches: ChromiumCommandLineSwitch[];
  };
  /** 悬浮窗口交互配置。 */
  windowInteraction: {
    /** 默认是否固定窗口。 */
    defaultPinned: boolean;
    /** 未固定时窗口失焦是否自动隐藏。 */
    autoHideOnBlur: boolean;
    /** 隐藏动画持续时间，单位毫秒。 */
    hideAnimationMs: number;
    /** 音量面板离开后的延迟关闭时间，单位毫秒。 */
    volumePanelCloseDelayMs: number;
  };
  /** 系统托盘配置。 */
  tray: {
    /** 托盘悬停提示文案。 */
    tooltip: string;
    /** 托盘菜单显示窗口文案。 */
    showLabel: string;
    /** 托盘菜单退出文案。 */
    exitLabel: string;
  };
}

/** 暴露到渲染进程的安全 Electron API。 */
export interface SoniglassElectronApi {
  /** 从主进程获取下一首曲目。 */
  getNextTrack: () => Promise<Track | null>;
  /** 获取运行配置快照。 */
  getRuntimeConfig: () => Promise<PublicRuntimeConfig>;
  /** 获取内置标签和持久化自定义标签。 */
  getSearchTags: () => Promise<SearchTag[]>;
  /** 新增自定义搜索标签。 */
  addSearchTag: (label: string) => Promise<SearchTag[]>;
  /** 切换当前搜索标签。 */
  setSearchTag: (tagId: string) => Promise<void>;
  /** 立即补充播放队列。 */
  refillQueue: () => Promise<void>;
  /** 切换窗口固定锁定状态。 */
  toggleWindowPinned: () => Promise<WindowInteractionState>;
  /** 获取当前窗口交互状态。 */
  getWindowInteractionState: () => Promise<WindowInteractionState>;
  /** 监听应用准备完成事件。 */
  onAppReady: (callback: () => void) => () => void;
  /** 监听窗口显示动画事件。 */
  onShowAnimation: (callback: () => void) => () => void;
  /** 监听窗口隐藏动画事件。 */
  onHideAnimation: (callback: () => void) => () => void;
  /** 监听窗口固定状态变化事件。 */
  onWindowPinStateChanged: (callback: (state: WindowInteractionState) => void) => () => void;
  /** 通知主进程隐藏动画已经结束。 */
  notifyHideAnimationDone: () => void;
}

declare global {
  interface Window {
    /** Electron 预加载脚本注入的 SONIGGLASS 安全 API。 */
    electronAPI: SoniglassElectronApi;
  }
}
