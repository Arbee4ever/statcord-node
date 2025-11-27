import {Events, MessageFlags, type Interaction} from "discord.js";
import type {StatcordClient} from "../util/statcordClient.ts";
import {Status} from "../util/enums.ts";
import type {Event} from "./index.ts";

export default {
    name: Events.InteractionCreate,
    async execute(interaction) {
        if (interaction.user.bot) return;
        if (interaction.user.system) return;
        if (interaction.guildId == null) return;
        await on(interaction);
    },
} satisfies Event<Events.InteractionCreate>;

async function on(interaction: Interaction) {
    if (interaction.isChatInputCommand() || interaction.isAutocomplete() || interaction.isContextMenuCommand()) {
        const statcordClient = interaction.client as StatcordClient;
        if (statcordClient.commands.has(interaction.commandName)) {
            let command = statcordClient.commands.get(interaction.commandName)!
            if (command.status !== Status.ACTIVE && !statcordClient.config.debug) {
                return await disabledCommand(interaction);
            }
            if (interaction.isChatInputCommand() || interaction.isContextMenuCommand()) {
                await command.execute(interaction);
            } else if (interaction.isAutocomplete()) {
                await command.autocomplete(interaction);
            }
        }
    }
}

async function disabledCommand(interaction: any) {
    return (await interaction.reply({
        content: ":warning: This Command is currently not active!",
        flags: MessageFlags.Ephemeral
    }));
}