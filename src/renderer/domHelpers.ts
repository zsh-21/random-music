/** 按 ID 获取 DOM 元素，并在缺失时抛出明确错误。 */
export const getElement = <T extends HTMLElement>(id: string): T => {
  /** 查询到的 DOM 元素。 */
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`缺少界面元素：${id}`);
  }
  return element as T;
};

/** 根据当前窗口宽度同步高清缩放比例，避免整体 transform 压缩导致发糊。 */
export const createUiScaleSynchronizer = (baseWidth: number): (() => void) => {
  /** 同步 CSS 缩放变量。 */
  const syncUiScale = (): void => {
    /** 当前窗口相对于设计稿宽度的比例。 */
    const scale = window.innerWidth / baseWidth;
    document.documentElement.style.setProperty('--s', String(scale));
  };

  return syncUiScale;
};
