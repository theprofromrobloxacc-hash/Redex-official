
const {
  EmbedBuilder,
  PermissionFlagsBits
} = require("discord.js");

const {
  awardXP,
  getLevel,
  getUserXP,
  MAX_LEVEL
} = require("./leveling");

const { version } = require("discord.js");

const warnings = new Map();
const spam = new Map();

function createEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(0xE50914)
    .setTitle(title)
    .setDescription(description)
    .setFooter({ text: "Redex Official • Powered by Redex" })
    .setTimestamp();
}

async function sendEmbed(interaction, title, description, ephemeral = false) {
  return interaction.reply({
    embeds: [createEmbed(title, description)],
    ephemeral
  });
}

async function handleCommand(interaction) {
  const { commandName, guild, options } = interaction;

  const user = options.getUser("user");
  const target = user && guild
    ? await guild.members.fetch(user.id).catch(() => null)
    : null;

  const reason = options.getString("reason") || "No reason provided";

  try {
    switch (commandName) {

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

      case "ping":
        return sendEmbed(
          interaction,
          "🏓 Pong!",
          `Bot latency: **${interaction.client.ws.ping}ms**`
        );

      case "ban":
        if (!target) return sendEmbed(interaction, "❌ Error", "Member not found.", true);
        await target.ban({ reason });
        return sendEmbed(interaction, "🔨 Member Banned", `**${user.tag}** was banned.\nReason: ${reason}`);

      case "kick":
        if (!target) return sendEmbed(interaction, "❌ Error", "Member not found.", true);
        await target.kick(reason);
        return sendEmbed(interaction, "👢 Member Kicked", `**${user.tag}** was kicked.`);

      case "timeout": {
        if (!target) return sendEmbed(interaction, "❌ Error", "Member not found.", true);
        const minutes = options.getInteger("minutes");
        await target.timeout(minutes * 60000, reason);
        return sendEmbed(interaction, "⏳ Member Timed Out", `**${user.tag}** was timed out for **${minutes} minutes**.`);
      }

      case "untimeout":
        if (!target) return sendEmbed(interaction, "❌ Error", "Member not found.", true);
        await target.timeout(null);
        return sendEmbed(interaction, "✅ Timeout Removed", `Timeout removed from **${user.tag}**.`);

      case "warn": {
        if (!target) return sendEmbed(interaction, "❌ Error", "Member not found.", true);
        const key = `${guild.id}:${user.id}`;
        const list = warnings.get(key) || [];
        list.push({ reason, date: new Date().toISOString() });
        warnings.set(key, list);
        return sendEmbed(interaction, "⚠️ Member Warned", `**${user.tag}** was warned.\nReason: ${reason}`);
      }

      case "warnings": {
        if (!target) return sendEmbed(interaction, "❌ Error", "Member not found.", true);
        const list = warnings.get(`${guild.id}:${user.id}`) || [];
        const description = list.length
          ? list.map((w, i) => `**${i + 1}.** ${w.reason}`).join("\n")
          : "No warnings found.";
        return sendEmbed(interaction, "⚠️ Warning History", description, true);
      }

      case "clear": {
        const amount = options.getInteger("amount");
        const deleted = await interaction.channel.bulkDelete(amount, true);
        return sendEmbed(interaction, "🧹 Messages Cleared", `Deleted **${deleted.size}** messages.`, true);
      }

      case "slowmode": {
        const seconds = options.getInteger("seconds");
        await interaction.channel.setRateLimitPerUser(seconds);
        return sendEmbed(interaction, "⏱️ Slowmode Updated", `Slowmode is now **${seconds} seconds**.`);
      }

      case "lock":
        await interaction.channel.permissionOverwrites.edit(guild.roles.everyone, {
          SendMessages: false
        });
        return sendEmbed(interaction, "🔒 Channel Locked", "This channel has been locked.");

      case "unlock":
        await interaction.channel.permissionOverwrites.edit(guild.roles.everyone, {
          SendMessages: null
        });
        return sendEmbed(interaction, "🔓 Channel Unlocked", "This channel has been unlocked.");

      case "rank": {
        const memberUser = user || interaction.user;
        const amount = getUserXP(guild.id, memberUser.id);
        const level = getLevel(amount);

        return sendEmbed(
          interaction,
          "⭐ Level Rank",
          `**${memberUser.username}**\n\n🏆 Level: **${level.toLocaleString()}**\n✨ XP: **${amount.toLocaleString()}**\n🎯 Maximum level: **${MAX_LEVEL.toLocaleString()}**`
        );
      }

      case "leaderboard": {
        return sendEmbed(
          interaction,
          "🏆 Redex Leaderboard",
          "The leaderboard display is coming next. Your XP is being tracked by Redex!"
        );
      }

      case "uptime":
        return sendEmbed(
          interaction,
          "⏰ Bot Uptime",
          `Online for **${Math.floor(interaction.client.uptime / 60000)} minutes**.`
        );

      case "serverinfo":
        return sendEmbed(
          interaction,
          "🌐 Server Information",
          `**${guild.name}**\nMembers: **${guild.memberCount}**`
        );

      case "userinfo": {
        const memberUser = user || interaction.user;
        return sendEmbed(
          interaction,
          "👤 User Information",
          `User: **${memberUser.tag}**\nID: \`${memberUser.id}\``
        );
      }

      case "avatar": {
        const memberUser = user || interaction.user;
        const avatarEmbed = createEmbed(
          "🖼️ User Avatar",
          `Avatar of **${memberUser.username}**`
        ).setImage(memberUser.displayAvatarURL({ size: 1024 }));

        return interaction.reply({ embeds: [avatarEmbed] });
      }

      case "botinfo":
        return sendEmbed(
          interaction,
          "🤖 Redex Official",
          `Discord.js version: **${version}**`
        );

      case "say":
        await interaction.channel.send({
          embeds: [createEmbed("💬 Redex Says", options.getString("message"))]
        });
        return sendEmbed(interaction, "✅ Message Sent", "Your message was sent.", true);

      case "announce":
        await interaction.channel.send({
          embeds: [createEmbed("📢 Announcement", options.getString("message"))]
        });
        return sendEmbed(interaction, "✅ Announcement Sent", "Your announcement was posted.", true);

      case "poll": {
        const pollMessage = await interaction.channel.send({
          embeds: [
            createEmbed(
              "📊 Poll",
              `**${options.getString("question")}**\n\n👍 Yes\n👎 No`
            )
          ]
        });

        await pollMessage.react("👍");
        await pollMessage.react("👎");

        return sendEmbed(interaction, "✅ Poll Created", "Your poll is live.", true);
      }

      case "embed": {
        const embed = new EmbedBuilder()
          .setTitle(options.getString("title"))
          .setDescription(options.getString("description"))
          .setColor(0xE50914);

        await interaction.channel.send({ embeds: [embed] });
        return sendEmbed(interaction, "✅ Embed Created", "Your embed was posted.", true);
      }

      case "report": {
        const reportUser = options.getUser("user");
        const reportReason = options.getString("reason");
        const owner = interaction.client.application.owner;

        if (owner) {
          await owner.send(
            `Report in ${guild.name}: ${reportUser.tag} — ${reportReason}`
          ).catch(() => {});
        }

        return sendEmbed(interaction, "📩 Report Submitted", "Thank you for your report.", true);
      }

      case "security":
        return sendEmbed(
          interaction,
          "🛡️ Security Overview",
          "Anti-spam and invite protection settings are available."
        );

      case "support":
        return sendEmbed(
          interaction,
          "🆘 Support",
          "Contact a server moderator for support."
        );

      case "feedback":
        return sendEmbed(
          interaction,
          "💬 Feedback",
          "Thanks for your feedback!",
          true
        );

      case "level":
        return sendEmbed(
          interaction,
          "⭐ Redex Leveling",
          `XP per message: **5**\nXP per level: **100**\nMaximum level: **${MAX_LEVEL.toLocaleString()}**`
        );

      default:
        return sendEmbed(
          interaction,
          "🚧 Not Connected Yet",
          "This command has not been connected yet.",
          true
        );
    }
  } catch (error) {
    console.error(`Command error (${commandName}):`, error);

    const errorEmbed = createEmbed(
      "❌ Command Error",
      "Something went wrong while running this command."
    );

    if (interaction.replied || interaction.deferred) {
      return interaction.followUp({
        embeds: [errorEmbed],
        ephemeral: true
      }).catch(() => {});
    }

    return interaction.reply({
      embeds: [errorEmbed],
      ephemeral: true
    }).catch(() => {});
  }
}

async function handleMessage(message) {
  if (!message.guild || message.author.bot) return;

  // Award XP through the separate leveling.js file
  await awardXP(message);

  // Anti-spam protection
  const key = `${message.guild.id}:${message.author.id}`;
  const now = Date.now();

  const recent = (spam.get(key) || []).filter(
    time => now - time < 5000
  );

  recent.push(now);
  spam.set(key, recent);

  if (recent.length >= 5) {
    message.member.timeout(
      60000,
      "Automatic anti-spam protection"
    ).catch(() => {});

    spam.set(key, []);

    await message.channel.send({
      embeds: [
        createEmbed(
          "⚠️ Anti-Spam Protection",
          `${message.author}, please stop spamming.`
        )
      ]
    }).catch(() => {});
  }
}

module.exports = {
  handleCommand,
  handleMessage
};
