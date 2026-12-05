
const { EmbedBuilder } = require("discord.js");
const { awardXP } = require("./leveling");

const RED = 0xE50914;

const warnings = new Map();
const xp = new Map();
const spam = new Map();

const XP_PER_MESSAGE = 5;
const XP_PER_LEVEL = 100;

// REDEX EMBED DESIGN
function createEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(RED)
    .setTitle(title)
    .setDescription(description)
    .setFooter({
      text: "Redex Official • Powered by Redex"
    })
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
  const target = user
    ? await guild.members.fetch(user.id).catch(() => null)
    : null;

  const reason = options.getString("reason") || "No reason provided";

  try {
    switch (commandName) {

      // INFORMATION & UTILITY

      case "ping":
        return sendEmbed(
          interaction,
          "🏓 Pong!",
          `Redex latency: **${interaction.client.ws.ping}ms**`
        );

      case "help": {
        const helpEmbed = new EmbedBuilder()
          .setColor(RED)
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

      case "serverinfo":
        return sendEmbed(
          interaction,
          `🏠 ${guild.name}`,
          `**Members:** ${guild.memberCount}\n**Server ID:** \`${guild.id}\`\n**Created:** <t:${Math.floor(guild.createdTimestamp / 1000)}:D>`
        );

      case "userinfo": {
        const selected = user || interaction.user;

        return sendEmbed(
          interaction,
          "👤 User Information",
          `**Username:** ${selected.tag}\n**User ID:** \`${selected.id}\`\n**Account Created:** <t:${Math.floor(selected.createdTimestamp / 1000)}:R>`
        );
      }

      case "avatar": {
        const selected = user || interaction.user;

        const avatarEmbed = createEmbed(
          "🖼️ Avatar",
          `Avatar belonging to **${selected.tag}**`
        );

        avatarEmbed.setImage(
          selected.displayAvatarURL({ size: 1024 })
        );

        return interaction.reply({
          embeds: [avatarEmbed]
        });
      }

      case "botinfo":
        return sendEmbed(
          interaction,
          "🤖 Redex Official",
          `**Library:** Discord.js ${require("discord.js").version}\n**Servers:** ${interaction.client.guilds.cache.size}\n**Bot ID:** \`${interaction.client.user.id}\``
        );

      case "uptime":
        return sendEmbed(
          interaction,
          "⏱️ Bot Uptime",
          `Redex has been online for **${Math.floor(interaction.client.uptime / 60000)} minutes**.`
        );

      // MODERATION

      case "ban":
        if (!target)
          return sendEmbed(interaction, "❌ Member Not Found", "I couldn't find that member.", true);

        await target.ban({ reason });

        return sendEmbed(
          interaction,
          "🔨 Member Banned",
          `**Member:** ${user.tag}\n**Reason:** ${reason}`
        );

      case "kick":
        if (!target)
          return sendEmbed(interaction, "❌ Member Not Found", "I couldn't find that member.", true);

        await target.kick(reason);

        return sendEmbed(
          interaction,
          "👢 Member Kicked",
          `**Member:** ${user.tag}\n**Reason:** ${reason}`
        );

      case "timeout": {
        if (!target)
          return sendEmbed(interaction, "❌ Member Not Found", "I couldn't find that member.", true);

        const minutes = options.getInteger("minutes");

        await target.timeout(minutes * 60000, reason);

        return sendEmbed(
          interaction,
          "⏳ Member Timed Out",
          `**Member:** ${user.tag}\n**Duration:** ${minutes} minutes\n**Reason:** ${reason}`
        );
      }

      case "untimeout":
        if (!target)
          return sendEmbed(interaction, "❌ Member Not Found", "I couldn't find that member.", true);

        await target.timeout(null);

        return sendEmbed(
          interaction,
          "✅ Timeout Removed",
          `Timeout removed from **${user.tag}**.`
        );

      case "warn": {
        if (!target)
          return sendEmbed(interaction, "❌ Member Not Found", "I couldn't find that member.", true);

        const key = `${guild.id}:${user.id}`;
        const list = warnings.get(key) || [];

        list.push({
          reason,
          date: new Date().toISOString()
        });

        warnings.set(key, list);

        return sendEmbed(
          interaction,
          "⚠️ Warning Issued",
          `**Member:** ${user.tag}\n**Reason:** ${reason}\n**Total Warnings:** ${list.length}`
        );
      }

      case "warnings": {
        if (!target)
          return sendEmbed(interaction, "❌ Member Not Found", "I couldn't find that member.", true);

        const list = warnings.get(`${guild.id}:${user.id}`) || [];

        const description = list.length
          ? list.map((w, i) => `**${i + 1}.** ${w.reason}`).join("\n")
          : "No warnings found.";

        return sendEmbed(
          interaction,
          "⚠️ Member Warnings",
          `**${user.tag}**\n\n${description}`,
          true
        );
      }

      case "clear": {
        const amount = options.getInteger("amount");
        const deleted = await interaction.channel.bulkDelete(amount, true);

        return sendEmbed(
          interaction,
          "🧹 Messages Cleared",
          `Successfully deleted **${deleted.size} messages**.`,
          true
        );
      }

      case "slowmode": {
        const seconds = options.getInteger("seconds");

        await interaction.channel.setRateLimitPerUser(seconds);

        return sendEmbed(
          interaction,
          "🐢 Slowmode Updated",
          `Slowmode is now set to **${seconds} seconds**.`
        );
      }

      case "lock":
        await interaction.channel.permissionOverwrites.edit(
          guild.roles.everyone,
          { SendMessages: false }
        );

        return sendEmbed(
          interaction,
          "🔒 Channel Locked",
          "Members can no longer send messages in this channel."
        );

      case "unlock":
        await interaction.channel.permissionOverwrites.edit(
          guild.roles.everyone,
          { SendMessages: null }
        );

        return sendEmbed(
          interaction,
          "🔓 Channel Unlocked",
          "Channel permissions have been restored."
        );

      // LEVELING SYSTEM

      case "rank": {
        const selected = user || interaction.user;
        const amount = xp.get(`${guild.id}:${selected.id}`) || 0;
        const level = Math.floor(amount / XP_PER_LEVEL) + 1;
        const progress = amount % XP_PER_LEVEL;

        return sendEmbed(
          interaction,
          "⭐ Level & XP Rank",
          `**Member:** ${selected.username}\n**Level:** ${level}\n**Total XP:** ${amount}\n**Progress:** ${progress}/${XP_PER_LEVEL} XP\n**Next Level:** ${XP_PER_LEVEL - progress} XP remaining`
        );
      }

      case "leaderboard": {
        const rows = [...xp.entries()]
          .filter(([key]) => key.startsWith(`${guild.id}:`))
          .sort((a, b) => b[1] - a[1])
          .slice(0, 10);

        const description = rows.length
          ? rows.map(([key, value], i) =>
              `**${i + 1}.** <@${key.split(":")[1]}> — **${value} XP**`
            ).join("\n")
          : "No XP earned yet.";

        return sendEmbed(
          interaction,
          "🏆 XP Leaderboard",
          description
        );
      }

      case "level":
        return sendEmbed(
          interaction,
          "📈 Leveling System",
          `**XP per message:** ${XP_PER_MESSAGE}\n**XP required per level:** ${XP_PER_LEVEL}\n**System:** Earn XP by chatting in the server.`
        );

      // SERVER TOOLS

      case "say": {
        const message = options.getString("message");

        await interaction.channel.send({
          embeds: [
            createEmbed("📨 Redex Message", message)
          ]
        });

        return sendEmbed(
          interaction,
          "✅ Message Sent",
          "Your message was successfully sent.",
          true
        );
      }

      case "announce": {
        const message = options.getString("message");

        await interaction.channel.send({
          embeds: [
            createEmbed("📢 Redex Announcement", message)
          ]
        });

        return sendEmbed(
          interaction,
          "✅ Announcement Published",
          "Your announcement has been posted.",
          true
        );
      }

      case "poll": {
        const question = options.getString("question");

        const pollMessage = await interaction.channel.send({
          embeds: [
            createEmbed(
              "📊 Community Poll",
              `**${question}**\n\n👍 Yes\n👎 No`
            )
          ]
        });

        await pollMessage.react("👍");
        await pollMessage.react("👎");

        return sendEmbed(
          interaction,
          "✅ Poll Created",
          "Your poll is now live.",
          true
        );
      }

      case "embed": {
        const customEmbed = new EmbedBuilder()
          .setTitle(options.getString("title"))
          .setDescription(options.getString("description"))
          .setColor(RED)
          .setFooter({
            text: "Redex Official • Powered by Redex"
          })
          .setTimestamp();

        await interaction.channel.send({
          embeds: [customEmbed]
        });

        return sendEmbed(
          interaction,
          "✅ Embed Created",
          "Your custom embed has been published.",
          true
        );
      }

      case "report": {
        const reportUser = options.getUser("user");
        const reportReason = options.getString("reason");
        const owner = interaction.client.application.owner;

        if (owner && reportUser) {
          const reportEmbed = createEmbed(
            "🚨 New Member Report",
            `**Server:** ${guild.name}\n**Reported User:** ${reportUser.tag}\n**Reported By:** ${interaction.user.tag}\n**Reason:** ${reportReason}`
          );

          await owner.send({
            embeds: [reportEmbed]
          }).catch(() => {});
        }

        return sendEmbed(
          interaction,
          "✅ Report Submitted",
          "Thank you. Your report has been submitted.",
          true
        );
      }

      // SECURITY

      case "security":
        return sendEmbed(
          interaction,
          "🛡️ Security Overview",
          "Anti-spam and invite protection settings are available."
        );

      case "support":
        return sendEmbed(
          interaction,
          "🛟 Redex Support",
          "Contact a server moderator if you need assistance."
        );

      case "feedback":
        return sendEmbed(
          interaction,
          "💬 Feedback Received",
          "Thank you for helping improve Redex Official!",
          true
        );

      default:
        return sendEmbed(
          interaction,
          "🚧 Command Not Connected",
          `The command \`/${commandName}\` does not have a handler connected yet.`,
          true
        );
    }
  } catch (error) {
    console.error(`Command error (${commandName}):`, error);

    const errorEmbed = createEmbed(
      "❌ Command Error",
      "Something went wrong while running this command. Please check the bot logs."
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

// MESSAGE SYSTEM & XP
async function handleMessage(message) {
  if (!message.guild || message.author.bot) return;

  const key = `${message.guild.id}:${message.author.id}`;

  // Give XP
  const currentXP = xp.get(key) || 0;
  xp.set(key, currentXP + XP_PER_MESSAGE);

  // Anti-spam
  const now = Date.now();

  const recent = (spam.get(key) || [])
    .filter(time => now - time < 5000);

  recent.push(now);
  spam.set(key, recent);

  if (recent.length >= 5) {
    message.member.timeout(
      60000,
      "Automatic anti-spam protection"
    ).catch(() => {});

    spam.set(key, []);

    message.channel.send({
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
