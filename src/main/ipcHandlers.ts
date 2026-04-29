import type { BrowserWindow, IpcMain } from 'electron';
import {
  GET_NEXT_TRACK_CHANNEL,
  GET_RUNTIME_CONFIG_CHANNEL,
  HIDE_WINDOW_DONE_CHANNEL,
  GET_WINDOW_INTERACTION_STATE_CHANNEL,
  ADD_SEARCH_TAG_CHANNEL,
  GET_SEARCH_TAGS_CHANNEL,
  REFILL_QUEUE_CHANNEL,
  SET_SEARCH_TAG_CHANNEL,
  TOGGLE_WINDOW_PINNED_CHANNEL,
  WINDOW_PIN_STATE_CHANGED_CHANNEL
} from '../shared/ipcChannels.js';
import { runtimeConfig } from '../shared/config.js';
import type { QueueManager } from '../player/queueManager.js';
import type { SearchTag } from '../shared/types.js';
import type { WindowInteractionController } from './windowInteraction.js';

/** IPC 处理器注册参数。 */
export interface IpcHandlerOptions {
  /** Electron IPC 主进程对象。 */
  ipcMain: IpcMain;
  /** 主窗口实例，用于隐藏动画结束后执行原生隐藏。 */
  mainWindow: BrowserWindow;
  /** 播放队列管理器。 */
  queueManager: QueueManager;
  /** 读取当前可用搜索标签列表。 */
  getSearchTags: () => Promise<SearchTag[]>;
  /** 新增自定义搜索标签。 */
  addSearchTag: (label: string) => Promise<SearchTag[]>;
  /** 设置当前搜索标签。 */
  setSearchTag: (tagId: string) => Promise<void>;
  /** 窗口交互控制器。 */
  windowInteractionController: WindowInteractionController;
  /** 隐藏动画结束后的主进程回调，用于清理隐藏中的临时状态。 */
  onHideWindowDone?: () => void;
}

/** 注册主进程 IPC 处理器。 */
export const setupIpcHandlers = (options: IpcHandlerOptions): void => {
  /** 获取下一首曲目的异步处理器。 */
  options.ipcMain.handle(GET_NEXT_TRACK_CHANNEL, async () => {
    /** 即将返回给渲染进程的曲目。 */
    const track = await options.queueManager.getNextTrack();
    if (track) {
      options.queueManager.markPlayed(track);
    }
    return track;
  });

  /** 获取运行配置快照的异步处理器。 */
  options.ipcMain.handle(GET_RUNTIME_CONFIG_CHANNEL, () => runtimeConfig);

  /** 读取内置和用户自定义搜索标签。 */
  options.ipcMain.handle(GET_SEARCH_TAGS_CHANNEL, async () => options.getSearchTags());

  /** 新增自定义标签，并返回最新标签列表。 */
  options.ipcMain.handle(ADD_SEARCH_TAG_CHANNEL, async (_event, label: string) => {
    /** 最新搜索标签列表。 */
    const tags = await options.addSearchTag(label);
    options.queueManager.clear();
    return tags;
  });

  /** 切换搜索标签后清空旧队列，保证下一首按新标签抓取。 */
  options.ipcMain.handle(SET_SEARCH_TAG_CHANNEL, async (_event, tagId: string) => {
    await options.setSearchTag(tagId);
    options.queueManager.clear();
  });

  /** 立即补充队列，用于界面加号按钮。 */
  options.ipcMain.handle(REFILL_QUEUE_CHANNEL, async () => {
    await options.queueManager.refillToFull();
  });

  /** 获取当前窗口固定状态，供渲染进程启动时同步按钮表现。 */
  options.ipcMain.handle(GET_WINDOW_INTERACTION_STATE_CHANNEL, () => options.windowInteractionController.getState());

  /** 切换窗口固定状态，并广播给所有渲染监听者。 */
  options.ipcMain.handle(TOGGLE_WINDOW_PINNED_CHANNEL, () => {
    /** 切换后的窗口交互状态。 */
    const state = options.windowInteractionController.togglePinned();
    if (!options.mainWindow.isDestroyed()) {
      options.mainWindow.webContents.send(WINDOW_PIN_STATE_CHANGED_CHANNEL, state);
    }
    return state;
  });

  /** 隐藏动画结束后再隐藏原生窗口，避免动画被截断。 */
  options.ipcMain.on(HIDE_WINDOW_DONE_CHANNEL, () => {
    if (!options.mainWindow.isDestroyed()) {
      options.mainWindow.hide();
    }
    options.onHideWindowDone?.();
  });
};
