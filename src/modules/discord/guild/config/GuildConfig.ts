import { Guild } from 'discord.js';
import { IGuildConfigItem } from './def/IGuildConfig';
import { GuildConfigDefaults } from './def/GuildConfigDefaults';

// cache for saving overrides data
const overridesCache: Map<string, GuildConfig> = new Map();

// create initial configration
const createConfig = (): IGuildConfigItem => ({ general: {}, behavior: {}, tts: {} })

/**
 * Manages guild-level bot configuration overrides.
 */
export class GuildConfig {
    private _guildId: string;
    private _override: IGuildConfigItem = createConfig();

    /**
     * @private
     * Create new {@link GuildConfig} instance.
     * @param _guildId id of the {@link Guild}.
     */
    private constructor(_guildId: string) {
        this._guildId = _guildId;
    }

    /**
     * @private
     * Resolve value of the specified key.
     * @param key key of the {@link IGuildConfigItem}.
     * @returns overriden value or default value if not set by guild.
     */
    private resolve(key: keyof IGuildConfigItem) {
        return this._override[key] ?? GuildConfigDefaults()[key];
    }

    /**
     * Get {@link GuildConfig} for specified {@link Guild}.  
     * @param _guildId id of the {@link Guild}.
     * @returns current {@link GuildConfig} or newly created one if not exists.
     */
    static for(_guildId: string): GuildConfig {
        return overridesCache.getOrInsertComputed(_guildId, _ => new GuildConfig(_guildId));
    }

    /**
     * Create snapshot of the current guild configuration.
     * @returns snapshot of current configuration.
     */
    snapshot(): IGuildConfigItem {
        return {
            general: {
                ...GuildConfigDefaults().general,
                ...this._override.general
            },
            behavior: {
                ...GuildConfigDefaults().behavior,
                ...this._override.behavior
            },
            tts: {
                ...GuildConfigDefaults().tts,
                ...this._override.tts
            }
        }
    }

    /**
     * Get value of the specified key.
     * @param key key of the {@link IGuildConfigItem}.
     * @returns overriden value or default value if not set by guild.
     */
    get(key: keyof IGuildConfigItem) {
        return this.resolve(key);
    }
    
    /**
     * Get overriden value of the specified key.
     * @param key key of the {@link IGuildConfigItem}.
     * @returns overriden value or {@link undefined} if not set by guild.
     */
    getOverride(key: keyof IGuildConfigItem) {
        return this._override[key];
    }

    /**
     * Set overriden value of the specified key.
     * @param key key of the {@link IGuildConfigItem}.
     * @param value value of the {@link IGuildConfigItem}.
     */
    set(key: keyof IGuildConfigItem, value: any) {
        this._override[key] = value;
    }

    /**
     * Remove override for the specified key.
     * @param key key of the {@link IGuildConfigItem}.
     */
    remove(key: keyof IGuildConfigItem) {
        delete this._override[key];
    }

    /**
     * Reset override for current guild.
     */
    reset() {
        overridesCache.delete(this._guildId);
    }
}