import { ConversationEndBehavior } from "../../../../conversation/EndBehavior";

export interface IGuildBehaviorConfigItem {
    /**
     * Allow joining to another voice channel while it's already joined to one.
     * @defaultValue false
     */
    allowSwitch?: boolean,
    /**
     * Enable usage of thread-based behavior.
     * @defaultValue true
     */
    enableThread?: boolean,
    /**
     * {@link TextBasedChannel} to use when {@link enableThread} is not {@link true}.
     */
    fallbackChannel?: string,
    /**
     * Delete {@link ThreadChannel} on {@link conversation} end instead of archive-and-lock.
     * @defaultValue ConversationEndBehavior.ArchiveAndLock
     */
    endBehavior?: ConversationEndBehavior,
    /**
     * Delete bot message instead of changing its content on conversation end.
     * @defaultValue false
     */
    suppressed?: boolean
}
