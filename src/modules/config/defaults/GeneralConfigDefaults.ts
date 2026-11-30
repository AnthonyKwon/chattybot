import { IFilteredGeneralConfig } from "../def/ILoadedConfig";

export const GeneralConfigDefaults: IFilteredGeneralConfig = {
    version: 1,
    discord: {
        inviteLink: '',
        archiveDuration: 60
    },
    defaultLocale: 'en-US',
    cooldown: 0,
    inactiveTimeout: 15
}