import postgres from "postgres";
import type {Guild, Snowflake} from "discord.js";

const connectionString = process.env.DATABASE_URL ?? "";
export const sql = postgres(connectionString);

export async function disconnect() {
    await sql.end()
}

export async function getGuild(guildId: Snowflake) {
    return JSON.parse(JSON.stringify(await sql`
        select *
        from guilds
        where id = ${guildId}
    `));
}

export async function getGuilds() {
    return JSON.parse(JSON.stringify(await sql`
        select *
        from guilds
    `));
}

export async function createGuild(guild: Guild) {
    return await sql`
        insert into guilds(id)
        values (${guild.id})
    `
}

export async function deleteGuild(guild: Guild) {
    return await sql`
        delete
        from guilds
        where id = ${guild.id}
    `
}

export async function getMutualGuilds(userId: Snowflake) {
    return JSON.parse(JSON.stringify(await sql`
        select *
        from users_guilds
        where id = ${userId};
    `))
}

export async function getGuildValue(guildId: Snowflake, ...values: [string, ...string[]]): Promise<Record<string, any> | undefined> {
    const data = await sql`
        select ${sql(values)}
        from guilds
        where id = ${guildId}
    `
    if (values.length === 1) {
        return data[0]![values[0]];
    }
    return data[0];
}

export async function setGuildValue(guildId: Snowflake, values: { [key: string]: any }) {
    return await sql`
        update guilds
        set ${sql(values, Object.keys(values))}
        where id = ${guildId}
    `
}

export async function getUserGuildValue(guildId: Snowflake, userId: Snowflake, ...values: string[]): Promise<Record<string, any> | undefined> {
    const data = await sql`
        select ${sql(values)}
        from users_guilds
        where id = ${userId}
          and guild_id = ${guildId}
    `
    return data[0];
}

export async function setUserGuildValue(guildId: Snowflake, userId: Snowflake, values: { [key: string]: any }) {
    return await sql`
        update users_guilds
        set ${sql(values, Object.keys(values))}
        where id = ${userId}
          and guild_id = ${guildId}
    `
}

export async function addUserGuild(guildId: Snowflake, userId: Snowflake) {
    return await sql`
        insert into users_guilds(id, guild_id)
        values (${userId}, ${guildId})
    `
}

export async function deleteUserGuild(guildId: Snowflake, userId: Snowflake) {
    return await sql`
        delete
        from users_guilds
        where id = ${userId}
          and guild_id = ${guildId}
    `
}

export async function getUserValue(userId: Snowflake, ...values: string[]): Promise<Record<string, any> | undefined> {
    const data = await sql`
        select ${sql(values)}
        from users
        where id = ${userId}
    `
    return data[0];
}

export async function setUserValue(userId: Snowflake, values: { [key: string]: any }) {
    return await sql`
        update users
        set ${sql(values, Object.keys(values))}
        where id = ${userId}
    `
}
