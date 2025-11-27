import {
	ApplicationCommandType,
	AttachmentBuilder,
	ContextMenuCommandBuilder,
	type ContextMenuCommandInteraction,
	EmbedBuilder,
	InteractionContextType,
	MessageFlags,
	User,
	userMention
} from "discord.js";
import {Status} from "../../util/enums.ts";
import puppeteer from "puppeteer";
import fs from "node:fs";

export let status: string = Status.ACTIVE;

export function setStatus(newStatus: string) {
	status = newStatus;
	return status;
}

export const data = new ContextMenuCommandBuilder()
	.setName("Get User Graph")
	.setType(ApplicationCommandType.User)
	.setContexts(InteractionContextType.Guild)

export async function execute(interaction: ContextMenuCommandInteraction) {
	let user: User = interaction.user
	if (user.bot) {
		const embed = new EmbedBuilder().setDescription("User is a bot and has no score.").setColor("#6f58ac");
		await interaction.reply({embeds: [embed]})
		return;
	}
	await interaction.deferReply({flags: MessageFlags.Ephemeral})
	const embed = new EmbedBuilder().setDescription(userMention(user.id)).setColor("#6f58ac");

	const browser = await puppeteer.launch();
	try {
		const page = await browser.newPage()
		let html = fs.readFileSync("./resources/html/graph.html", "utf8")
		html = html.replace("{{avatar}}", user.avatarURL() ?? "https://cdn.discordapp.com/embed/avatars/0.png")
		html = html.replace("{{score}}", user.username)
		await page.setContent(html, {waitUntil: 'load'})
		await page.setViewport({width: 1280, height: 720});
		const screenshotBuffer = await page.screenshot()

		// @ts-ignore
		const file = new AttachmentBuilder(screenshotBuffer, {name: `graph_${interaction.id}.png`});

		embed.setImage("attachment://" + file.name)
		await interaction.editReply({embeds: [embed], files: [file]})
	} finally {
		if (browser) {
			await browser.close()
		}
	}
}