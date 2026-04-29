/** 获取下一首曲目的 IPC 通道名。 */
export const GET_NEXT_TRACK_CHANNEL = 'soniglass:get-next-track';

/** 获取运行配置的 IPC 通道名。 */
export const GET_RUNTIME_CONFIG_CHANNEL = 'soniglass:get-runtime-config';

/** 获取搜索标签列表的 IPC 通道名。 */
export const GET_SEARCH_TAGS_CHANNEL = 'soniglass:get-search-tags';

/** 新增搜索标签的 IPC 通道名。 */
export const ADD_SEARCH_TAG_CHANNEL = 'soniglass:add-search-tag';

/** 切换当前搜索标签的 IPC 通道名。 */
export const SET_SEARCH_TAG_CHANNEL = 'soniglass:set-search-tag';

/** 立即补充队列的 IPC 通道名。 */
export const REFILL_QUEUE_CHANNEL = 'soniglass:refill-queue';

/** 应用准备完成事件通道名。 */
export const APP_READY_CHANNEL = 'soniglass:app-ready';

/** 窗口显示动画事件通道名。 */
export const SHOW_WINDOW_ANIMATION_CHANNEL = 'soniglass:show-window-animation';

/** 窗口隐藏动画事件通道名。 */
export const HIDE_WINDOW_ANIMATION_CHANNEL = 'soniglass:hide-window-animation';

/** 隐藏动画结束通知通道名。 */
export const HIDE_WINDOW_DONE_CHANNEL = 'soniglass:hide-window-done';

/** 切换窗口固定锁定状态通道名。 */
export const TOGGLE_WINDOW_PINNED_CHANNEL = 'soniglass:toggle-window-pinned';

/** 获取窗口交互状态通道名。 */
export const GET_WINDOW_INTERACTION_STATE_CHANNEL = 'soniglass:get-window-interaction-state';

/** 窗口固定状态变化事件通道名。 */
export const WINDOW_PIN_STATE_CHANGED_CHANNEL = 'soniglass:window-pin-state-changed';
