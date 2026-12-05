import { EventEmitter } from 'node:events';
import {CommandInteraction, Message, ThreadChannel, VoiceBasedChannel} from "discord.js";
import * as voice from "../discord/Voice";
import * as thread from "../discord/thread/Thread";
import { ObjectOccupiedError, OccupiedObject } from "./error/ObjectOccupiedError";
import onMessageReceive from "./event/OnMessageReceive";
import onVoiceInactive from "./event/OnVoiceInactive";
import { GuildConfig } from '../discord/guild/config/GuildConfig';
import logger from "../log/Logger";
import TextToSpeech from "../tts/TextToSpeech";
import {IRequestBuilderOptions} from "../tts/provider/IRequestBuilderOptions";
import { IGuildConfigItem } from '../discord/guild/config/def/IGuildConfigItem';

// cache for saving conversation data
const conversationCache: Map<string, ConversationManager> = new Map();

/**
 * Manages Text-to-Speech conversation, wrapping {@link VoiceBasedChannel} and {@link ThreadChannel}.
 */
export class ConversationManager extends EventEmitter {
    private readonly _config: IGuildConfigItem;
    private _destroyed: boolean = false;
    private readonly _guildId: string;
    private readonly _locale: string;
    private readonly _originInteraction: CommandInteraction;
    private _origin: Message | undefined;
    private _thread: ThreadChannel | undefined;
    private _timer: NodeJS.Timeout | undefined;
    private readonly _channel: VoiceBasedChannel;
    private _started: boolean = false;
    private _tts: TextToSpeech | undefined;

    /**
     * @private
     * this constructor only meant to be called by {@link create},
     * do not use from outside.
     */
    private constructor(origin: CommandInteraction, channel: VoiceBasedChannel) {
        super();
        // build new conversation data
        this._config = GuildConfig.for(channel.guild.id).snapshot();
        this._guildId = channel.guild.id;
        this._locale = GuildConfig.for(channel.guild.id).getOverride('general.locale') ?? channel.guild.preferredLocale;
        this._originInteraction = origin;
        this._channel = channel;
    }

    /**
     * Get configuration of this conversation session.
     */
    get config() { return this._config; }

    /**
     * Get locale of this conversation session.
     */
    get locale() { return this._locale; }

    /**
     * Create a new conversation session.
     * @param origin - Interaction message where conversation has started
     * @param channel - Voice channel to connect
     * @returns new {@link ConversationManager} with provided parameters.
     */
    static create(origin: CommandInteraction, channel: VoiceBasedChannel): ConversationManager {
        // get conversation session from cache
        let conversation = conversationCache.get(channel.guild.id);

        // create new conversation session if not exists
        if (!conversation) {
            conversation = new ConversationManager(origin, channel);
            conversationCache.set(channel.guild.id, conversation);
        }

        return conversation;
    }

    /**
     * Check if conversation data exists in cache.
     * @param guildId - {@link Guild} to test cache.
     * @returns true if conversation data exists in cache, false if not.
     */
    static has(guildId: string | undefined): boolean {
        if (guildId === undefined) return false;
        return conversationCache.has(guildId);
    }

    /**
     * Get conversation data from cache.
     * @param guildId - {@link Guild} to get cache.
     * @returns Cached {@link ConversationManager} object if found, {@link undefined} if not.
     */
    static get(guildId: string | undefined): ConversationManager | undefined {
        if (guildId === undefined) return undefined;
        return conversationCache.get(guildId);
    }

    /**
     * Test if target guild and channel matches with saved conversation data.
     * @param guildId - guild id to test.
     * @param channelId - channel id to test.
     */
    verify(guildId: string, channelId: string): boolean {
        // check if guild id matches
        if (guildId !== this._guildId) return false;

        // check if thread id matches
        if (!this._thread || channelId !== this._thread.id) return false;

        // return true when every test passes
        return true;
    }

    /** Tells if conversation has already started. */
    get started() { return this._started; }

    /**
     * Start current conversation session.
     * @throws {@link ObjectOccupiedError} when voice already created and in use for current guild.
     */
    async start(threadOptions: thread.ThreadOptions): Promise<void> {
        // check if conversation has already started
        if (this._started)
            throw new Error('Conversation has already started.');

        // check if client is able to connect voice channel in specified guild
        if (voice.isConnected(this._guildId))
            throw new ObjectOccupiedError('Client already connected to voice channel in this guild.', OccupiedObject.Voice);

        // get configuration for current guild
        const config = GuildConfig.for(this._guildId);

        // join voice channel
        await voice.join(this._channel);

        // register conversation related events
        this.on(`message-${this._guildId}`, onMessageReceive);    // new message on thread
        this.on(`threadObsolete-${this._guildId}`, () => {
            logger.verbose({ topic: 'conversation', message: `Destroying session in ${this._guildId} as associated Thread got obsolete.`});
            this.destroy();
        });  // linked thread archived or deleted
        this.on(`voiceDisconnect-${this._guildId}`, async () => {
            logger.verbose({ topic: 'conversation', message: `Destroying session in ${this._guildId} as disconnected from voice channel.`});
            await this.destroy(true);
            await this.setOrigin(':cry:');
        });  // disconnected from voice channel

        // register timeout on voice channel inactive (when enabled)
        const inactiveTimeout = this._config.general.inactiveTimeout ?? 0;
        if (inactiveTimeout > 0)
            this._timer = setTimeout(onVoiceInactive, inactiveTimeout * 60000, this._guildId);

        // fetch message object from origin interaction
        this._origin = await this._originInteraction.fetchReply();

        // create new thread from origin interaction
        this._thread = await thread.create(this._origin, threadOptions);

        // create new Text-to-Speech synthesizer
        const options: IRequestBuilderOptions = {
            gender: this._config.tts.gender,
            locale: this._locale,
            speed: this._config.tts.speed,
            volume: this._config.tts.volume
        };
        this._tts = await TextToSpeech.create(options);

        // alter user that conversation session is started
        const epoch = Math.floor(Date.now() / 1000);  // unix epoch of current time
        await this._originInteraction.editReply(`${this._channel} :ballot_box_with_check: <t:${epoch}:R>`);  // swap origin to Message object

        // mark conversation as started
        this._started = true;
    }

    /** Tells if current conversation is destroyed. */
    get destroyed(): boolean { return this._destroyed; }

    /**
     * Destroy current conversation.
     * @param quiet If true, origin message will not be updated.
     * @throws {@link ReferenceError} when conversation not created for current guild.
     */
    async destroy(quiet: Boolean = false): Promise<VoiceBasedChannel> {
        // unregister conversation event
        this.removeAllListeners(`message-${this._guildId}`);  // new message on thread
        this.removeAllListeners(`threadObsolete-${this._guildId}`);  // linked thread archived or deleted
        this.removeAllListeners(`voiceDisconnect-${this._guildId}`);  // disconnected from voice channel
        
        try {
            // destroy current thread
            if (this._thread && await thread.validate(this._thread)) await thread.destroy(this._thread);

            // leave voice channel in current guild
            if (voice.isConnected(this._guildId)) voice.leave(this._guildId);

            // alert user that conversation session is destroyed
            if (!quiet) await this.setOrigin(':wave:')
        } finally {
            // unregister timeout on voice channel inactive
            clearTimeout(this._timer);

            // remove from conversation cache
            conversationCache.delete(this._guildId);

            // mark this conversation as destroyed
            this._destroyed = true;
        }
        return this._channel;
    }

    async reset() {
        // re-initialize the Text-to-Speech engine
        const options: IRequestBuilderOptions = {
            gender: this._config.tts.gender,
            locale: this._locale,
            speed: this._config.tts.speed,
            volume: this._config.tts.volume
        };
        this._tts = await TextToSpeech.create(options);

        // stop the current player
        voice.stop(this._guildId);
    }

    /** Text-to-Speech synthesizer of this conversation. */
    get TTS() {
        // throw error when tts object not found
        if (!this._tts) throw new Error(`TTS object not found.`);
        return this._tts;
    }

    /** Refresh inactivity timer.  */
    refresh(): void {
        if (this._timer) this._timer.refresh();
    }

    /**
     * Set origin message with specified content.
     * @param text - content to set.
     */
    async setOrigin(text: string) {
        // ignore if type of origin is not Message (conversation is not started yet)
        if (!this._origin) return;

        const epoch = Math.floor(Date.now() / 1000);  // unix epoch of current time
        await this._origin.edit(`${this._channel} ${text} <t:${epoch}:R>`);
    }
}