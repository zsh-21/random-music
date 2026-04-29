import { contextBridge, ipcRenderer } from 'electron';
import type { PublicRuntimeConfig, SearchTag, SoniglassElectronApi, Track, WindowInteractionState } from './shared/types.js';

/** 获取下一首曲目的 IPC 通道名，预加载脚本保持运行时自包含以兼容 CommonJS。 */
const GET_NEXT_TRACK_CHANNEL = 'soniglass:get-next-track';

/** 获取运行配置的 IPC 通道名，预加载脚本保持运行时自包含以兼容 CommonJS。 */
const GET_RUNTIME_CONFIG_CHANNEL = 'soniglass:get-runtime-config';

/** 获取搜索标签列表的 IPC 通道名，预加载脚本保持运行时自包含以兼容 CommonJS。 */
const GET_SEARCH_TAGS_CHANNEL = 'soniglass:get-search-tags';

/** 新增搜索标签的 IPC 通道名，预加载脚本保持运行时自包含以兼容 CommonJS。 */
const ADD_SEARCH_TAG_CHANNEL = 'soniglass:add-search-tag';

/** 切换当前搜索标签的 IPC 通道名，预加载脚本保持运行时自包含以兼容 CommonJS。 */
const SET_SEARCH_TAG_CHANNEL = 'soniglass:set-search-tag';

/** 立即补充队列的 IPC 通道名，预加载脚本保持运行时自包含以兼容 CommonJS。 */
const REFILL_QUEUE_CHANNEL = 'soniglass:refill-queue';

/** 应用准备完成事件通道名，预加载脚本保持运行时自包含以兼容 CommonJS。 */
const APP_READY_CHANNEL = 'soniglass:app-ready';

/** 窗口显示动画事件通道名，预加载脚本保持运行时自包含以兼容 CommonJS。 */
const SHOW_WINDOW_ANIMATION_CHANNEL = 'soniglass:show-window-animation';

/** 窗口隐藏动画事件通道名，预加载脚本保持运行时自包含以兼容 CommonJS。 */
const HIDE_WINDOW_ANIMATION_CHANNEL = 'soniglass:hide-window-animation';

/** 隐藏动画结束通知通道名，预加载脚本保持运行时自包含以兼容 CommonJS。 */
const HIDE_WINDOW_DONE_CHANNEL = 'soniglass:hide-window-done';

/** 切换窗口固定锁定状态通道名，预加载脚本保持运行时自包含以兼容 CommonJS。 */
const TOGGLE_WINDOW_PINNED_CHANNEL = 'soniglass:toggle-window-pinned';

/** 获取窗口交互状态通道名，预加载脚本保持运行时自包含以兼容 CommonJS。 */
const GET_WINDOW_INTERACTION_STATE_CHANNEL = 'soniglass:get-window-interaction-state';

/** 窗口固定状态变化事件通道名，预加载脚本保持运行时自包含以兼容 CommonJS。 */
const WINDOW_PIN_STATE_CHANGED_CHANNEL = 'soniglass:window-pin-state-changed';

/** 创建事件监听注册器，并返回取消监听函数防止泄漏。 */
const createEventSubscriber = (channel: string) => (callback: () => void): (() => void) => {
  /** Electron IPC 监听器，隔离事件对象避免暴露主进程细节。 */
  const listener = (): void => {
    callback();
  };

  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
};

/** 创建带窗口状态载荷的事件监听注册器，并隔离 Electron 原始事件对象。 */
const createWindowStateSubscriber =
  (channel: string) =>
  (callback: (state: WindowInteractionState) => void): (() => void) => {
    /** Electron IPC 监听器，只把固定状态快照传给渲染层。 */
    const listener = (_event: Electron.IpcRendererEvent, state: WindowInteractionState): void => {
      callback(state);
    };

    ipcRenderer.on(channel, listener);
    return () => ipcRenderer.removeListener(channel, listener);
  };

/** 安全暴露给渲染进程的 API。 */
const electronApi: SoniglassElectronApi = {
  /** 获取下一首曲目。 */
  getNextTrack: async (): Promise<Track | null> => ipcRenderer.invoke(GET_NEXT_TRACK_CHANNEL) as Promise<Track | null>,

  /** 获取运行配置。 */
  getRuntimeConfig: async (): Promise<PublicRuntimeConfig> => ipcRenderer.invoke(GET_RUNTIME_CONFIG_CHANNEL) as Promise<PublicRuntimeConfig>,

  /** 获取搜索标签列表。 */
  getSearchTags: async (): Promise<SearchTag[]> => ipcRenderer.invoke(GET_SEARCH_TAGS_CHANNEL) as Promise<SearchTag[]>,

  /** 新增自定义搜索标签。 */
  addSearchTag: async (label: string): Promise<SearchTag[]> =>
    ipcRenderer.invoke(ADD_SEARCH_TAG_CHANNEL, label) as Promise<SearchTag[]>,

  /** 切换当前搜索标签。 */
  setSearchTag: async (tagId: string): Promise<void> => {
    await ipcRenderer.invoke(SET_SEARCH_TAG_CHANNEL, tagId);
  },

  /** 立即补充播放队列。 */
  refillQueue: async (): Promise<void> => {
    await ipcRenderer.invoke(REFILL_QUEUE_CHANNEL);
  },

  /** 切换窗口固定锁定状态。 */
  toggleWindowPinned: async (): Promise<WindowInteractionState> =>
    ipcRenderer.invoke(TOGGLE_WINDOW_PINNED_CHANNEL) as Promise<WindowInteractionState>,

  /** 获取当前窗口交互状态。 */
  getWindowInteractionState: async (): Promise<WindowInteractionState> =>
    ipcRenderer.invoke(GET_WINDOW_INTERACTION_STATE_CHANNEL) as Promise<WindowInteractionState>,

  /** 监听应用准备完成。 */
  onAppReady: createEventSubscriber(APP_READY_CHANNEL),

  /** 监听显示动画。 */
  onShowAnimation: createEventSubscriber(SHOW_WINDOW_ANIMATION_CHANNEL),

  /** 监听隐藏动画。 */
  onHideAnimation: createEventSubscriber(HIDE_WINDOW_ANIMATION_CHANNEL),

  /** 监听固定状态变化。 */
  onWindowPinStateChanged: createWindowStateSubscriber(WINDOW_PIN_STATE_CHANGED_CHANNEL),

  /** 通知主进程隐藏动画结束。 */
  notifyHideAnimationDone: (): void => {
    ipcRenderer.send(HIDE_WINDOW_DONE_CHANNEL);
  }
};

contextBridge.exposeInMainWorld('electronAPI', electronApi);
