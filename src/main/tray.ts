import { Menu, Tray } from 'electron';
import { runtimeConfig } from '../shared/config.js';
import { createTrayNativeImage } from './trayIcon.js';

/** 系统托盘创建参数。 */
export interface SoniglassTrayOptions {
  /** 左键单击托盘图标时切换窗口显示状态。 */
  toggleWindow: () => void;
  /** 右键菜单点击显示时强制显示窗口。 */
  showWindow: () => void;
  /** 右键菜单点击退出时释放应用资源。 */
  exitApp: () => void;
}

/** 创建 SONICGLASS 系统托盘入口。 */
export const createSoniglassTray = (options: SoniglassTrayOptions): Tray => {
  /** 托盘实例，生命周期由主进程持有并在退出时销毁。 */
  const tray = new Tray(createTrayNativeImage());

  tray.setToolTip(runtimeConfig.tray.tooltip);
  tray.on('click', options.toggleWindow);
  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: runtimeConfig.tray.showLabel,
        click: options.showWindow
      },
      { type: 'separator' },
      {
        label: runtimeConfig.tray.exitLabel,
        click: options.exitApp
      }
    ])
  );

  return tray;
};
