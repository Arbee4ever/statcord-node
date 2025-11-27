import {GatewayIntentBits} from "discord.js";
import {StatcordClient} from "./util/statcordClient.ts";
import {loadEvents} from "./util/loaders.ts";
import {registerEvents} from "./util/registerEvents.ts";
import fs from "node:fs";
import {fileURLToPath} from 'url';
import {dirname} from 'path';
import util from "node:util";

export const config = {
    debug: process.argv.includes("--debug")
}
export const client = new StatcordClient({
        intents: [
            GatewayIntentBits.Guilds,
            GatewayIntentBits.GuildVoiceStates,
            GatewayIntentBits.GuildMessages,
            GatewayIntentBits.GuildMembers,
            GatewayIntentBits.MessageContent,
            GatewayIntentBits.GuildPresences
        ]
    },
    process.env.DATABASE_URL ?? "",
    config
);
await client.loadCommands();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
if (!fs.existsSync(`${__dirname}/logs`)) {
    fs.mkdirSync(`${__dirname}/logs`)
}
let options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    formatMatcher: 'basic'
}
export const log_file = fs.createWriteStream(`${__dirname}/logs/${new Date().toLocaleTimeString("de-DE", options).split(", ").join("-")}.log`);
const log_stdout = process.stdout;

console.log = async function (...args) {
    log_file.write(util.format.apply(null, args) + '\n');
    log_stdout.write(util.format.apply(null, args) + '\n');
    if (client.api.fastify == undefined) return;
    for (const ws of client.api.fastify.websocketServer.clients) {
        ws.send(util.format.apply(null, args));
    }
}
console.error = console.log;
console.info = console.log
console.warn = console.log;
console.debug = console.log;
console.trace = console.log;

/*const rest = new REST().setToken(process.env.DISCORD_TOKEN!);
await rest.put(
    Routes.applicationCommands(BOT_ID), {
        body:
            client.commands.reduce((acc: any[], currentValue) => {
                acc.push(currentValue.data)
                return acc;
            }, [])
    },
);*/

const events = await loadEvents(new URL("events/", import.meta.url));
registerEvents(events, client);

await client.login(process.env.DISCORD_TOKEN)

process.on("SIGINT", async () => await client.destroy());
process.on("SIGTERM", async () => await client.destroy());

