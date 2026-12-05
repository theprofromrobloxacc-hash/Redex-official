
const { EmbedBuilder, PermissionFlagsBits } = require("discord.js");

const warnings = new Map();
const xp = new Map();
const spam = new Map();

async function handleCommand(interaction) {
  const { commandName, guild, member, options } = interaction;
  const user = options.getUser("user");
  const target = user ? await guild.members.fetch(user.id).catch(() => null) : null;
  const reason = options.getString("reason") || "No reason provided";

  switch (commandName) {
    case "ping":
      return interaction.reply(`Pong! ${interaction.client.ws.ping}ms`);

    
case "help": {
  const helpEmbed = new EmbedBuilder()
    .setColor(0xE50914)
    .setAuthor({
      name: "REDEX OFFICIAL • COMMAND CENTER",
      iconURL: interaction.client.user.displayAvatarURL()
    })
    .setTitle("📖 Overview")
    .setDescription(
`Welcome to **Redex Official**!

Here are all **40 available slash commands**, organized by category.

🔴 **INFORMATION & UTILITY**
\`/help\` — Show all commands
\`/ping\` — Check bot latency
\`/serverinfo\` — Server information
\`/userinfo\` — Member information
\`/avatar\` — Display an avatar
\`/botinfo\` — Bot information
\`/uptime\` — Check bot uptime
\`/support\` — Get support
\`/feedback\` — Send feedback

🔴 **MODERATION**
\`/ban\` — Ban a member
\`/unban\` — Unban a user
\`/kick\` — Kick a member
\`/timeout\` — Timeout a member
\`/untimeout\` — Remove a timeout
\`/warn\` — Warn a member
\`/warnings\` — View warnings
\`/clear\` — Delete messages
\`/purgeuser\` — Delete member messages
\`/slowmode\` — Set channel slowmode

🔴 **SERVER MANAGEMENT**
\`/lock\` — Lock a channel
\`/unlock\` — Unlock a channel
\`/nick\` — Change a nickname
\`/roleadd\` — Give a member a role
\`/roleremove\` — Remove a member's role
\`/say\` — Make Redex send a message
\`/announce\` — Send an announcement
\`/embed\` — Create an embed
\`/poll\` — Create a poll
\`/report\` — Report a member

🔴 **LEVELING SYSTEM**
\`/rank\` — View XP rank
\`/leaderboard\` — View XP leaderboard
\`/level\` — View leveling settings
\`/setlevel\` — Set a member's level
\`/resetxp\` — Reset member XP

🔴 **WELCOME & LOGS**
\`/welcome\` — Configure welcome messages
\`/goodbye\` — Configure goodbye messages
\`/logchannel\` — Set moderation log channel

🔴 **SECURITY**
\`/security\` — View security settings
\`/antispam\` — Configure anti-spam
\`/antiinvite\` — Configure invite protection

**Total: 40 Commands**`
    )
    .setFooter({
      text: "Redex Official • Powered by Redex",
      iconURL: interaction.client.user.displayAvatarURL()
    })
    .setTimestamp();

  return interaction.reply({
    embeds: [helpEmbed],
    ephemeral: true
  });
}

    case "ban":
      if (!target) return interaction.reply({ content: "Member not found.", ephemeral: true });
      await target.ban({ reason });
      return interaction.reply(`Banned **${user.tag}**. Reason: ${reason}`);

    case "kick":
      if (!target) return interaction.reply({ content: "Member not found.", ephemeral: true });
      await target.kick(reason);
      return interaction.reply(`Kicked **${user.tag}**.`);

    case "timeout": {
      if (!target) return interaction.reply({ content: "Member not found.", ephemeral: true });
      const minutes = options.getInteger("minutes");
      await target.timeout(minutes * 60000, reason);
      return interaction.reply(`Timed out **${user.tag}** for ${minutes} minutes.`);
    }

    case "untimeout":
      if (!target) return interaction.reply({ content: "Member not found.", ephemeral: true });
      await target.timeout(null);
      return interaction.reply(`Removed timeout from **${user.tag}**.`);

    case "warn": {
      if (!target) return interaction.reply({ content: "Member not found.", ephemeral: true });
      const key = `${guild.id}:${user.id}`;
      const list = warnings.get(key) || [];
      list.push({ reason, date: new Date().toISOString() });
      warnings.set(key, list);
      return interaction.reply(`⚠️ **${user.tag}** warned: ${reason}`);
    }

    case "warnings": {
      if (!target) return interaction.reply({ content: "Member not found.", ephemeral: true });
      const list = warnings.get(`${guild.id}:${user.id}`) || [];
      return interaction.reply({
        content: list.length
          ? list.map((w, i) => `${i + 1}. ${w.reason}`).join("\n")
          : "No warnings found.",
        ephemeral: true
      });
    }

    case "clear": {
      const amount = options.getInteger("amount");
      const deleted = await interaction.channel.bulkDelete(amount, true);
      return interaction.reply({ content: `Deleted ${deleted.size} messages.`, ephemeral: true });
    }

    case "slowmode": {
      const seconds = options.getInteger("seconds");
      await interaction.channel.setRateLimitPerUser(seconds);
      return interaction.reply(`Slowmode set to ${seconds} seconds.`);
    }

    case "lock":
      await interaction.channel.permissionOverwrites.edit(guild.roles.everyone, {
        SendMessages: false
      });
      return interaction.reply("🔒 Channel locked.");

    case "unlock":
      await interaction.channel.permissionOverwrites.edit(guild.roles.everyone, {
        SendMessages: null
      });
      return interaction.reply("🔓 Channel unlocked.");

    case "rank": {
      const memberUser = user || interaction.user;
      const amount = xp.get(`${guild.id}:${memberUser.id}`) || 0;
      return interaction.reply(`⭐ **${memberUser.username}** has ${amount} XP.`);
    }

    case "leaderboard": {
      const rows = [...xp.entries()]
        .filter(([key]) => key.startsWith(`${guild.id}:`))
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);
      return interaction.reply(rows.length
        ? rows.map(([key, value], i) => `${i + 1}. <@${key.split(":")[1]}> — ${value} XP`).join("\n")
        : "No XP earned yet.");
    }

    case "uptime":
      return interaction.reply(`Online for ${Math.floor(interaction.client.uptime / 60000)} minutes.`);

    case "serverinfo":
      return interaction.reply(`**${guild.name}** has ${guild.memberCount} members.`);

    case "userinfo": {
      const memberUser = user || interaction.user;
      return interaction.reply(`User: **${memberUser.tag}**\nID: \`${memberUser.id}\``);
    }

    case "avatar": {
      const memberUser = user || interaction.user;
      return interaction.reply(memberUser.displayAvatarURL({ size: 1024 }));
    }

    case "botinfo":
      return interaction.reply(`Redex Official • Discord.js ${require("discord.js").version}`);

    case "say":
      await interaction.channel.send(options.getString("message"));
      return interaction.reply({ content: "Message sent.", ephemeral: true });

    case "announce":
      await interaction.channel.send(`📢 ${options.getString("message")}`);
      return interaction.reply({ content: "Announcement sent.", ephemeral: true });

    case "poll":
      await interaction.channel.send(`📊 **${options.getString("question")}**\n\n👍 Yes\n👎 No`)
        .then(async message => {
          await message.react("👍");
          await message.react("👎");
        });
      return interaction.reply({ content: "Poll created.", ephemeral: true });

    case "embed": {
      const embed = new EmbedBuilder()
        .setTitle(options.getString("title"))
        .setDescription(options.getString("description"))
        .setColor(0xE50914);
      await interaction.channel.send({ embeds: [embed] });
      return interaction.reply({ content: "Embed created.", ephemeral: true });
    }

    case "report": {
      const reportUser = options.getUser("user");
      const reportReason = options.getString("reason");
      const owner = interaction.client.application.owner;
      if (owner) {
        await owner.send(`Report in ${guild.name}: ${reportUser.tag} — ${reportReason}`).catch(() => {});
      }
      return interaction.reply({ content: "Report submitted. Thank you.", ephemeral: true });
    }

    case "security":
      return interaction.reply({ content: "Security overview: anti-spam and invite protection settings are available.", ephemeral: true });

    case "support":
      return interaction.reply("Contact a server moderator for support.");

    case "feedback":
      return interaction.reply({ content: "Thanks for your feedback!", ephemeral: true });

    case "level":
      return interaction.reply("XP is awarded for eligible messages.");

    default:
      return interaction.reply({ content: "This command is not connected yet.", ephemeral: true });
  }
}

function handleMessage(message) {
  if (!message.guild || message.author.bot) return;

  const key = `${message.guild.id}:${message.author.id}`;
  xp.set(key, (xp.get(key) || 0) + 5);

  const now = Date.now();
  const recent = (spam.get(key) || []).filter(time => now - time < 5000);
  recent.push(now);
  spam.set(key, recent);

  if (recent.length >= 5) {
    message.member.timeout(60000, "Automatic anti-spam protection").catch(() => {});
    spam.set(key, []);
    message.channel.send(`⚠️ ${message.author}, please stop spamming.`);
  }
}

module.exports = { handleCommand, handleMessage };
