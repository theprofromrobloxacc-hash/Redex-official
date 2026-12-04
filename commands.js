const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");

const commands = [
  ["help", "Show all Redex commands"],
  ["ping", "Check bot latency"],
  ["serverinfo", "Show server information"],
  ["userinfo", "Show member information"],
  ["avatar", "Show a member's avatar"],
  ["botinfo", "Show bot information"],
  ["say", "Make the bot send a message"],
  ["poll", "Create a poll"],
  ["announce", "Send an announcement"],
  ["embed", "Create a simple embed"],
  ["ban", "Ban a member"],
  ["unban", "Unban a user"],
  ["kick", "Kick a member"],
  ["timeout", "Timeout a member"],
  ["untimeout", "Remove a timeout"],
  ["warn", "Warn a member"],
  ["warnings", "View member warnings"],
  ["clear", "Delete messages"],
  ["slowmode", "Set channel slowmode"],
  ["lock", "Lock a channel"],
  ["unlock", "Unlock a channel"],
  ["purgeuser", "Delete messages from a member"],
  ["nick", "Change a member's nickname"],
  ["roleadd", "Give a member a role"],
  ["roleremove", "Remove a member's role"],
  ["rank", "View your XP rank"],
  ["leaderboard", "View the XP leaderboard"],
  ["level", "View leveling settings"],
  ["setlevel", "Set a member's level"],
  ["resetxp", "Reset a member's XP"],
  ["welcome", "Configure welcome messages"],
  ["goodbye", "Configure goodbye messages"],
  ["logchannel", "Set the moderation log channel"],
  ["security", "View security settings"],
  ["antispam", "Configure anti-spam"],
  ["antiinvite", "Configure invite protection"],
  ["report", "Report a member"],
  ["uptime", "Check bot uptime"],
  ["support", "Get support information"],
  ["feedback", "Send bot feedback"]
];

const data = commands.map(([name, description]) =>
  new SlashCommandBuilder()
    .setName(name)
    .setDescription(description)
);

module.exports = data;
