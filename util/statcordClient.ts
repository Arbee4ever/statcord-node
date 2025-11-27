import {Client, type ClientOptions, Collection} from "discord.js";
import postgres from "postgres";
import {Api} from "@top-gg/sdk";
import readline from "node:readline";
import {awardVoicePoints} from "../events/voice-state-update.ts";
import {disconnect} from "./database.ts";
import * as api from "../api/v1.ts";
import assert from "node:assert";
import path from "node:path";
import {readdir} from "node:fs/promises";
import {Status} from "./enums.ts";

export class StatcordClient extends Client {
	commands: Collection<string, any> = new Collection();
	database;
	config: { debug: boolean; };
	topgg = new Api(process.env.TOPGG_TOKEN ?? "");
	api = api;

	constructor(options: ClientOptions, connectionString: string, config: { debug: boolean; }) {
		super(options);
		this.database = postgres(connectionString)
		this.config = config;
	}

	override async login(token: string | undefined) {
		await api.start();
		return super.login(token);
	}

	async updateTopGG() {
		const stats = {serverCount: this.guilds.cache.size, shardCount: this.shard?.count || 0};
		const res = await this.topgg.postStats(stats).then((r) => {
			console.log(`Updated TopGG!`)
		}).catch(reason => {
			if (reason) {
				console.log(`TopGG Error: ${reason.message}`)
			} else {
				console.error(reason)
			}
		});
	}

	async startTerminalCommandListener() {
		const rl = readline.createInterface({
			input: process.stdin
		})

		rl.on('line', async (line) => {
			const trimmedLine = line.trim();
			if (trimmedLine.length === 0) return;

			const parts = trimmedLine.split(/ +/);
			const command = (parts.shift() ?? "").toLowerCase();
			await this.handleCommand(command, parts);
		});
	}

	async loadCommands() {
		assert(process.cwd() != undefined);
		let foldersPath = path.join(process.cwd(), "commands");
		let files = await readdir(foldersPath, {recursive: true});
		files = files.filter(file => file.endsWith(".ts"));
		for (const file of files) {
			const filePath = path.join(foldersPath, file);
			//delete require.cache[require.resolve(filePath)];
			const command = await import(filePath);
			if (command.status !== Status.ACTIVE) {
				console.info(`[INFO] ${this.config.debug ? "Debugging" : "Inactive"} command: ${file}`);
			}
			if ("data" in command && "execute" in command) {
				this.commands.set(command.data.name, command);
			} else {
				console.warn(`[WARNING] The command at ${file} is missing required ` + ("data" in command ? "" : "data") + ("execute" in command ? "" : "execute"));
			}
		}
	}

	async handleCommand(command: string, args: string[]) {
		switch (command) {
			case "reload":
				//await loadCommands()
				break
			case "exit":
				await this.destroy()
				break
			default:
				console.log(`Unknown command: ${command}`);
		}
	}

	override async destroy() {
		this.awardPoints()
		console.log("Logging out...")
		await disconnect()
		await super.destroy();
		await api.stop()
		console.log("Logged out")
		process.exit()
	}

	awardPoints() {
		this.guilds.cache.forEach(guild => {
			const voiceChannels = guild.channels.cache.filter(c => c.isVoiceBased());
			voiceChannels.forEach((channel) => {
				channel.members.forEach(async member => {
					if (member.user.bot) return;
					await awardVoicePoints(guild.id, member.id, new Date())
				})
			})
		})
	}
}