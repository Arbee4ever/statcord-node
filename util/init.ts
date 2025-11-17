import {getUserGuildValue, getUserValue, sql} from "./database.ts";
import type {StatcordClient} from "./statcordClient.ts";

export async function initializeUserGuild(client: StatcordClient, userId: string, guildId: string) {
	if (await getUserValue(userId) == undefined) {
		await initializeUser(client, userId)
	}
	const data = await sql`insert into users_guilds(id, guild_id) VALUES (${userId}, ${guildId}) returning *`
	return data[0]!
}

export async function initializeUser(client: StatcordClient, userId: string) {
	const user = await client.users.fetch(userId)
	const data = await sql`insert into users(id, name) VALUES (${userId}, ${user.globalName}) returning *`
	return data[0]!
}