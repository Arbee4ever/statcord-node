import {Events, GatewayIntentBits, MessageFlags} from "discord.js";
import {StatcordClient} from "./util/statcordClient.ts";
import {loadEvents} from "./util/loaders.ts";
import {registerEvents} from "./util/registerEvents.ts";
import api from "./api/v1.ts"
import {disconnect} from "./util/database.ts";
import assert from "node:assert";
import path from "node:path";
import {Status} from "./util/enums.ts";
import {readdir} from "node:fs/promises";
import readline from 'node:readline';
import fs from "node:fs";
import * as util from "node:util";
import {fileURLToPath} from 'url';
import {dirname} from 'path';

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
const log_file = fs.createWriteStream(`${__dirname}/logs/${new Date().toLocaleTimeString("de-DE", options).split(", ").join("-")}.log`, {flags: 'w'});
const log_stdout = process.stdout;

console.log = async function (d) {
    log_file.write(util.format.apply(null, arguments) + '\n');
    log_stdout.write(util.format.apply(null, arguments) + '\n');
    /*for (const ws of activeConnections) {
        ws.send(util.format.apply(null, arguments));
    }*/
}
console.error = console.log;
console.info = console.log
console.warn = console.log;
console.debug = console.log;
console.trace = console.log;

const BOT_ID = process.env.BOT_ID ?? "";
export const config = {
    debug: false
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
}, process.env.DATABASE_URL ?? "");


if (process.argv.includes("--debug")) config.debug = true;
await loadCommands();

async function loadCommands() {
    assert(import.meta.dirname != undefined);
    let foldersPath = path.join(import.meta.dirname, "commands");
    let files = await readdir(foldersPath, {recursive: true});
    files = files.filter(file => file.endsWith(".ts"));
    for (const file of files) {
        const filePath = path.join(foldersPath, file);
        //delete require.cache[require.resolve(filePath)];
        const command = await import(filePath);
        if (command.status !== Status.ACTIVE) {
            console.info(`[INFO] ${config.debug ? "Debugging" : "Inactive"} command: ${file}`);
        }
        if ("data" in command && "execute" in command) {
            client.commands.set(command.data.name, command);
        } else {
            console.warn(`[WARNING] The command at ${file} is missing required ` + ("data" in command ? "" : "data") + ("execute" in command ? "" : "execute"));
        }
    }
}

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

client.once(Events.ClientReady, async (readyClient) => {
    console.log(`Ready! Logged in as ${readyClient.user.tag}`);
    await startTerminalCommandListener()
});

client.on(Events.InteractionCreate, async (interaction) => {
    if (interaction.isChatInputCommand() || interaction.isAutocomplete() || interaction.isContextMenuCommand()) {
        const statcordClient = interaction.client as StatcordClient;
        if (statcordClient.commands.has(interaction.commandName)) {
            let command = statcordClient.commands.get(interaction.commandName)!
            if (command.status !== Status.ACTIVE && !config.debug) {
                return await disabledCommand(interaction);
            }
            if (interaction.isChatInputCommand() || interaction.isContextMenuCommand()) {
                await command.execute(interaction);
            } else if (interaction.isAutocomplete()) {
                await command.autocomplete(interaction);
            }
        }
    }
});

const events = await loadEvents(new URL("events/", import.meta.url));
registerEvents(events, client);

await client.login(process.env.DISCORD_TOKEN)

process.on("SIGINT", async () => await quit());

async function quit() {
    await disconnect()
    await client.destroy();
    api.stop()
    console.log("Logging out...")
    process.exit()
}

async function disabledCommand(interaction: any) {
    return (await interaction.reply({
        content: ":warning: This Command is currently not active!",
        flags: MessageFlags.Ephemeral
    }));
}

async function startTerminalCommandListener() {
    const rl = readline.createInterface({
        input: process.stdin
    })

    rl.on('line', async (line) => {
        const trimmedLine = line.trim();
        if (trimmedLine.length === 0) return;

        const parts = trimmedLine.split(/ +/);
        const command = (parts.shift() ?? "").toLowerCase();
        await handleCommand(command, parts);
    });
}

async function handleCommand(command: string, args: string[]) {
    switch (command) {
        case "reload":
            await loadCommands()
            break
        case "exit":
            await quit()
            break
        default:
            console.log(`Unknown command: ${command}`);
    }
}