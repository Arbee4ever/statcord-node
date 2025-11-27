import {
	type AutocompleteInteraction,
	ChatInputCommandInteraction,
	type ContextMenuCommandInteraction,
	InteractionContextType,
	SlashCommandBuilder
} from "discord.js";
import {Status} from "./enums";

export class StatcordCommand {
	private _status: string = Status.ACTIVE;
	private _data: SlashCommandBuilder;
	private _execute: (interaction: ChatInputCommandInteraction) => Promise<void>;
	private _autocomplete: (interaction: AutocompleteInteraction) => Promise<void>;
	private _contextmenu: (interaction: ContextMenuCommandInteraction) => Promise<void>;

	constructor(status: Status, data: SlashCommandBuilder, execute: (interaction: ChatInputCommandInteraction) => Promise<void>, autocomplete: (interaction: AutocompleteInteraction) => Promise<void>, contextmenu: (interaction: ContextMenuCommandInteraction) => Promise<void>) {
		this._status = status;
		this._data = data;
		this._execute = execute;
		this._autocomplete = autocomplete;
		this._contextmenu = contextmenu;
	}

	get status(): string {
		return this._status;
	}

	setStatus(newStatus: string): string {
		this._status = newStatus;
		return this._status;
	}

	get data(): SlashCommandBuilder {
		return this._data;
	}

	setData(newData: SlashCommandBuilder): SlashCommandBuilder {
		this._data = newData;
		return this._data;
	}

	get execute(): (interaction: ChatInputCommandInteraction) => Promise<void> {
		return this._execute;
	}

	setExecute(newExecute: (interaction: ChatInputCommandInteraction) => Promise<void>) {
		this._execute = newExecute
		return this._execute;
	}

	get autocomplete(): (interaction: AutocompleteInteraction) => Promise<void> {
		return this._autocomplete;
	}

	setAutocomplete(newAutocomplete: (interaction: AutocompleteInteraction) => Promise<void>) {
		this._autocomplete = newAutocomplete
		return this._autocomplete;
	}

	get contextMenu(): (interaction: ContextMenuCommandInteraction) => Promise<void> {
		return this._contextmenu;
	}

	setContextMenu(newContextMenu: (interaction: ContextMenuCommandInteraction) => Promise<void>) {
		this._contextmenu = newContextMenu
		return this._contextmenu;
	}
}
