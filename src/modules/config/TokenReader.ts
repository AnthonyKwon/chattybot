import { readFileSync } from 'fs';
import { join, resolve } from 'path';

export function getDiscordToken(): string {
    // path to config files
    const filePath = resolve(global.appRoot, 'configs');

    // open 'general.json' config file
    return JSON.parse(readFileSync(join(filePath, 'general.json'), 'utf8')).discord.token;
}