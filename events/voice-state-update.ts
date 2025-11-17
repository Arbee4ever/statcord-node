import {Events, Guild, GuildMember} from "discord.js";
import type {Event} from "./index.ts";
import {getUserGuildValue, setUserGuildValue} from "../util/database.ts";

export default {
	name: Events.VoiceStateUpdate,
	async execute(oldState, newState) {
		if (newState.member!.user.bot) return;
		const guildId = newState.guild.id
		const memberId = newState.id
		const timeNow = new Date();
		if (oldState.channelId == null && newState.channelId != null) {
			await setUserGuildValue(guildId, memberId, {"voicestart": timeNow})
		} else if (oldState.channelId != null && newState.channelId == null) {
			await awardVoicePoints(guildId, memberId, timeNow)
		}
	}
} satisfies Event<Events.VoiceStateUpdate>;

async function awardVoicePoints(guildId: string, memberId: string, timeNow: Date) {
	const currentData = await getUserGuildValue(guildId, memberId, "voiceseconds", "voicehistory", "voicestart")
	if(currentData.voicestart == null) {
		currentData.voicestart = new Date();
	}
	let startTime = new Date(currentData.voicestart);
	const zero = new Date(timeNow)
	zero.setHours(0, 0, 0, 0)
	let diff = timeNow.valueOf() - startTime.valueOf();
	const addScore = Math.floor(diff/1000);
	let newHistory: number[] = currentData.voicehistory;
	console.log("currentData", currentData);
	const currentData2 = await getUserGuildValue(guildId, memberId, "voiceseconds", "voicehistory", "voicestart")
	console.log("currentData2", currentData2);
	if (startTime < zero) {
		const voicestartZero = new Date(startTime).setHours(24, 0, 0, 0)
		const fullDay = 8.64e7
		const daysDiff = Math.floor((zero.valueOf() - voicestartZero.valueOf()) / fullDay)
		for (let i = 0; i < daysDiff; i++) {
			newHistory.push(Math.floor(fullDay / 1000))
			diff -= fullDay
		}
		const dayOne = voicestartZero - startTime.valueOf()
		newHistory.push(Math.floor(dayOne / 1000))
		diff -= dayOne
	}
	const last: number = newHistory.length > 0 ? newHistory.pop()! : 0;
	newHistory.push(last + Math.floor(diff/1000))

	await setUserGuildValue(guildId, memberId, {
		voiceseconds: BigInt(currentData.voiceseconds) + BigInt(addScore),
		voicehistory: newHistory,
		voicestart: null
	})
}