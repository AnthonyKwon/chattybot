import { ThreadAutoArchiveDuration, ThreadChannel } from 'discord.js';

/** Options to create {@link ThreadChannel}. */
export class ThreadOptions {
    /** Name of the thread */
    public name: string;
    /** Auto-archive duration */
    public autoArchiveDuration: ThreadAutoArchiveDuration;
    /** Cooldown of the chat */
    public rateLimitPerUser: number;

    /**
     * Create new {@link ThreadOptions} object.
     * @param name name of the thread
     * @param autoArchiveDuration auto-archive duration
     * @param rateLimitPerUser cooldown of the chat
     */
    constructor(name: string, autoArchiveDuration: ThreadAutoArchiveDuration = ThreadAutoArchiveDuration.OneHour, rateLimitPerUser: number = 0) {
        this.name = name;
        this.autoArchiveDuration = autoArchiveDuration;
        this.rateLimitPerUser = rateLimitPerUser;
    }
}