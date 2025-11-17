import {
	ChatInputCommandInteraction,
	EmbedBuilder,
	GuildMember,
	InteractionContextType, MessageFlags,
	PermissionsBitField,
	Role,
	SlashCommandBuilder,
	User,
	userMention
} from "discord.js";
import {Status} from "../../util/enums.ts";
import {sql} from "../../util/database.ts";
import {parseUsers} from "../../util/parser.ts";

export let status: string = Status.ACTIVE;

export function setStatus(newStatus: string) {
	status = newStatus;
	return status;
}

export const data = new SlashCommandBuilder()
	.setName("resetdata")
	.setDescription("Reset all data back to 0. IMPOSSIBLE TO UNDO AFTER!")
	.setContexts(InteractionContextType.Guild)
	.addMentionableOption(option => option.setName("users").setDescription("Role or User to reset data of"))

export async function execute(interaction: ChatInputCommandInteraction<"cached">) {
	const embed = new EmbedBuilder()
		.setColor("#6f58ac")
	if (!interaction.member!.permissions.has(PermissionsBitField.Flags.Administrator)) {
		embed.setDescription("Sorry, but you need the Administrator Permission to reset data.")
		await interaction.reply({embeds: [embed], flags: "Ephemeral"})
		return;
	}
	await interaction.deferReply({ flags: MessageFlags.Ephemeral })

	const mentionable = interaction.options.getMentionable("users") as GuildMember | User | Role | undefined;
	let	users: User[] = await parseUsers(mentionable, interaction)
	if (users.length == 0) {
		await sql`delete
                from guilds
                where id = ${interaction.guild.id}`
		embed.setDescription("Deleted data for everyone")
		await interaction.editReply({embeds: [embed]})
		return;
	}

	for (const user of users) {
		if (user.bot) {
			embed.setDescription((embed.data.description ?? "") + "\nUser is a bot and has no Score.")
			return;
		}

		const data = await sql`delete
              from users_guilds
              where id = ${user.id}
                and guild_id = ${interaction.guild.id}
                returning *`
		if (data[0] != undefined) {
			embed.setDescription((embed.data.description ?? "") + "\nDeleted data for " + userMention(user.id))
		}
	}
	if (embed.data.description == null) {
		embed.setDescription("Deleted no data!")
	}
	await interaction.editReply({embeds: [embed]})
}