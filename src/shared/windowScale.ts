import { runtimeConfig } from './config.js';

/** 等比缩放后的窗口尺寸。 */
export interface ScaledWindowSize {
  /** 经过边界夹取后的窗口宽度。 */
  width: number;
  /** 按设计稿比例计算出的窗口高度。 */
  height: number;
  /** 当前宽度相对于设计稿宽度的缩放比例。 */
  scale: number;
}

/** 把数值限制在最小值和最大值之间。 */
const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/** 根据窗口宽度计算高清等比缩放尺寸。 */
export const calculateScaledWindowSize = (requestedWidth: number): ScaledWindowSize => {
  /** 窗口缩放配置。 */
  const windowConfig = runtimeConfig.window;
  /** 边界夹取后的宽度。 */
  const width = Math.round(clamp(requestedWidth, windowConfig.minWidth, windowConfig.maxWidth));
  /** 基于设计稿宽高比计算出的高度。 */
  const height = Math.round((width * windowConfig.baseHeight) / windowConfig.baseWidth);
  /** 当前窗口相对设计稿的缩放比例。 */
  const scale = width / windowConfig.baseWidth;

  return { width, height, scale };
};
