import {
	ChatInputCommandInteraction,
	EmbedBuilder,
	InteractionContextType,
	SlashCommandBuilder,
	userMention
} from "discord.js";
import {Status} from "../../util/enums.ts";
import {getGuildValue, sql} from "../../util/database.ts";

export let status: string = Status.ACTIVE;

export function setStatus(newStatus: string) {
	status = newStatus;
	return status;
}

export const data = new SlashCommandBuilder()
	.setName("leaderboard")
	.setDescription("Displays the leaderboard for this guild.")
	.setContexts(InteractionContextType.Guild)

export async function execute(interaction: ChatInputCommandInteraction) {
	const currentConfig = await getGuildValue(interaction.guild!.id, "msgsperpoint", "secondsperpoint")
	if(currentConfig == undefined) {
		await interaction.reply({content: "This guild has no config!", flags: "Ephemeral"})
		return;
	}
	const currentScores = await sql`select * from users_guilds where guild_id = ${interaction.guild!.id} order by textmessages / ${currentConfig.msgsperpoint} + voiceseconds / ${currentConfig.secondsperpoint} desc limit 10`


	const embed = new EmbedBuilder()
		.setTitle("View full Leaderboard!")
		.setURL("https://statcord.arbeeco.de/leaderboards/" + interaction.guild!.id)
		.setColor("#6f58ac")
	for (let i = 0; i < currentScores.length; i++) {
		const score = currentScores[i]!
		const textScore = Math.round(score.textmessages / currentConfig.msgsperpoint)
		const voiceScore = Math.round(score.voiceseconds / currentConfig.secondsperpoint)
		const scoreTotal = textScore + voiceScore

		const hours = score.voiceseconds / 3600 != 0 ? Math.round(score.voiceseconds / 3600) + "h" : null
		const minutes = score.voiceseconds % 3600 / 60 != 0 ? Math.round(score.voiceseconds % 3600 / 60) + "m" : null
		const seconds = score.voiceseconds % 60 != 0 ? score.voiceseconds % 60 + "s" : null
		const durationString = [hours, minutes, seconds].filter(Boolean).join(":")

		embed.setDescription((embed.data.description ?? "") +  "\n" + i + ". " + userMention(score.id) + ": **" + scoreTotal + "** (**" + textScore  + "** text, **" + durationString + "** VC)")
	}


	await interaction.reply({embeds: [embed]})
}