import { Guild } from 'discord.js';
import { IGuildConfigItem } from './def/IGuildConfigItem';
import { GuildConfigDefaults } from './def/GuildConfigDefaults';

// cache for saving overrides data
const overridesCache: Map<string, GuildConfig> = new Map();

// create initial configration
const createConfig = (): IGuildConfigItem => ({ general: {}, behavior: {}, tts: {} })

// parse config item from specified key
function parse(item: IGuildConfigItem, key: string) {
    try {
        return key.split('.').reduce((k: any, v) => k[v as keyof typeof key], item);
    } catch(err) {
        return undefined;
    }
}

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
     * Verify if provided key is valid.
     * @param key key of the {@link IGuildConfigItem}.
     * @returns true if key is valid.
     */
    private verify(key: string): boolean {
        // set current scope to root object
        let current: unknown = GuildConfigDefaults();

        for (const k of key.split('.')) {
            // check if current scope is object
            if (current == null || typeof current !== 'object') return false;
            // check if current object is valid
            if (!Object.hasOwn(current, k)) return false;
            // move one scope down
            current = (current as Record<string, unknown>)[k];
        }

        // reject when target path is not field
        // use `snapshot()` for bulk retrival. yes, blame me - it's out of my skill :(
        if (typeof current === 'object') return false;
        return true;
    }

    /**
     * Get {@link GuildConfig} for specified {@link Guild}.  
     * @param _guildId id of the {@link Guild}.
     * @returns current {@link GuildConfig} or newly created one if not exists.
     */
    static for(_guildId: string): GuildConfig {
        // get configuration manager from cache
        let config = overridesCache.get(_guildId);
        
        // create new configuration manager if not exists
        if (!config) {
            config = new GuildConfig(_guildId);
            overridesCache.set(_guildId, config);
        }

        return config;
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
    get(key: string) {
        // check if provided key is valid
        if (!this.verify(key)) return;

        // get value from specified key
        return parse(this._override, key) ?? parse(GuildConfigDefaults(), key);
    }
    
    /**
     * Get overriden value of the specified key.
     * @param key key of the {@link IGuildConfigItem}.
     * @returns overriden value or {@link undefined} if not set by guild.
     */
    getOverride(key: string) {
        // check if provided key is valid
        if (!this.verify(key)) return;

        // get overriden value from specified key
        return parse(this._override, key);
    }

    /**
     * Set overriden value of the specified key.
     * @param key key of the {@link IGuildConfigItem}.
     * @param value value of the {@link IGuildConfigItem}.
     */
    set(key: string, value: any) {
        // check if provided key is valid
        if (!this.verify(key)) return;

        // check if provided value is valid
        if (value == undefined || typeof value === 'object')
            throw new TypeError('Value with invalid type provided.');

        //TODO: generate missing parents if needed
        // split nested object key into parent and last part
        const [parentKey, lastKey] = key.split(/\.(?!.*\.)/);

        // retieve parent object of last key
        let obj = parentKey.split('.').reduce((k: any, v) => k[v as keyof typeof parentKey], this._override);
        
        // set value of specified key
        obj[lastKey] = value;
    }

    /**
     * Remove override for the specified key.
     * @param key key of the {@link IGuildConfigItem}.
     */
    remove(key: string) {
        // check if provided key is valid
        if (!this.verify(key)) return;
        
        // split nested object key into parent and last part
        const [parentKey, lastKey] = key.split(/\.(?!.*\.)/);

        // retieve parent object of last key
        let obj = parentKey.split('.').reduce((k: any, v) => k[v as keyof typeof parentKey], this._override);
        
        // set value of specified key
        delete obj[lastKey];
    }

    /**
     * Reset override for current guild.
     */
    reset() {
        this._override = createConfig();
    }
}