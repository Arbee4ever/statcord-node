import {getGuild, getGuilds, getMutualGuilds, sql} from "../util/database.ts";
import {client} from "../index.ts";
import {ChannelType, PermissionsBitField} from "discord.js";
import type {FastifyHttpOptions, FastifyInstance, FastifyRequest} from "fastify";
import type {JSONObject} from "@fastify/swagger";

export async function guilds(fastify: FastifyInstance, options: FastifyHttpOptions<any>) {
    fastify
        .get("/", async (req, reply) => {
            let user: string | { id: string } = req.getDecorator("user")
            if (user == null) {
                reply.status(401).send("401 Unauthorized")
                return;
            }
            if (user != "Bot" && typeof user != "string") {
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
        .register(function (fastify, _) {
                fastify
                    .addHook("preHandler", async (req: FastifyRequest<{ Params: { id: string } }>, reply) => {
                        let user: string | { id: string } = req.getDecorator("user")
                        if (user == null) {
                            reply.status(401).send("401 Unauthorized")
                            return;
                        }
                        if (user != "Bot" && typeof user != "string") {
                            const {id} = req.params;
                            console.log("id", id);
                            if (id == null) reply.status(400).send("400 Bad Request")
                            const guild = await client.guilds.fetch(id)
                            const guildUser = await guild.members.fetch(user.id)
                            if (!guildUser.permissions.has(PermissionsBitField.Flags.ManageGuild)) {
                                reply.status(401).send("401 Unauthorized")
                            }
                        }
                    })
                    .get("/", {
                        schema: {
                            params: {
                                type: "object",
                                properties: {id: {type: "string"}}
                            }
                        }
                    }, async (req: FastifyRequest<{ Params: { id: string } }>, reply) => {
                        const {id} = req.params;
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
                        const membersArr = membersData.map((member) => member.id);
                        let membersRaw;
                        if(guild.members.cache.hasAll(...membersArr)) {
                            membersRaw = guild.members.cache.filter((member) => membersArr.includes(member.id))
                        } else {
                            membersRaw = await guild.members.fetch(...membersData.map((member) => member.id))
                        }
                        let members = membersData.map((member) => {
                            const memberRaw = membersRaw.get(member.id);
                            return {
                                name: memberRaw!.user.displayName,
                                avatar: memberRaw!.user.avatar,
                                ...member
                            }
                        })
                        const channels = await guild.channels.fetch()
                        return {
                            guild: {
                                name: guild.name,
                                id: guild.id,
                                banner: guild.banner,
                                splash: guild.splash,
                                vanity: guild.vanityURLCode,
                                description: guild.description,
                                membercount: guild.memberCount,
                                textcount: channels.filter(
                                    (channel) => channel!.type === ChannelType.GuildText
                                ).size,
                                voicecount: channels.filter(
                                    (channel) => channel!.type === ChannelType.GuildVoice
                                ).size,
                                rolecount: (await guild.roles.fetch()).size
                            },
                            members: members
                        };
                    })
                    .get("/config", async (req: FastifyRequest<{ Params: { id: string } }>, reply) => {
                        const {id} = req.params;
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
                    .register(function (fastify, _) {
                        fastify
                            .get("/", async (req: FastifyRequest<{ Params: { id: string, category: string } }>, reply) => {
                                const {id, category} = req.params;
                                const allowedCategories = ["values", "roles", "data", "errors"]
                                if (!allowedCategories.includes(category)) reply.status(400)

                                const values = await sql`
                                    SELECT *
                                    FROM ${sql(category)}
                                    WHERE id = ${id}
                                `
                                return values[0];
                            })
                            .patch('/', {
                                async handler(req: FastifyRequest<{
                                    Params: { id: string, category: string },
                                    Body: JSONObject
                                }>, reply) {
                                    const {id, category} = req.params;
                                    const allowedCategories = ["values", "roles", "data", "errors"]
                                    if (!allowedCategories.includes(category)) reply.status(400)

                                    const values = await sql`
                                        UPDATE ${sql(category)}
                                        SET ${sql(req.body)}
                                        WHERE id = ${id}
                                        RETURNING ${sql(category)}.*
                                    `
                                    delete values[0]!.id
                                    return values[0]
                                },
                                schema: {
                                    body: {
                                        type: 'object'
                                    }
                                }
                            })
                    }, {prefix: ":category"})
            }, {prefix: ":id"}
        )
}