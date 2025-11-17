import {
    type CacheType,
    ChatInputCommandInteraction,
    EmbedBuilder,
    GuildMember,
    InteractionContextType, MessageFlags,
    PermissionsBitField,
    Role,
    SlashCommandBuilder,
    User,
    userMention
} from "discord.js";

export async function parseUsers(mentionable: GuildMember | User | Role | undefined, interaction: ChatInputCommandInteraction) : Promise<User[]> {
    let	users: User[] = []
    if (mentionable instanceof Role) {
        const roleMembers = (await interaction.guild?.roles.fetch(mentionable.id))!.members
        for (const roleMember of roleMembers) {
            users.push(roleMember[1].user);
        }
    } else if (mentionable instanceof GuildMember) {
        users.push(mentionable.user);
    } else if (mentionable instanceof User) {
        users.push(mentionable)
    }
    return users
}