import config from '../../../../config/ConfigLoader';
import { ConversationEndBehavior } from '../../../../conversation/EndBehavior';
import { IGuildConfigItem } from './IGuildConfigItem';

//
export const GuildConfigDefaults = (): IGuildConfigItem => ({
    general: {
        locale: config.defaultLocale,
        cooldown: config.cooldown,
        inactiveTimeout: config.inactiveTimeout
    },
    behavior: {
        allowSwitch: false,
        enableThread: true,
        fallbackChannel: undefined,
        endBehavior: ConversationEndBehavior.ArchiveAndLock,
        suppressed: false
    },
    tts: {
        gender: config.tts.gender,
        speed: config.tts.speed,
        volume: config.tts.volume,
        variant: config.tts.providerOptions?.GoogleCloud?.defaultVariant
    }
});