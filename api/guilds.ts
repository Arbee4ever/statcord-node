import {Elysia, status, t} from 'elysia'
import {getGuild, getGuilds, getMutualGuilds, sql} from "../util/database.ts";
import {client} from "../index.ts";
import {ChannelType, PermissionsBitField} from "discord.js";

export const guilds = new Elysia({prefix: '/guilds'})
    .get("/", async ({user}) => {
        if (user != "Bot") {
            let mutualGuilds: any[] = await getMutualGuilds(user.id)
            let guilds = []
            for (const mutualGuild of mutualGuilds) {
                const guild = await client.guilds.fetch(mutualGuild.guild_id)
                const guildUser = await guild.members.fetch(user.id)
                guilds.push({
                    id: guild.id,
                    name: guild.name,
                    icon: guild.icon,
                    moderator: guildUser.permissions.has(PermissionsBitField.Flags.ManageGuild)
                })
            }
            return guilds
        } else {
            let values = await getGuilds()
            let guilds = [];
            for (const guild of values) {
                const guildRaw = await client.guilds.fetch(guild.id)
                guilds.push({
                    id: guildRaw.id,
                    name: guildRaw.name,
                    icon: guildRaw.icon,
                })
            }
            return guilds
        }
    })
    .group("/:id", {params: t.Object({id: t.String()})}, app =>
        app
            .resolve(async ({params: {id}, user}) => {
                if (user != "Bot") {
                    const guild = await client.guilds.fetch(id)
                    const guildUser = await guild.members.fetch(user.id)
                    if (!guildUser.permissions.has(PermissionsBitField.Flags.ManageGuild)) {
                        return status(401)
                    }
                }
            })
            .get("/", async ({params: {id}}) => {
                const values = await getGuild(id)
                const guild = await client.guilds.fetch(id)
                const membersData = await sql`
                    SELECT id,
                           (textmessages / ${values[0].msgsperpoint} + voiceseconds / ${values[0].secondsperpoint}) as score,
                           textmessages,
                           texthistory,
                           voiceseconds,
                           voicehistory,
                           lastmsg
                    FROM users_guilds
                    WHERE guild_id = ${id}
                    ORDER BY score DESC
                `
                const membersRaw = await guild.members.fetch({user: membersData.map((member) => member.id)})
                let members = membersData.map((member) => {
                    const memberRaw = membersRaw.get(member.id);
                    console.log("member", member);
                    return {
                        name: memberRaw!.user.displayName,
                        avatar: memberRaw!.user.avatar,
                        ...member
                    }
                })
                return {
                    guild: {
                        name: guild.name,
                        id: guild.id,
                        banner: guild.banner,
                        splash: guild.splash,
                        vanity: guild.vanityURLCode,
                        description: guild.description,
                        membercount: (await guild.members.fetch()).size,
                        textcount: (await guild.channels.fetch()).filter(
                            (channel) => channel!.type === ChannelType.GuildText
                        ).size,
                        voicecount: (await guild.channels.fetch()).filter(
                            (channel) => channel!.type === ChannelType.GuildVoice
                        ).size,
                        rolecount: (await guild.roles.fetch()).size
                    },
                    members: members
                };
            })
            .get("/config", async ({params: {id}}) => {
                const values = await sql`
                    SELECT *
                    FROM guilds
                    WHERE id = ${id}
                `
                return {
                    values: {
                        msgsperpoint: values[0]!.msgsperpoint,
                        vcsecondsperpoint: values[0]!.secondsperpoint,
                        cooldown: values[0]!.cooldown
                    },
                    roles: values[0]!.roles,
                    data: {
                        deleteonleave: values[0]!.deleteonleave
                    },
                    errors: values[0]!.errors
                };
            })
            .group("/:category", {params: t.Object({id: t.String(), category: t.String()})}, app =>
                app
                    .get("/", async ({params: {id, category}}) => {
                        const allowedCategories = ["values", "roles", "data", "errors"]
                        if (!allowedCategories.includes(category)) return status(400)

                        const values = await sql`
                            SELECT *
                            FROM ${sql(category)}
                            WHERE id = ${id}
                        `
                        return values[0];
                    })
                    .patch("/", async ({body, params: {id, category}}) => {
                        const allowedCategories = ["values", "roles", "data", "errors"]
                        if (!allowedCategories.includes(category)) return status(400)

                        const values = await sql`
                            UPDATE ${sql(category)}
                            SET ${sql(body)}
                            WHERE id = ${id}
                            RETURNING ${sql(category)}.*
                        `
                        delete values[0].id
                        return values[0]
                    }, {
                        body: t.Object({
                            errors: t.Optional(t.Object({}, {additionalProperties: true})),
                            roles: t.Optional(t.Object({}, {additionalProperties: true})),
                            deleteonleave: t.Optional(t.Boolean()),
                            msgsperpoint: t.Optional(t.String()),
                            vcsecondsperpoint: t.Optional(t.String()),
                            cooldown: t.Optional(t.String())
                        }, {minProperties: 1})
                    })
            )
    )