import {ChatInputCommandInteraction, SlashCommandBuilder, EmbedBuilder, fetchRecommendedShardCount } from "discord.js";
import {Status} from "../../util/enums.ts";

export let status: string = Status.ACTIVE;
export function setStatus(newStatus: string) {
	status = newStatus;
	return status;
}

export const data = new SlashCommandBuilder().setName("ping").setDescription("Retrieve the Bots ping");

export async function execute(interaction: ChatInputCommandInteraction) {
	const embed = new EmbedBuilder()
		.setDescription("Gateway Ping: **" + interaction.client.ws.ping + "**ms \n" +
		"API Ping: **" + 0 + "**ms")
		.setFooter({ text: "Shard: " + (interaction.guild?.shardId ?? "0") + "/" + "1" + " - Guilds: " + interaction.client.guilds.cache.size })
		.setColor("#6f58ac")
	await interaction.reply({embeds: [embed]});
}