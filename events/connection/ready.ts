import {Events} from "discord.js";
import type {Event} from "../index.ts";
import {setUserGuildValue} from "../../util/database.ts";
import type {StatcordClient} from "../../util/statcordClient.ts";

export default {
    name: Events.ClientReady,
    async execute(client) {
        console.log(`Ready! Logged in as ${client.user.tag}`);
        await (client as StatcordClient).startTerminalCommandListener()

        const guilds = client.guilds.cache;
        for (const guild of guilds.values()) {
            const voiceChannels = guild.channels.cache.filter(c => c.isVoiceBased());
            for(const voiceChannel of voiceChannels.values()) {
                const members = voiceChannel.members;
                for (const member of members.values()) {
                    if (member.user.bot) continue;
                    await setUserGuildValue(guild.id, member.id, {voicestart: new Date()})
                }
            }
        }
        client.user?.setActivity(`Watching ${guilds.size} servers!`);
        await (client as StatcordClient).updateTopGG();
    },
    once: true
} satisfies Event<Events.ClientReady>;