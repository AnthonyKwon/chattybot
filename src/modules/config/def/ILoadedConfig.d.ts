import { IGeneralConfig } from "./IGeneralConfig";
import { ITTSConfig } from "./ITTSConfig";

interface IFilteredGeneralConfig extends Omit<IGeneralConfig, 'discord'> {
    discord: Omit<IGeneralConfig['discord'], 'token'>
}

export interface ILoadedConfig extends IFilteredGeneralConfig {
    tts: ITTSConfig
}