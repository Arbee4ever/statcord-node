import {Events, type Snowflake} from "discord.js";
import type {Event} from "./index.ts";
import {getGuildValue, getUserGuildValue, setUserGuildValue} from "../util/database.ts";
import {initializeUserGuild} from "../util/init.ts";
import type {StatcordClient} from "../util/statcordClient.ts";

export default {
	name: Events.MessageCreate,
	async execute(message) {
		if (message.author.bot) return;
		if (message.system) return;
		if (message.guildId == null) return;
		const timestamp = message.createdAt;
		await awardTextPoints(message.client as StatcordClient, message.guildId, message.author.id, timestamp, 1);
	},
} satisfies Event<Events.MessageCreate>;

async function awardTextPoints(client: StatcordClient, guildId: Snowflake, userId: Snowflake, timestamp: Date, amount: number, cooldown = true) {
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
	//TODO: check for day savings
	/*TODO: update on DB (prevent race conditions)
	*  Problem: Calling awardTextPoints concurrently (multiple messages rapidly or across multiple processes) may produce lost updates because you read-modify-write the same record without transaction/atomic increment.
	*  Suggestion: Use DB-side atomic increments or transactions. If using SQL, run an UPDATE with arithmetic (e.g., textmessages = textmessages + 1) and update history in a transaction, or use optimistic locking with a version field.*/
	if (!cooldown || timestamp.valueOf() - new Date(currentData.lastmsg).valueOf() > guildValue.cooldown) {
		const lastmsg = new Date(currentData.lastmsg);
		//TODO: replace with just getting year and day and substract
		const lastmsgZero = new Date(currentData.lastmsg).setHours(0, 0, 0, 0);
		const todayZero = new Date(timestamp).setHours(0, 0, 0, 0)
		const newHistory: number[] = currentData.texthistory;
		const fullDay = 8.64e7
		const daysDiff = Math.round((todayZero.valueOf() - lastmsgZero.valueOf()) / fullDay)
		for (let i = 0; i < daysDiff; i++) {
			newHistory.push(0)
		}

		let last = newHistory.pop() ?? 0;
		newHistory.push(last + amount)

		return await setUserGuildValue(guildId, userId, {
			textmessages: BigInt(currentData.textmessages) + BigInt(amount),
			texthistory: newHistory,
			lastmsg: cooldown ? timestamp : lastmsg
		});
	}
}