import {
	ChatInputCommandInteraction,
	EmbedBuilder,
	GuildMember,
	InteractionContextType,
	SlashCommandBuilder,
	User,
	userMention
} from "discord.js";
import {Status} from "../../util/enums.ts";
import {getGuildValue, getUserGuildValue} from "../../util/database.ts";

export let status: string = Status.ACTIVE;

export function setStatus(newStatus: string) {
	status = newStatus;
	return status;
}

export const data = new SlashCommandBuilder()
	.setName("score")
	.setDescription("Displays a Members current Score")
	.addUserOption(option => option.setName("user").setDescription("User to display score of"))
	.setContexts(InteractionContextType.Guild)

export async function execute(interaction: ChatInputCommandInteraction) {
	const mentionable = interaction.options.getUser("user", false) as GuildMember | User | null
	let user: User | GuildMember = interaction.user
	if (mentionable != null) {
		user = mentionable
	}

	const currentScores = await getUserGuildValue(interaction.guild!.id, user.id, "textmessages", "voiceseconds")
	if(currentScores == undefined) {
		await interaction.reply({content: "User has no score!", flags: "Ephemeral"})
		return;
	}
	const currentConfig = await getGuildValue(interaction.guild!.id, "msgsperpoint", "secondsperpoint")
	if(currentConfig == undefined) {
		await interaction.reply({content: "This guild has no config!", flags: "Ephemeral"})
		return;
	}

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
	await interaction.reply({embeds: [embed]})
}