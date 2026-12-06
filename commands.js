
const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType
} = require("discord.js");

const P = PermissionFlagsBits;

const commands = [
  new SlashCommandBuilder()
    .setName("help").setDescription("Show all Redex commands"),

  new SlashCommandBuilder()
    .setName("ping").setDescription("Check bot latency"),

  new SlashCommandBuilder()
    .setName("serverinfo").setDescription("Show server information"),

  new SlashCommandBuilder()
    .setName("userinfo").setDescription("Show member information")
    .addUserOption(o => o.setName("user").setDescription("Member to inspect")),

  new SlashCommandBuilder()
    .setName("avatar").setDescription("Show a member's avatar")
    .addUserOption(o => o.setName("user").setDescription("Member")),

  new SlashCommandBuilder()
    .setName("botinfo").setDescription("Show bot information"),

  new SlashCommandBuilder()
    .setName("say").setDescription("Make Redex send a message")
    .addStringOption(o => o.setName("message").setDescription("Message").setRequired(true))
    .setDefaultMemberPermissions(P.ManageMessages),

  new SlashCommandBuilder()
    .setName("poll").setDescription("Create a poll")
    .addStringOption(o => o.setName("question").setDescription("Poll question").setRequired(true)),

  new SlashCommandBuilder()
    .setName("announce").setDescription("Send an announcement")
    .addStringOption(o => o.setName("message").setDescription("Announcement").setRequired(true))
    .setDefaultMemberPermissions(P.ManageGuild),

  new SlashCommandBuilder()
    .setName("embed").setDescription("Create an embed")
    .addStringOption(o => o.setName("title").setDescription("Embed title").setRequired(true))
    .addStringOption(o => o.setName("description").setDescription("Embed description").setRequired(true))
    .setDefaultMemberPermissions(P.ManageMessages),

  new SlashCommandBuilder()
    .setName("ban").setDescription("Ban a member")
    .addUserOption(o => o.setName("user").setDescription("Member to ban").setRequired(true))
    .addStringOption(o => o.setName("reason").setDescription("Reason"))
    .setDefaultMemberPermissions(P.BanMembers),

  new SlashCommandBuilder()
    .setName("unban").setDescription("Unban a user")
    .addStringOption(o => o.setName("userid").setDescription("Discord user ID").setRequired(true))
    .addStringOption(o => o.setName("reason").setDescription("Reason"))
    .setDefaultMemberPermissions(P.BanMembers),

  new SlashCommandBuilder()
    .setName("kick").setDescription("Kick a member")
    .addUserOption(o => o.setName("user").setDescription("Member").setRequired(true))
    .addStringOption(o => o.setName("reason").setDescription("Reason"))
    .setDefaultMemberPermissions(P.KickMembers),

  new SlashCommandBuilder()
    .setName("timeout").setDescription("Timeout a member")
    .addUserOption(o => o.setName("user").setDescription("Member").setRequired(true))
    .addIntegerOption(o => o.setName("minutes").setDescription("Duration in minutes").setRequired(true).setMinValue(1).setMaxValue(40320))
    .addStringOption(o => o.setName("reason").setDescription("Reason"))
    .setDefaultMemberPermissions(P.ModerateMembers),

  new SlashCommandBuilder()
    .setName("untimeout").setDescription("Remove a member's timeout")
    .addUserOption(o => o.setName("user").setDescription("Member").setRequired(true))
    .setDefaultMemberPermissions(P.ModerateMembers),

  new SlashCommandBuilder()
    .setName("warn").setDescription("Warn a member")
    .addUserOption(o => o.setName("user").setDescription("Member").setRequired(true))
    .addStringOption(o => o.setName("reason").setDescription("Warning reason").setRequired(true))
    .setDefaultMemberPermissions(P.ModerateMembers),

  new SlashCommandBuilder()
    .setName("warnings").setDescription("View a member's warnings")
    .addUserOption(o => o.setName("user").setDescription("Member").setRequired(true))
    .setDefaultMemberPermissions(P.ModerateMembers),

  new SlashCommandBuilder()
    .setName("clear").setDescription("Delete messages")
    .addIntegerOption(o => o.setName("amount").setDescription("Number of messages").setRequired(true).setMinValue(1).setMaxValue(100))
    .setDefaultMemberPermissions(P.ManageMessages),

  new SlashCommandBuilder()
    .setName("slowmode").setDescription("Set channel slowmode")
    .addIntegerOption(o => o.setName("seconds").setDescription("Seconds between messages").setRequired(true).setMinValue(0).setMaxValue(21600))
    .setDefaultMemberPermissions(P.ManageChannels),

  new SlashCommandBuilder()
    .setName("lock").setDescription("Lock the current channel")
    .setDefaultMemberPermissions(P.ManageChannels),

  new SlashCommandBuilder()
    .setName("unlock").setDescription("Unlock the current channel")
    .setDefaultMemberPermissions(P.ManageChannels),

  new SlashCommandBuilder()
    .setName("purgeuser").setDescription("Delete recent messages from a member")
    .addUserOption(o => o.setName("user").setDescription("Member").setRequired(true))
    .addIntegerOption(o => o.setName("amount").setDescription("Messages to check").setRequired(true).setMinValue(1).setMaxValue(100))
    .setDefaultMemberPermissions(P.ManageMessages),

  new SlashCommandBuilder()
    .setName("nick").setDescription("Change a member's nickname")
    .addUserOption(o => o.setName("user").setDescription("Member").setRequired(true))
    .addStringOption(o => o.setName("nickname").setDescription("New nickname").setRequired(true))
    .setDefaultMemberPermissions(P.ManageNicknames),

  new SlashCommandBuilder()
    .setName("roleadd").setDescription("Give a member a role")
    .addUserOption(o => o.setName("user").setDescription("Member").setRequired(true))
    .addRoleOption(o => o.setName("role").setDescription("Role").setRequired(true))
    .setDefaultMemberPermissions(P.ManageRoles),

  new SlashCommandBuilder()
    .setName("roleremove").setDescription("Remove a member's role")
    .addUserOption(o => o.setName("user").setDescription("Member").setRequired(true))
    .addRoleOption(o => o.setName("role").setDescription("Role").setRequired(true))
    .setDefaultMemberPermissions(P.ManageRoles),

  new SlashCommandBuilder()
    .setName("rank").setDescription("View your XP rank")
    .addUserOption(o => o.setName("user").setDescription("Member")),

  new SlashCommandBuilder()
    .setName("leaderboard").setDescription("View the XP leaderboard"),

  new SlashCommandBuilder()
    .setName("level").setDescription("View leveling settings"),

  new SlashCommandBuilder()
    .setName("setlevel").setDescription("Set a member's level")
    .addUserOption(o => o.setName("user").setDescription("Member").setRequired(true))
    .addIntegerOption(o => o.setName("level").setDescription("New level").setRequired(true).setMinValue(0).setMaxValue(1000))
    .setDefaultMemberPermissions(P.ManageGuild),

  new SlashCommandBuilder()
    .setName("resetxp").setDescription("Reset a member's XP")
    .addUserOption(o => o.setName("user").setDescription("Member").setRequired(true))
    .setDefaultMemberPermissions(P.ManageGuild),

  new SlashCommandBuilder()
    .setName("welcome").setDescription("Configure welcome messages")
    .addChannelOption(o => o.setName("channel").setDescription("Welcome channel").addChannelTypes(ChannelType.GuildText).setRequired(true))
    .setDefaultMemberPermissions(P.ManageGuild),

  new SlashCommandBuilder()
    .setName("goodbye").setDescription("Configure goodbye messages")
    .addChannelOption(o => o.setName("channel").setDescription("Goodbye channel").addChannelTypes(ChannelType.GuildText).setRequired(true))
    .setDefaultMemberPermissions(P.ManageGuild),

  new SlashCommandBuilder()
    .setName("logchannel").setDescription("Set the moderation log channel")
    .addChannelOption(o => o.setName("channel").setDescription("Log channel").addChannelTypes(ChannelType.GuildText).setRequired(true))
    .setDefaultMemberPermissions(P.ManageGuild),

  new SlashCommandBuilder()
    .setName("security").setDescription("View security settings")
    .setDefaultMemberPermissions(P.ManageGuild),

  new SlashCommandBuilder()
    .setName("antispam").setDescription("Configure anti-spam")
    .addBooleanOption(o => o.setName("enabled").setDescription("Enable or disable anti-spam").setRequired(true))
    .setDefaultMemberPermissions(P.ManageGuild),

  new SlashCommandBuilder()
    .setName("antiinvite").setDescription("Configure invite protection")
    .addBooleanOption(o => o.setName("enabled").setDescription("Enable or disable invite filtering").setRequired(true))
    .setDefaultMemberPermissions(P.ManageGuild),

  new SlashCommandBuilder()
    .setName("report").setDescription("Report a member")
    .addUserOption(o => o.setName("user").setDescription("Member to report").setRequired(true))
    .addStringOption(o => o.setName("reason").setDescription("Report reason").setRequired(true)),

  new SlashCommandBuilder()
    .setName("uptime").setDescription("Check bot uptime"),

  new SlashCommandBuilder()
    .setName("support").setDescription("Get support information"),

  // p hi little p
  new SlashCommandBuilder()
    .setName("accept")
    .setDescription("Accept a member's verification")
    .addSubcommand(sub =>
      sub.setName("verification")
        .setDescription("Approve a pending verification")
        .addUserOption(o =>
          o.setName("user")
            .setDescription("Member to approve")
            .setRequired(true)
        )
    ),

  new SlashCommandBuilder()
    .setName("decline")
    .setDescription("Decline a member's verification")
    .addSubcommand(sub =>
      sub.setName("verification")
        .setDescription("Decline a pending verification")
        .addUserOption(o =>
          o.setName("user")
            .setDescription("Member to decline")
            .setRequired(true)
        )
    )

];

module.exports = commands;
