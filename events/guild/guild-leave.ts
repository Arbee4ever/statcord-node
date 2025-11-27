import {Events} from "discord.js";
import type {StatcordClient} from "../../util/statcordClient.ts";
import type {Event} from "../index.ts";
import {deleteGuild} from "../../util/database.ts";

export default {
    name: Events.GuildDelete,
    async execute(guild) {
        /*
        MDC.put("guild.id", event.getGuild().getId());
         */
        await deleteGuild(guild);
        const client = guild.client as StatcordClient;
        client.users.fetch("391979592883372042").then(async user => await user.send(`Left Server: ${guild.name} (ID: ${guild.id}) Membercount: ${guild.memberCount}`))
        const guilds = client.guilds.cache;
        client.user?.setActivity(`Watching ${guilds.size} servers!`);
        await client.updateTopGG();
    },
} satisfies Event<Events.GuildDelete>;