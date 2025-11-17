import {
	AutocompleteInteraction,
	ChatInputCommandInteraction,
	EmbedBuilder,
	GuildMember,
	PermissionsBitField,
	Role,
	SlashCommandBuilder,
	User,
	MessageFlags,
	userMention, InteractionContextType
} from "discord.js";
import {Status} from "../../util/enums.ts";
import {getUserGuildValue, setUserGuildValue} from "../../util/database.ts";
import {parseUsers} from "../../util/parser.ts";

let values = ["textmessages", "voiceseconds"]

export let status: string = Status.ACTIVE;

export function setStatus(newStatus: string) {
	status = newStatus;
	return status;
}

export const data = new SlashCommandBuilder()
	.setName("add")
	.setDescription("Adds to a users score")
	.setDefaultMemberPermissions(PermissionsBitField.Flags.Administrator)
	.addMentionableOption(option => option.setName("users").setDescription("User to add score to").setRequired(true))
	.addStringOption(option => option.setName("values").setDescription("Score to add to").setRequired(true).setAutocomplete(true))
	.addIntegerOption(option => option.setName("amount").setDescription("Amount to add").setRequired(true))
	.setContexts(InteractionContextType.Guild)

export async function execute(interaction: ChatInputCommandInteraction) {
	await interaction.deferReply({ flags: MessageFlags.Ephemeral })
	const mentionable = interaction.options.getMentionable("users", true) as GuildMember | User | Role;
	const values = interaction.options.getString("values", true).replace(" ", "").split(",");
	const amount = BigInt(interaction.options.getInteger("amount", true));
	let users: User[] = await parseUsers(mentionable, interaction)
	let embeds = []
	for (const user of users) {
		if (user.bot) continue;
		const embed = new EmbedBuilder();
		embed.setDescription(userMention(user.id));
		const currVals = await getUserGuildValue(interaction.guild!.id, user.id, ...values)
		if(currVals == undefined) continue;
		const userValues = values.reduce((acc: { [key: string]: BigInt; }, value) => {
			acc[value] = BigInt(currVals[value]) + amount;
			embed.addFields({name: value, value: acc[value]!.toString()});
			return acc;
		}, {})
		embed.setColor("#6f58ac")
		embeds.push(embed);
		await setUserGuildValue(interaction.guild!.id, user.id, userValues)
	}
	await interaction.editReply({embeds: embeds})
}

export async function autocomplete(interaction: AutocompleteInteraction) {
	const focusedValue = interaction.options.getFocused(true);
	let options: any[] = []
	if (focusedValue.name == "values") {
		options = Array.from(values);
	}
	focusedValue.value = focusedValue.value.replace(" ", "");

	const filterArr = focusedValue.value.split(",");
	let filterVal = filterArr[filterArr.length - 1];
	if (filterArr.length != 0 && options.indexOf(filterVal) != -1) {
		filterVal = "";
		filterArr.push(filterVal);
	}

	let filtered = options.filter((option) => option.startsWith(filterVal)).slice(0, 25);
	filtered = filtered.reduce((acc, curr) => {
		const i = filterArr.indexOf(curr);
		if (i == -1) {
			acc.push(curr);
		}
		return acc;
	}, [])

	await interaction.respond(
		filtered.map(option => {
			filterArr.pop()
			filterArr.push(option)
			return {name: filterArr.join(", "), value: filterArr.join(",")}
			//TODO: add Statcord: prefix to valueNames when custom Integrations are available
			//return {name: "Statcord:" + filterArr.join(", Statcord:"), value: filterArr.join(", ")}
		})
	)
}