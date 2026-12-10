
const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType
} = require("discord.js");

const P = PermissionFlagsBits;

const commands = [

  // ==========================================
  // INFORMATION & UTILITY
  // ==========================================

  new SlashCommandBuilder()
    .setName("help")
    .setDescription("View the Redex Official command center"),

  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Check Redex bot latency"),

  new SlashCommandBuilder()
    .setName("serverinfo")
    .setDescription("View server information"),

  new SlashCommandBuilder()
    .setName("userinfo")
    .setDescription("View information about a member")
    .addUserOption(option =>
      option.setName("user")
        .setDescription("The member to inspect")
        .setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName("avatar")
    .setDescription("Display a member's avatar")
    .addUserOption(option =>
      option.setName("user")
        .setDescription("The member whose avatar you want")
        .setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName("botinfo")
    .setDescription("View Redex Official bot information"),

  new SlashCommandBuilder()
    .setName("uptime")
    .setDescription("Check how long Redex has been online"),

  new SlashCommandBuilder()
    .setName("support")
    .setDescription("Get server support information"),

  new SlashCommandBuilder()
    .setName("feedback")
    .setDescription("Send feedback about Redex"),

  // ==========================================
  // MODERATION
  // ==========================================

  new SlashCommandBuilder()
    .setName("ban")
    .setDescription("Ban a member")
    .addUserOption(option =>
      option.setName("user")
        .setDescription("Member to ban")
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName("reason")
        .setDescription("Reason for the ban")
        .setRequired(false)
    )
    .setDefaultMemberPermissions(P.BanMembers),

  new SlashCommandBuilder()
    .setName("unban")
    .setDescription("Unban a user by their ID")
    .addStringOption(option =>
      option.setName("userid")
        .setDescription("Discord user ID")
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName("reason")
        .setDescription("Reason for the unban")
        .setRequired(false)
    )
    .setDefaultMemberPermissions(P.BanMembers),

  new SlashCommandBuilder()
    .setName("kick")
    .setDescription("Kick a member")
    .addUserOption(option =>
      option.setName("user")
        .setDescription("Member to kick")
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName("reason")
        .setDescription("Reason for the kick")
        .setRequired(false)
    )
    .setDefaultMemberPermissions(P.KickMembers),

  new SlashCommandBuilder()
    .setName("timeout")
    .setDescription("Timeout a member")
    .addUserOption(option =>
      option.setName("user")
        .setDescription("Member to timeout")
        .setRequired(true)
    )
    .addIntegerOption(option =>
      option.setName("minutes")
        .setDescription("Timeout duration in minutes")
        .setMinValue(1)
        .setMaxValue(40320)
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName("reason")
        .setDescription("Reason for the timeout")
        .setRequired(false)
    )
    .setDefaultMemberPermissions(P.ModerateMembers),

  new SlashCommandBuilder()
    .setName("untimeout")
    .setDescription("Remove a member's timeout")
    .addUserOption(option =>
      option.setName("user")
        .setDescription("Member to untimeout")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(P.ModerateMembers),

  new SlashCommandBuilder()
    .setName("warn")
    .setDescription("Warn a member")
    .addUserOption(option =>
      option.setName("user")
        .setDescription("Member to warn")
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName("reason")
        .setDescription("Reason for the warning")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(P.ModerateMembers),

  new SlashCommandBuilder()
    .setName("warnings")
    .setDescription("View a member's warnings")
    .addUserOption(option =>
      option.setName("user")
        .setDescription("Member whose warnings you want to view")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(P.ModerateMembers),

  new SlashCommandBuilder()
    .setName("clear")
    .setDescription("Delete messages in this channel")
    .addIntegerOption(option =>
      option.setName("amount")
        .setDescription("Number of messages to delete")
        .setMinValue(1)
        .setMaxValue(100)
        .setRequired(true)
    )
    .setDefaultMemberPermissions(P.ManageMessages),

  new SlashCommandBuilder()
    .setName("slowmode")
    .setDescription("Change this channel's slowmode")
    .addIntegerOption(option =>
      option.setName("seconds")
        .setDescription("Slowmode duration in seconds")
        .setMinValue(0)
        .setMaxValue(21600)
        .setRequired(true)
    )
    .setDefaultMemberPermissions(P.ManageChannels),

  new SlashCommandBuilder()
    .setName("purgeuser")
    .setDescription("Delete recent messages from a specific member")
    .addUserOption(option =>
      option.setName("user")
        .setDescription("Member whose messages to delete")
        .setRequired(true)
    )
    .addIntegerOption(option =>
      option.setName("amount")
        .setDescription("Maximum messages to check")
        .setMinValue(1)
        .setMaxValue(100)
        .setRequired(true)
    )
    .setDefaultMemberPermissions(P.ManageMessages),

  // ==========================================
  // SERVER MANAGEMENT
  // ==========================================

  new SlashCommandBuilder()
    .setName("lock")
    .setDescription("Lock the current channel")
    .setDefaultMemberPermissions(P.ManageChannels),

  new SlashCommandBuilder()
    .setName("unlock")
    .setDescription("Unlock the current channel")
    .setDefaultMemberPermissions(P.ManageChannels),

  new SlashCommandBuilder()
    .setName("nick")
    .setDescription("Change a member's nickname")
    .addUserOption(option =>
      option.setName("user")
        .setDescription("Member whose nickname to change")
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName("nickname")
        .setDescription("New nickname")
        .setMaxLength(32)
        .setRequired(true)
    )
    .setDefaultMemberPermissions(P.ManageNicknames),

  new SlashCommandBuilder()
    .setName("roleadd")
    .setDescription("Give a member a role")
    .addUserOption(option =>
      option.setName("user")
        .setDescription("Member receiving the role")
        .setRequired(true)
    )
    .addRoleOption(option =>
      option.setName("role")
        .setDescription("Role to give")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(P.ManageRoles),

  new SlashCommandBuilder()
    .setName("roleremove")
    .setDescription("Remove a role from a member")
    .addUserOption(option =>
      option.setName("user")
        .setDescription("Member losing the role")
        .setRequired(true)
    )
    .addRoleOption(option =>
      option.setName("role")
        .setDescription("Role to remove")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(P.ManageRoles),

  new SlashCommandBuilder()
    .setName("say")
    .setDescription("Make Redex send a message")
    .addStringOption(option =>
      option.setName("message")
        .setDescription("Message Redex should send")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(P.ManageMessages),

  new SlashCommandBuilder()
    .setName("announce")
    .setDescription("Post an announcement embed")
    .addStringOption(option =>
      option.setName("message")
        .setDescription("Announcement message")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(P.ManageMessages),

  new SlashCommandBuilder()
    .setName("poll")
    .setDescription("Create a yes-or-no poll")
    .addStringOption(option =>
      option.setName("question")
        .setDescription("Poll question")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("embed")
    .setDescription("Build and send a custom embed")
    .addSubcommand(subcommand =>
      subcommand
        .setName("builder")
        .setDescription("Create a customized Redex embed")
        .addStringOption(option =>
          option.setName("message")
            .setDescription("Main embed message")
            .setRequired(true)
        )
        .addStringOption(option =>
          option.setName("image")
            .setDescription("Main image URL")
            .setRequired(false)
        )
        .addStringOption(option =>
          option.setName("footer")
            .setDescription("Footer text")
            .setRequired(false)
        )
        .addStringOption(option =>
          option.setName("footer_link")
            .setDescription("Footer icon image URL")
            .setRequired(false)
        )
        .addStringOption(option =>
          option.setName("logo_link")
            .setDescription("Author icon image URL")
            .setRequired(false)
        )
        .addStringOption(option =>
          option.setName("thumbnail_link")
            .setDescription("Thumbnail image URL")
            .setRequired(false)
        )
    )
    .setDefaultMemberPermissions(P.ManageMessages),

  new SlashCommandBuilder()
    .setName("report")
    .setDescription("Report a member")
    .addUserOption(option =>
      option.setName("user")
        .setDescription("Member being reported")
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName("reason")
        .setDescription("Reason for the report")
        .setRequired(true)
    ),

  // ==========================================
  // LEVELING SYSTEM
  // ==========================================

  new SlashCommandBuilder()
    .setName("rank")
    .setDescription("View your XP rank")
    .addUserOption(option =>
      option.setName("user")
        .setDescription("Member whose rank to view")
        .setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName("leaderboard")
    .setDescription("View the server XP leaderboard"),

  new SlashCommandBuilder()
    .setName("level")
    .setDescription("View Redex leveling settings"),

  new SlashCommandBuilder()
    .setName("setlevel")
    .setDescription("Set a member's level")
    .addUserOption(option =>
      option.setName("user")
        .setDescription("Member whose level to set")
        .setRequired(true)
    )
    .addIntegerOption(option =>
      option.setName("level")
        .setDescription("New level")
        .setMinValue(1)
        .setMaxValue(5000000)
        .setRequired(true)
    )
    .setDefaultMemberPermissions(P.ManageGuild),

  new SlashCommandBuilder()
    .setName("resetxp")
    .setDescription("Reset a member's XP")
    .addUserOption(option =>
      option.setName("user")
        .setDescription("Member whose XP to reset")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(P.ManageGuild),

  // ==========================================
  // WELCOME & LOGS
  // ==========================================

  new SlashCommandBuilder()
    .setName("welcome")
    .setDescription("Configure the welcome channel")
    .addChannelOption(option =>
      option.setName("channel")
        .setDescription("Channel for welcome messages")
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true)
    )
    .setDefaultMemberPermissions(P.ManageGuild),

  new SlashCommandBuilder()
    .setName("goodbye")
    .setDescription("Configure the goodbye channel")
    .addChannelOption(option =>
      option.setName("channel")
        .setDescription("Channel for goodbye messages")
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true)
    )
    .setDefaultMemberPermissions(P.ManageGuild),

  new SlashCommandBuilder()
    .setName("logchannel")
    .setDescription("Configure the moderation log channel")
    .addChannelOption(option =>
      option.setName("channel")
        .setDescription("Channel for moderation logs")
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true)
    )
    .setDefaultMemberPermissions(P.ManageGuild),

  // ==========================================
  // SECURITY
  // ==========================================

  new SlashCommandBuilder()
    .setName("security")
    .setDescription("View Redex security information"),

  new SlashCommandBuilder()
    .setName("antispam")
    .setDescription("Enable or disable anti-spam")
    .addBooleanOption(option =>
      option.setName("enabled")
        .setDescription("Whether anti-spam should be enabled")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(P.ManageGuild),

  new SlashCommandBuilder()
    .setName("antiinvite")
    .setDescription("Enable or disable invite protection")
    .addBooleanOption(option =>
      option.setName("enabled")
        .setDescription("Whether invite protection should be enabled")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(P.ManageGuild),

  // ==========================================
  // VERIFICATION
  // ==========================================

  new SlashCommandBuilder()
    .setName("accept")
    .setDescription("Manage a verification request")
    .addSubcommand(subcommand =>
      subcommand
        .setName("verification")
        .setDescription("Accept a member's verification")
        .addUserOption(option =>
          option.setName("user")
            .setDescription("Member to verify")
            .setRequired(true)
        )
    )
    .setDefaultMemberPermissions(P.ManageRoles),

  new SlashCommandBuilder()
    .setName("decline")
    .setDescription("Manage a verification request")
    .addSubcommand(subcommand =>
      subcommand
        .setName("verification")
        .setDescription("Decline a member's verification")
        .addUserOption(option =>
          option.setName("user")
            .setDescription("Member to decline")
            .setRequired(true)
        )
    )
    .setDefaultMemberPermissions(P.ManageRoles)
  
new SlashCommandBuilder()
  .setName("imagelink")
  .setDescription("Generate a Discord CDN image link")
  .addSubcommand(subcommand =>
    subcommand
      .setName("builder")
      .setDescription("Turn an uploaded image into a link")
      .addAttachmentOption(option =>
        option
          .setName("image")
          .setDescription("Upload the image")
          .setRequired(true)
      )
  ),


];

module.exports = commands;
