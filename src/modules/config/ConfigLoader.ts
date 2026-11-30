import { readFileSync } from 'fs';
import { join, resolve } from 'path';
import { IGeneralConfig } from "./def/IGeneralConfig";
import { ITTSConfig } from "./def/ITTSConfig";
import { GeneralConfigDefaults } from './defaults/GeneralConfigDefaults';
import { TTSConfigDefaults } from './defaults/TTSConfigDefaults';
import { ILoadedConfig } from './def/ILoadedConfig';

function initialize(): ILoadedConfig {
    // path to config files
    const filePath = resolve(global.appRoot, 'configs');

    // open 'general.json' config file
    const generalConfig: IGeneralConfig = JSON.parse(readFileSync(join(filePath, 'general.json'), 'utf8'));
    const { token, ...discord } = generalConfig.discord;

    // open 'tts.json' config file
    const ttsConfig: ITTSConfig = JSON.parse(readFileSync(join(filePath, 'tts.json'), 'utf8'));

    // return the merged object
    return { ...GeneralConfigDefaults, ...generalConfig,
            discord: { ...GeneralConfigDefaults.discord, ...discord },
            tts: { ...TTSConfigDefaults, ...ttsConfig } };
}

export default initialize();