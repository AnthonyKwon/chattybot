import { ITTSConfig } from "../def/ITTSConfig";

export const TTSConfigDefaults: ITTSConfig = {
    version: 1,
    gender: 'neutral',
    pitch: 100,
    speed: 120,
    volume: 100,
    allowSSML: false,
    provider: 'GoogleCloud',
    providerOptions: {
        GoogleCloud: {
            preferredTypes: ['Standard']
        }
    }
}