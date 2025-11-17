import type {Guild, User} from "discord.js";

export class GraphBuilder {
	public readonly data: {user?: User, guild?: Guild, scores?: any};

	public constructor(data = {}) {
		this.data = {...data}
	}
}