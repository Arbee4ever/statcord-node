import {Activity, ActivityType, Events} from "discord.js";
import type {StatcordClient} from "../../util/statcordClient.ts";
import type {Event} from "../index.ts";
import {addUserGuild} from "../../util/database.ts";

export default {
    name: Events.GuildMemberAdd,
    async execute(member) {
        if (member.user.bot) return;
        if (member.guild.id == null) return;
        await addUserGuild(member.guild.id, member.user.id);
    },
} satisfies Event<Events.GuildMemberAdd>;