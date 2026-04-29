import { nativeImage, type NativeImage } from 'electron';

/** 托盘图标 SVG 源，使用专门模块集中维护视觉资源，避免散落在主进程逻辑中。 */
const TRAY_ICON_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="8" fill="#303437"/>
  <circle cx="11" cy="20" r="4" fill="#18f2f2"/>
  <path d="M14 9h4v10.2a4.2 4.2 0 1 1-2-3.58V13h-2V9Zm4 0 7-1.6v4.2L18 13V9Z" fill="#18f2f2"/>
  <path d="M7 23c4-1.8 8-1.8 12 0" fill="none" stroke="#a7b2c4" stroke-width="1.4" stroke-linecap="round"/>
</svg>`;

/** 创建系统托盘图标，返回 NativeImage 供 Tray 使用。 */
export const createTrayNativeImage = (): NativeImage => {
  /** 编码后的 SVG 数据，确保中文系统路径和 Electron 数据 URL 解析稳定。 */
  const encodedSvg = encodeURIComponent(TRAY_ICON_SVG);
  /** Electron 托盘图标对象。 */
  const image = nativeImage.createFromDataURL(`data:image/svg+xml;charset=UTF-8,${encodedSvg}`);
  image.setTemplateImage(false);
  return image;
};
