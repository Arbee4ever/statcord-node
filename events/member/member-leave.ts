import {Activity, ActivityType, Events} from "discord.js";
import type {StatcordClient} from "../../util/statcordClient.ts";
import type {Event} from "../index.ts";
import {deleteUserGuild, getGuildValue} from "../../util/database.ts";

export default {
    name: Events.GuildMemberRemove,
    async execute(member) {
        if (!await getGuildValue(member.guild.id, "deleteonleave")) return;
        if (member.user.bot) return;
        if (member.guild.id == null) return;
        await deleteUserGuild(member.guild.id, member.user.id);
    },
} satisfies Event<Events.GuildMemberRemove>;