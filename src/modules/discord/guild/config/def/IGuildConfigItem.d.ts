import { IGuildBehaviorConfigItem } from "./IGuildBehaviorConfigItem"
import { IGuildGeneralConfigItem } from "./IGuildGeneralConfigItem"
import { IGuildTTSConfigItem } from "./IGuildTTSConfigItem"

export interface IGuildConfigItem {
    general: IGuildGeneralConfigItem,
    behavior: IGuildBehaviorConfigItem,
    tts: IGuildTTSConfigItem
}