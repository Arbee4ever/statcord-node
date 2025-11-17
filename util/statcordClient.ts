import {Client, type ClientOptions, Collection} from "discord.js";
import postgres from "postgres";

export class StatcordClient extends Client {
	commands: Collection<string, any> = new Collection();
	database

	constructor(options: ClientOptions, connectionString: string) {
		super(options);
		this.database = postgres(connectionString)
	}
}