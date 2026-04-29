import { app, BrowserWindow, dialog, globalShortcut, ipcMain, net, type Tray } from 'electron';
import { writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createLocalLibrarySource } from '../player/localLibrary.js';
import { createQueueManager } from '../player/queueManager.js';
import { createArchiveCrawlerSource } from '../player/archiveCrawler.js';
import { createFallbackSource } from '../player/sourceChain.js';
import { runtimeConfig } from '../shared/config.js';
import { BUILTIN_SEARCH_TAGS, createCustomSearchTag, mergeSearchTags } from '../shared/searchTags.js';
import { calculateScaledWindowSize } from '../shared/windowScale.js';
import {
  APP_READY_CHANNEL,
  HIDE_WINDOW_ANIMATION_CHANNEL,
  SHOW_WINDOW_ANIMATION_CHANNEL
} from '../shared/ipcChannels.js';
import { createConfigStore } from './configStore.js';
import { setupIpcHandlers } from './ipcHandlers.js';
import { createSoniglassTray } from './tray.js';
import { createWindowInteractionController } from './windowInteraction.js';
import type { SearchTag } from '../shared/types.js';

/** 当前模块文件路径。 */
const currentFilePath = fileURLToPath(import.meta.url);

/** 当前模块目录路径。 */
const currentDirPath = dirname(currentFilePath);

/** 应用静态 UI 入口路径。 */
const uiEntryPath = join(currentDirPath, '../ui/index.html');

/** 本地曲库目录路径，随构建产物一起复制。 */
const localLibraryPath = join(currentDirPath, '../local');

/** 自动化启动验证退出开关，避免烟雾测试留下常驻 Electron 进程。 */
const SMOKE_EXIT_ENV = 'SONIGLASS_SMOKE_EXIT';

/** 自动化 UI 截图输出路径开关，仅用于验证固定窗口是否可渲染。 */
const SMOKE_SCREENSHOT_ENV = 'SONIGLASS_SMOKE_SCREENSHOT_PATH';

/** 主窗口实例，生命周期内只保留一个窗口。 */
let mainWindow: BrowserWindow | null = null;

/** 系统托盘实例，保持引用避免被垃圾回收并用于退出时销毁。 */
let appTray: Tray | null = null;

/** resize 校正锁，避免 setBounds 触发递归 resize。 */
let isCorrectingResize = false;

/** 隐藏动画请求锁，避免 blur 和快捷键在短时间内重复发送隐藏事件。 */
let isHideAnimationRequested = false;

/** 烟雾验证运行锁，避免自动截图期间被失焦隐藏干扰。 */
let isSmokeAutomationRunning = false;

/** 当前在线搜索模式，由界面模式按钮通过 IPC 更新。 */
let activeSearchTag: SearchTag =
  BUILTIN_SEARCH_TAGS.find((tag) => tag.id === runtimeConfig.archive.defaultTagId) ?? BUILTIN_SEARCH_TAGS[0];

/** 窗口交互状态控制器，负责固定锁定与失焦隐藏判定。 */
const windowInteractionController = createWindowInteractionController();

/** 应用集中配置的 Chromium 启动开关，必须在 app ready 前完成。 */
const applyChromiumCommandLineSwitches = (): void => {
  runtimeConfig.chromium.commandLineSwitches.forEach((commandLineSwitch) => {
    /** 带值开关与布尔开关需要分别调用 Electron API。 */
    if (commandLineSwitch.value !== undefined) {
      app.commandLine.appendSwitch(commandLineSwitch.name, commandLineSwitch.value);
      return;
    }

    app.commandLine.appendSwitch(commandLineSwitch.name);
  });
};

applyChromiumCommandLineSwitches();

/** 创建播放队列管理器，默认在线优先，本地曲库作为最终兜底。 */
const queueManager = createQueueManager({
  fetchTrack: createFallbackSource([
    createArchiveCrawlerSource({
      fetchImpl: (input, init) => net.fetch(input, init),
      searchTag: () => activeSearchTag
    }),
    createLocalLibrarySource({ libraryRoot: localLibraryPath })
  ])
});

/** 请求渲染进程播放隐藏动画，动画结束后由 IPC 执行原生隐藏。 */
const requestHideWindow = (window: BrowserWindow): void => {
  if (window.isDestroyed() || !window.isVisible() || isHideAnimationRequested) {
    return;
  }

  isHideAnimationRequested = true;
  window.webContents.send(HIDE_WINDOW_ANIMATION_CHANNEL);
};

/** 显示主窗口并触发渲染层显示动画。 */
const showMainWindow = (window: BrowserWindow): void => {
  if (window.isDestroyed()) {
    return;
  }

  isHideAnimationRequested = false;
  window.show();
  window.focus();
  window.webContents.send(SHOW_WINDOW_ANIMATION_CHANNEL);
};

/** 切换主窗口显示状态，供快捷键和托盘左键复用。 */
const toggleMainWindowVisibility = (window: BrowserWindow): void => {
  if (window.isVisible()) {
    requestHideWindow(window);
    return;
  }

  showMainWindow(window);
};

/** 创建或复用系统托盘入口。 */
const ensureTray = (window: BrowserWindow): void => {
  if (appTray) {
    return;
  }

  appTray = createSoniglassTray({
    toggleWindow: () => toggleMainWindowVisibility(window),
    showWindow: () => showMainWindow(window),
    exitApp: () => app.quit()
  });
};

/** 创建固定透明悬浮窗口。 */
const createWindow = async (): Promise<BrowserWindow> => {
  /** 默认等比窗口尺寸。 */
  const defaultSize = calculateScaledWindowSize(runtimeConfig.window.width);
  /** 最小等比窗口尺寸。 */
  const minSize = calculateScaledWindowSize(runtimeConfig.window.minWidth);
  /** 最大等比窗口尺寸。 */
  const maxSize = calculateScaledWindowSize(runtimeConfig.window.maxWidth);
  /** 新建 Electron 浏览器窗口。 */
  const window = new BrowserWindow({
    width: defaultSize.width,
    height: defaultSize.height,
    minWidth: minSize.width,
    minHeight: minSize.height,
    maxWidth: maxSize.width,
    maxHeight: maxSize.height,
    resizable: true,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    show: false,
    webPreferences: {
      preload: join(currentDirPath, '../preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  window.setIgnoreMouseEvents(false);
  window.setAspectRatio(runtimeConfig.window.baseWidth / runtimeConfig.window.baseHeight);
  window.on('blur', () => {
    if (isSmokeAutomationRunning || window.isDestroyed() || !windowInteractionController.shouldHideOnBlur(window.isVisible())) {
      return;
    }

    requestHideWindow(window);
  });
  window.on('resize', () => {
    if (isCorrectingResize || window.isDestroyed()) {
      return;
    }

    /** 当前窗口边界。 */
    const bounds = window.getBounds();
    /** 等比校正后的窗口尺寸。 */
    const scaledSize = calculateScaledWindowSize(bounds.width);
    if (bounds.width === scaledSize.width && bounds.height === scaledSize.height) {
      return;
    }

    isCorrectingResize = true;
    window.setBounds({ ...bounds, width: scaledSize.width, height: scaledSize.height });
    isCorrectingResize = false;
  });
  return window;
};

/** 注册全局快捷键，失败时给出中文原生提示。 */
const registerGlobalShortcut = async (window: BrowserWindow, configStore: ReturnType<typeof createConfigStore>): Promise<void> => {
  /** 当前有效快捷键。 */
  const shortcut = await configStore.getShortcut();
  /** 快捷键是否注册成功。 */
  const registered = globalShortcut.register(shortcut, () => {
    if (window.isDestroyed()) {
      return;
    }

    toggleMainWindowVisibility(window);
  });

  if (!registered) {
    dialog.showErrorBox('快捷键注册失败', `无法注册全局快捷键 ${shortcut}，请关闭冲突应用或修改配置。`);
  }
};

/** 等待指定毫秒数，用于截图前等待渲染和 CSS 动画稳定。 */
const delay = async (milliseconds: number): Promise<void> => {
  await new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
};

/** 运行自动化烟雾验证，正常用户启动时不会触发。 */
const runSmokeAutomationIfNeeded = async (window: BrowserWindow): Promise<void> => {
  /** 截图输出路径，缺失时只按退出开关处理。 */
  const screenshotPath = process.env[SMOKE_SCREENSHOT_ENV];
  if (screenshotPath) {
    isSmokeAutomationRunning = true;
    window.show();
    /** 截图验证时强制切换为可见状态，避免 IPC 时序导致首帧仍为隐藏态。 */
    await window.webContents.executeJavaScript(
      "document.getElementById('appRoot')?.classList.remove('shell--hidden'); document.getElementById('appRoot')?.classList.add('shell--visible');"
    );
    window.webContents.send(SHOW_WINDOW_ANIMATION_CHANNEL);
    await delay(5_000);
    /** 截图前页面状态诊断，帮助自动化验证发现预加载或脚本异常。 */
    const pageState = await window.webContents.executeJavaScript(
      "JSON.stringify({ api: typeof window.electronAPI, scriptCount: document.scripts.length, title: document.getElementById('trackTitle')?.textContent })"
    );
    console.log(`烟雾验证页面状态：${pageState}`);
    /** 当前窗口截图对象。 */
    const screenshot = await window.webContents.capturePage();
    await writeFile(screenshotPath, screenshot.toPNG());
    app.quit();
    return;
  }

  if (process.env[SMOKE_EXIT_ENV] === '1') {
    setTimeout(() => app.quit(), 300);
  }
};

/** 启动应用并串联窗口、IPC、队列和快捷键。 */
const bootstrap = async (): Promise<void> => {
  /** 用户配置文件路径。 */
  const configFilePath = join(app.getPath('userData'), 'soniglass-config.json');
  /** 轻量配置存储实例。 */
  const configStore = createConfigStore(configFilePath);
  /** 获取当前标签列表，供 IPC 和在线抓取共享。 */
  const getSearchTags = async (): Promise<SearchTag[]> => mergeSearchTags(await configStore.getCustomSearchTags());
  /** 按 ID 切换当前搜索标签。 */
  const setSearchTag = async (tagId: string): Promise<void> => {
    /** 当前可用标签列表。 */
    const tags = await getSearchTags();
    /** 命中的标签。 */
    const matchedTag = tags.find((tag) => tag.id === tagId);
    activeSearchTag = matchedTag ?? tags[0] ?? activeSearchTag;
  };
  /** 新增自定义搜索标签，并把当前标签切换到新增或已存在标签。 */
  const addSearchTag = async (label: string): Promise<SearchTag[]> => {
    /** 当前持久化自定义标签。 */
    const customTags = await configStore.getCustomSearchTags();
    /** 合法的新标签。 */
    const nextTag = createCustomSearchTag(label);
    if (!nextTag) {
      return getSearchTags();
    }

    /** 去重后的自定义标签集合。 */
    const mergedCustomTags = mergeSearchTags([...customTags, nextTag]).filter((tag) => !tag.builtin);
    await configStore.setCustomSearchTags(mergedCustomTags);
    /** 最新可用标签列表。 */
    const tags = await getSearchTags();
    activeSearchTag = tags.find((tag) => tag.label === nextTag.label) ?? activeSearchTag;
    return tags;
  };

  mainWindow = await createWindow();
  ensureTray(mainWindow);
  setupIpcHandlers({
    ipcMain,
    mainWindow,
    queueManager,
    getSearchTags,
    addSearchTag,
    setSearchTag,
    windowInteractionController,
    onHideWindowDone: () => {
      isHideAnimationRequested = false;
    },
  });
  await mainWindow.loadFile(uiEntryPath);
  await registerGlobalShortcut(mainWindow, configStore);
  await queueManager.init();
  mainWindow.webContents.send(APP_READY_CHANNEL);
  await runSmokeAutomationIfNeeded(mainWindow);
};

app.whenReady().then(() => {
  void bootstrap();
});

app.on('window-all-closed', () => {
  /** 悬浮工具型应用关闭窗口后直接退出。 */
  app.quit();
});

app.on('will-quit', () => {
  /** 释放全局快捷键，避免进程退出后残留系统资源。 */
  globalShortcut.unregisterAll();
  /** 销毁系统托盘，避免应用退出后残留无效托盘入口。 */
  appTray?.destroy();
  appTray = null;
});
