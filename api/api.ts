import {getGuilds, getMutualGuilds, getUserGuildValue} from "../util/database.ts";
import {client} from "../index.ts";
import {PermissionsBitField} from "discord.js";

const port = 8080;
export const app = Bun.serve({
	port: port,
	routes: {
		"/": {
			GET: async (req, res) => {
				console.log("test");
				const values = await getUserGuildValue("1013452464441266237", "391979592883372042", "texthistory")
				console.log("values", JSON.stringify(values));
				return new Response(JSON.stringify(values))
			}
		},
		"/guilds": {
			OPTIONS: async (req, res) => {
				return new Response("Departed", {
					headers: {
						"Access-Control-Allow-Origin": "*",
						"Access-Control-Allow-Headers": "*"
					}
				});
			},
			GET: async (req, res) => {
				if (req.headers.has("user") || new URL(req.url).searchParams.has("user")) {
					let user = req.headers.get("user")
					let userId = null;
					if (user == null) {
						userId = new URL(req.url).searchParams.get("user")
					} else {
						userId = await JSON.parse(user).id
					}
					let mutualGuildsValues = await getMutualGuilds(userId)
					let guildsValues = await getGuilds();
					let mutualGuilds: any[] = [];
					for (const value of mutualGuildsValues) {
						const guildRaw = await client.guilds.fetch(value.guild_id)
						const user = await guildRaw.members.fetch(userId)
						const guild = JSON.parse(JSON.stringify(guildRaw))
						mutualGuilds.push({...guild, moderator: user.permissions.has(PermissionsBitField.Flags.ManageGuild)})
					}
					let respObj = {mutual_guilds: mutualGuilds, other_guilds: guildsValues}
					return new Response(JSON.stringify(respObj), {
						headers: {
							"Access-Control-Allow-Origin": "*",
						}
					});
				}
				let values = await getGuilds()
				let respObj = {other_guilds: values}
				return new Response(JSON.stringify(respObj), {
					headers: {
						"Access-Control-Allow-Origin": "*",
					}
				});
			}
		}
	},
	fetch(req) {
		return new Response("Not Found", {status: 404});
	},
});
if (app.address) {
	console.log(`API listening on port ${port}`)
}
