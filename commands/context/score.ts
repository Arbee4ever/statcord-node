import {
	ApplicationCommandType,
	ContextMenuCommandBuilder,
	type ContextMenuCommandInteraction,
	EmbedBuilder,
	GuildMember,
	InteractionContextType, MessageFlags,
	User,
	userMention
} from "discord.js";
import {Status} from "../../util/enums.ts";
import {getGuildValue, getUserGuildValue} from "../../util/database.ts";
import {StatcordClient} from "../../util/statcordClient.ts";

export let status = Status.ACTIVE;

export function setStatus(newStatus: Status) {
	status = newStatus;
	return status;
}

export const data = new ContextMenuCommandBuilder()
	.setName("Get User Score")
	.setType(ApplicationCommandType.User)
	.setContexts(InteractionContextType.Guild)

export async function execute(interaction: ContextMenuCommandInteraction) {
	let user: User | GuildMember = interaction.user
	if (user.bot) {
		const embed = new EmbedBuilder().setDescription("User is a bot and has no score.").setColor("#6f58ac");
		await interaction.reply({embeds: [embed]})
		return;
	}

	const currentScores = await getUserGuildValue(interaction.guild!.id, user.id, "textmessages", "voiceseconds")
	const currentConfig = await getGuildValue(interaction.guild!.id, "msgsperpoint", "secondsperpoint")

	const textScore = Math.round(currentScores.textmessages / currentConfig.msgsperpoint)
	const voiceScore = Math.round(currentScores.voiceseconds / currentConfig.secondsperpoint)
	const score = textScore + voiceScore

	const hours = currentScores.voiceseconds / 3600 != 0 ? Math.round(currentScores.voiceseconds / 3600) + "h" : null
	const minutes = currentScores.voiceseconds % 3600 / 60 != 0 ? Math.round(currentScores.voiceseconds % 3600 / 60) + "m" : null
	const seconds = currentScores.voiceseconds % 60 != 0 ? currentScores.voiceseconds % 60 + "s" : null
	const durationString = [hours, minutes, seconds].filter(Boolean).join(":")

	const embed = new EmbedBuilder()
		.setDescription(userMention(user.id) + "'s current Score is: **" + score + "** (**" + textScore + "** text, **" + durationString + "** VC).")
		.setColor("#6f58ac")
	await interaction.reply({embeds: [embed], flags: MessageFlags.Ephemeral})
}