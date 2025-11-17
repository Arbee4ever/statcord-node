import {
	AttachmentBuilder,
	AutocompleteInteraction,
	ChatInputCommandInteraction,
	EmbedBuilder,
	GuildMember,
	InteractionContextType,
	MessageFlags,
	Role,
	roleMention,
	SlashCommandBuilder,
	User,
	userMention
} from "discord.js";
import {Status} from "../../util/enums.ts";
import {getUserGuildValue} from "../../util/database.ts";

let values = ["textmessages", "voiceseconds"]

export let status: string = Status.INACTIVE;

export function setStatus(newStatus: string) {
	status = newStatus;
	return status;
}

export const data = new SlashCommandBuilder()
	.setName("graph")
	.setDescription("Displays a Members Score over Time in a graph.")
	.addMentionableOption(option => option.setName("users").setDescription("Users to display graph of"))
	.addIntegerOption(option => option.setName("days").setDescription("Amount of days to display graph of"))
	.addStringOption(option => option.setName("filter").setDescription("Filter for a specific Scoretype").setAutocomplete(true))
	.setContexts(InteractionContextType.Guild)

export async function execute(interaction: ChatInputCommandInteraction) {
	await interaction.deferReply({flags: MessageFlags.Ephemeral})
	const mentionable = interaction.options.getMentionable("users") as GuildMember | User | Role;
	const days = interaction.options.getInteger("days") ?? 30;
	const filter = interaction.options.getString("filter");
	const embed = new EmbedBuilder().setDescription(userMention(interaction.user.id)).setColor("#6f58ac");
	let users: User[] = []
	if (mentionable instanceof Role) {
		const roleMembers = (await interaction.guild?.roles.fetch(mentionable.id))!.members
		for (const roleMember of roleMembers) {
			users.push(roleMember[1].user);
		}
		embed.setDescription(roleMention(mentionable.id))
	} else if (mentionable instanceof GuildMember) {
		users.push(mentionable.user);
		embed.setDescription(userMention(mentionable.id))
	} else if (mentionable instanceof User) {
		users.push(mentionable)
		embed.setDescription(userMention(mentionable.id))
	} else {
		users.push(interaction.user)
	}

	const canvas = createCanvas(1000, 600)
	const context = canvas.getContext("2d");
	context.strokeStyle = "#000000"
	context.fillRect(0, 0, canvas.width, canvas.height);
	context.strokeStyle = "red"
	context.lineWidth = 5;
	context.fillStyle = "red"
	context.font = '50px "JetBrains Mono"'
	for (const user of users) {
		if (user.bot) continue;
		context.fillText(user.displayName, 0, canvas.height - 1)
		const avatar = await loadImage(user.avatarURL() ?? "https://cdn.discordapp.com/embed/avatars/0.png")
		context.save()
		context.ellipse(50, 50, 50, 50, 0, 0, Math.PI * 2)
		context.clip()
		context.drawImage(avatar, 0, 0, 100, 100)
		context.restore();
	}
	for (const user of users) {
		if (user.bot) continue;
		context.beginPath();
		const userData = await getUserGuildValue(interaction.guild!.id, user.id, "texthistory", "voicehistory")
		const currentHistory: number[] = userData!.texthistory.splice(userData!.texthistory.length - days, userData!.texthistory.length);
		let fullScore = currentHistory.reduce((acc, val) => {
			return acc + val
		}, 0);
		let currentScore = 0;
		context.lineTo(0, canvas.height)
		for (let i = 0; i <= currentHistory.length - 1; i++) {
			const dayScore = currentHistory[i] ?? 0
			currentScore += dayScore;
			const x = (i + 1) / currentHistory.length * canvas.width
			const y = canvas.height - (currentScore / fullScore * canvas.height)
			context.lineTo(x, y)
		}
		context.stroke()
	}

	const image = new AttachmentBuilder(await canvas.encode("png")).setName("graph.png")
	embed.setImage("attachment://" + image.name)
	await interaction.editReply({embeds: [embed], files: [image]})
	await interaction.editReply({embeds: [embed]})
}

export async function autocomplete(interaction: AutocompleteInteraction) {
	const focusedValue = interaction.options.getFocused(true);
	let options: any[] = []
	if (focusedValue.name == "filter") {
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