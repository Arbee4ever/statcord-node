import {Events, type Snowflake} from "discord.js";
import type {Event} from "./index.ts";
import {getGuildValue, getUserGuildValue, setUserGuildValue, sql} from "../util/database.ts";
import {initializeUserGuild} from "../util/init.ts";
import type {StatcordClient} from "../util/statcordClient.ts";

export default {
	name: Events.MessageCreate,
	async execute(message) {
		if (message.author.bot) return;
		if (message.system) return;
		if (message.guildId == null) return;
		const timestamp = message.createdAt;
		await awardTextPoints(message.client as StatcordClient, message.guildId, message.author.id, timestamp, 1n);
	},
} satisfies Event<Events.MessageCreate>;

async function awardTextPoints(client: StatcordClient, guildId: Snowflake, userId: Snowflake, timestamp: Date, amount: bigint, cooldown = true) {
	let currentData = await getUserGuildValue(guildId, userId, "textmessages", "texthistory", "lastmsg")
	if(currentData == undefined) {
		currentData = await initializeUserGuild(client, userId, guildId)
	}
	if(currentData.lastmsg == null) {
		currentData.lastmsg = timestamp;
		cooldown = false;
	}
	const guildValue = await getGuildValue(guildId, "cooldown")
	if(guildValue == undefined) {
		return;
	}
	if (!cooldown || timestamp.valueOf() - new Date(currentData.lastmsg).valueOf() > guildValue.cooldown) {
		const lastmsg = new Date(currentData.lastmsg);
		const lastmsgZero = new Date(currentData.lastmsg).setHours(0, 0, 0, 0);
		const zero = new Date(timestamp)
		zero.setHours(0, 0, 0, 0)
		const newHistory: number[] = currentData.texthistory;
		const fullDay = 8.64e7
		const daysDiff = Math.round((zero.valueOf() - lastmsgZero.valueOf()) / fullDay)
		for (let i = 0; i < daysDiff; i++) {
			newHistory.push(0)
		}

		let last = newHistory.pop() ?? 0;
		newHistory.push(last + Number(amount))

		return await setUserGuildValue(guildId, userId, {
			textmessages: BigInt(currentData.textmessages) + amount,
			texthistory: newHistory,
			lastmsg: cooldown ? timestamp : lastmsg
		});
	}
}