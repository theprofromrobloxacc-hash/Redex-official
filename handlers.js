
const {
  EmbedBuilder,
  version
} = require("discord.js");

const {
  awardXP,
  getLevel,
  getUserXP,
  setUserLevel,
  resetUserXP,
  getLeaderboard,
  MAX_LEVEL
} = require("./leveling");

const warnings = new Map();
const spam = new Map();

// Spam channel: no XP and no anti-spam.
const SPAM_CHANNEL_ID = "1550451540807127120";

function createEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(0xE50914)
    .setTitle(title)
    .setDescription(description)
    .setFooter({
      text: "Redex Official • Powered by Redex"
    })
    .setTimestamp();
}

async function sendEmbed(interaction, title, description) {
  const embed = createEmbed(title, description);

  return interaction.editReply({
    embeds: [embed]
  });
}

function validImageUrl(url) {
  if (!url) return false;

  try {
    const parsed = new URL(url);

    return parsed.protocol === "https:" ||
      parsed.protocol === "http:";
  } catch {
    return false;
  }
}

async function handleCommand(interaction) {
  const { commandName, guild, options } = interaction;

  try {
    console.log(`[HANDLER START] /${commandName}`);

    const user = options.getUser("user");

    const target = user && guild
      ? await guild.members.fetch(user.id).catch(error => {
          console.error("[MEMBER FETCH ERROR]", error);
          return null;
        })
      : null;

    const reason =
      options.getString("reason") || "No reason provided";

    switch (commandName) {

      // HELP
      case "help": {
        const helpEmbed = new EmbedBuilder()
          .setColor(0xE50914)
          .setAuthor({
            name: "REDEX OFFICIAL • COMMAND CENTER",
            iconURL: interaction.client.user.displayAvatarURL()
          })
          .setTitle("📖 Command Center")
          .setDescription(
`Welcome to **Redex Official**!

Explore the commands available to you.

🔴 **INFORMATION & UTILITY**
\`/help\` — View this command center
\`/ping\` — Check bot latency
\`/serverinfo\` — Server information
\`/userinfo\` — Member information
\`/avatar\` — Display an avatar
\`/botinfo\` — Bot information
\`/uptime\` — Check bot uptime
\`/support\` — Get support
\`/feedback\` — Send feedback
\`/imagelink builder\` — Generate an image link

🔴 **MODERATION**
\`/ban\` — Ban a member
\`/unban\` — Unban a user
\`/kick\` — Kick a member
\`/timeout\` — Timeout a member
\`/untimeout\` — Remove a timeout
\`/warn\` — Warn a member
\`/warnings\` — View warnings
\`/clear\` — Delete messages
\`/purgeuser\` — Delete a member's messages
\`/slowmode\` — Set channel slowmode

🔴 **SERVER MANAGEMENT**
\`/lock\` — Lock a channel
\`/unlock\` — Unlock a channel
\`/nick\` — Change a nickname
\`/roleadd\` — Give a role
\`/roleremove\` — Remove a role
\`/say\` — Send a message
\`/announce\` — Post an announcement
\`/poll\` — Create a poll
\`/embed builder\` — Build a custom embed
\`/report\` — Report a member

🔴 **LEVELING**
\`/rank\` — View XP rank
\`/leaderboard\` — View server rankings
\`/level\` — View leveling settings
\`/setlevel\` — Set a member's level
\`/resetxp\` — Reset member XP

🔴 **WELCOME & LOGS**
\`/welcome\` — Configure welcome channel
\`/goodbye\` — Configure goodbye channel
\`/logchannel\` — Configure log channel

🔴 **SECURITY**
\`/security\` — View security information
\`/antispam\` — Configure anti-spam
\`/antiinvite\` — Configure invite protection

🔴 **VERIFICATION**
\`/accept verification\` — Accept verification
\`/decline verification\` — Decline verification

**Redex Official • Powered by Redex**`
          )
          .setFooter({
            text: "Use commands responsibly.",
            iconURL: interaction.client.user.displayAvatarURL()
          })
          .setTimestamp();

        return interaction.editReply({
          embeds: [helpEmbed]
        });
      }

      // INFORMATION
      case "ping":
        return sendEmbed(
          interaction,
          "🏓 Pong!",
          `Bot latency: **${interaction.client.ws.ping}ms**`
        );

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
          `User: **${memberUser.tag || memberUser.username}**\nID: \`${memberUser.id}\``
        );
      }

      case "avatar": {
        const memberUser = user || interaction.user;

        const avatarEmbed = createEmbed(
          "🖼️ User Avatar",
          `Avatar of **${memberUser.username}**`
        ).setImage(
          memberUser.displayAvatarURL({ size: 1024 })
        );

        return interaction.editReply({
          embeds: [avatarEmbed]
        });
      }

      case "botinfo":
        return sendEmbed(
          interaction,
          "🤖 Redex Official",
          `Discord.js version: **${version}**`
        );

      // IMAGE LINK BUILDER
      case "imagelink": {
        const subcommand = options.getSubcommand();

        if (subcommand !== "builder") {
          return sendEmbed(
            interaction,
            "❌ Error",
            "Unknown image link builder option."
          );
        }

        const image = options.getAttachment("image");

        if (!image) {
          return sendEmbed(
            interaction,
            "❌ Missing Image",
            "Please upload an image."
          );
        }

        const isImage =
          image.contentType?.startsWith("image/") ||
          /\.(png|jpe?g|gif|webp|avif)$/i.test(image.name || "");

        if (!isImage) {
          return sendEmbed(
            interaction,
            "❌ Invalid Image",
            "Please upload a valid image file."
          );
        }

        const imageEmbed = new EmbedBuilder()
          .setColor(0xE50914)
          .setTitle("🖼️ IMAGE LINK GENERATED")
          .setDescription(
            `Your image link is ready!\n\n[Click here to open your image](${image.url})`
          )
          .setImage(image.url)
          .setFooter({
            text: "Redex Official • Image Link Builder"
          })
          .setTimestamp();

        return interaction.editReply({
          content: image.url,
          embeds: [imageEmbed]
        });
      }

      // MODERATION
      case "ban":
        if (!target) {
          return sendEmbed(interaction, "❌ Error", "Member not found.");
        }

        await target.ban({ reason });

        return sendEmbed(
          interaction,
          "🔨 Member Banned",
          `**${user.tag}** was banned.\nReason: ${reason}`
        );

      case "unban": {
        const userId = options.getString("userid");

        await guild.members.unban(userId, reason);

        return sendEmbed(
          interaction,
          "✅ User Unbanned",
          `User \`${userId}\` was unbanned.`
        );
      }

      case "kick":
        if (!target) {
          return sendEmbed(interaction, "❌ Error", "Member not found.");
        }

        await target.kick(reason);

        return sendEmbed(
          interaction,
          "👢 Member Kicked",
          `**${user.tag}** was kicked.\nReason: ${reason}`
        );

      case "timeout": {
        if (!target) {
          return sendEmbed(interaction, "❌ Error", "Member not found.");
        }

        const minutes = options.getInteger("minutes");

        await target.timeout(minutes * 60000, reason);

        return sendEmbed(
          interaction,
          "⏳ Member Timed Out",
          `**${user.tag}** was timed out for **${minutes} minutes**.`
        );
      }

      case "untimeout":
        if (!target) {
          return sendEmbed(interaction, "❌ Error", "Member not found.");
        }

        await target.timeout(null, reason);

        return sendEmbed(
          interaction,
          "✅ Timeout Removed",
          `Timeout removed from **${user.tag}**.`
        );

      case "warn": {
        if (!target) {
          return sendEmbed(interaction, "❌ Error", "Member not found.");
        }

        const key = `${guild.id}:${user.id}`;
        const list = warnings.get(key) || [];

        list.push({
          reason,
          date: new Date().toISOString()
        });

        warnings.set(key, list);

        return sendEmbed(
          interaction,
          "⚠️ Member Warned",
          `**${user.tag}** was warned.\nReason: ${reason}`
        );
      }

      case "warnings": {
        if (!target) {
          return sendEmbed(interaction, "❌ Error", "Member not found.");
        }

        const list = warnings.get(`${guild.id}:${user.id}`) || [];

        const description = list.length
          ? list.map((warning, index) =>
              `**${index + 1}.** ${warning.reason}`
            ).join("\n")
          : "No warnings found.";

        return sendEmbed(
          interaction,
          "⚠️ Warning History",
          description
        );
      }

      case "clear": {
        const amount = options.getInteger("amount");

        const deleted = await interaction.channel.bulkDelete(
          amount,
          true
        );

        return sendEmbed(
          interaction,
          "🧹 Messages Cleared",
          `Deleted **${deleted.size}** messages.`
        );
      }

      case "slowmode": {
        const seconds = options.getInteger("seconds");

        await interaction.channel.setRateLimitPerUser(seconds);

        return sendEmbed(
          interaction,
          "⏱️ Slowmode Updated",
          `Slowmode is now **${seconds} seconds**.`
        );
      }

      case "purgeuser": {
        const amount = options.getInteger("amount");

        if (!target) {
          return sendEmbed(interaction, "❌ Error", "Member not found.");
        }

        const messages = await interaction.channel.messages.fetch({
          limit: amount
        });

        const userMessages = messages.filter(
          message => message.author.id === user.id
        );

        const deleted = await interaction.channel.bulkDelete(
          userMessages,
          true
        );

        return sendEmbed(
          interaction,
          "🧹 User Messages Purged",
          `Deleted **${deleted.size}** messages from **${user.tag}**.`
        );
      }

      // CHANNEL MANAGEMENT
      case "lock": {
        try {
          await interaction.channel.permissionOverwrites.edit(
            guild.roles.everyone,
            { SendMessages: false }
          );

          const verifiedRole = guild.roles.cache.get("1578981294250008596");

          if (verifiedRole) {
            await interaction.channel.permissionOverwrites.edit(
              verifiedRole,
              { SendMessages: false }
            );
          }

          return sendEmbed(
            interaction,
            "🔒 Channel Locked",
            "Regular members, including verified members, can no longer chat here."
          );
        } catch (error) {
          console.error("[LOCK ERROR]", error);

          return sendEmbed(
            interaction,
            "❌ Lock Failed",
            "I couldn't lock this channel. Check my Manage Channels permission and role hierarchy."
          );
        }
      }

      case "unlock": {
        try {
          await interaction.channel.permissionOverwrites.edit(
            guild.roles.everyone,
            { SendMessages: null }
          );

          const verifiedRole = guild.roles.cache.get("1578981294250008596");

          if (verifiedRole) {
            await interaction.channel.permissionOverwrites.edit(
              verifiedRole,
              { SendMessages: null }
            );
          }

          return sendEmbed(
            interaction,
            "🔓 Channel Unlocked",
            "The normal messaging permissions have been restored."
          );
        } catch (error) {
          console.error("[UNLOCK ERROR]", error);

          return sendEmbed(
            interaction,
            "❌ Unlock Failed",
            "I couldn't unlock this channel. Check my Manage Channels permission and role hierarchy."
          );
        }
      }

      case "nick": {
        if (!target) {
          return sendEmbed(interaction, "❌ Error", "Member not found.");
        }

        const nickname = options.getString("nickname");

        await target.setNickname(nickname);

        return sendEmbed(
          interaction,
          "✅ Nickname Updated",
          `Changed **${user.tag}**'s nickname to **${nickname}**.`
        );
      }

      case "roleadd": {
        if (!target) {
          return sendEmbed(interaction, "❌ Error", "Member not found.");
        }

        const role = options.getRole("role");

        await target.roles.add(role);

        return sendEmbed(
          interaction,
          "✅ Role Added",
          `Added **${role.name}** to **${user.tag}**.`
        );
      }

      case "roleremove": {
        if (!target) {
          return sendEmbed(interaction, "❌ Error", "Member not found.");
        }

        const role = options.getRole("role");

        await target.roles.remove(role);

        return sendEmbed(
          interaction,
          "✅ Role Removed",
          `Removed **${role.name}** from **${user.tag}**.`
        );
      }

      case "say": {
        const message = options.getString("message");

        await interaction.channel.send({
          content: message,
          allowedMentions: { parse: [] }
        });

        return sendEmbed(
          interaction,
          "✅ Message Sent",
          "Your message was sent."
        );
      }

      case "announce": {
        const message = options.getString("message");

        await interaction.channel.send({
          embeds: [createEmbed("📢 Announcement", message)]
        });

        return sendEmbed(
          interaction,
          "✅ Announcement Sent",
          "Your announcement was posted."
        );
      }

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

        return sendEmbed(
          interaction,
          "✅ Poll Created",
          "Your poll is live."
        );
      }

      // CUSTOM EMBED BUILDER
      case "embed": {
        const subcommand = options.getSubcommand();

        if (subcommand !== "builder") {
          return sendEmbed(
            interaction,
            "❌ Error",
            "Unknown embed builder option."
          );
        }

        const message = options.getString("message");
        const image = options.getString("image");
        const footer = options.getString("footer");
        const footerLink = options.getString("footer_link");
        const logoLink = options.getString("logo_link");
        const thumbnailLink = options.getString("thumbnail_link");

        if (image && !validImageUrl(image)) {
          return sendEmbed(
            interaction,
            "❌ Invalid URL",
            "The main image must be a valid HTTP or HTTPS URL."
          );
        }

        if (footerLink && !validImageUrl(footerLink)) {
          return sendEmbed(
            interaction,
            "❌ Invalid URL",
            "The footer icon must be a valid HTTP or HTTPS URL."
          );
        }

        if (logoLink && !validImageUrl(logoLink)) {
          return sendEmbed(
            interaction,
            "❌ Invalid URL",
            "The logo must be a valid HTTP or HTTPS URL."
          );
        }

        if (thumbnailLink && !validImageUrl(thumbnailLink)) {
          return sendEmbed(
            interaction,
            "❌ Invalid URL",
            "The thumbnail must be a valid HTTP or HTTPS URL."
          );
        }

        const embed = new EmbedBuilder()
          .setColor(0xE50914)
          .setDescription(message)
          .setTimestamp();

        if (image) embed.setImage(image);
        if (thumbnailLink) embed.setThumbnail(thumbnailLink);

        if (logoLink) {
          embed.setAuthor({
            name: "Redex Official",
            iconURL: logoLink
          });
        }

        if (footer || footerLink) {
          embed.setFooter({
            text: footer || "Redex Official",
            ...(footerLink ? { iconURL: footerLink } : {})
          });
        } else {
          embed.setFooter({
            text: "Redex Official • Powered by Redex"
          });
        }

        await interaction.channel.send({
          embeds: [embed]
        });

        return sendEmbed(
          interaction,
          "✅ Embed Created",
          "Your custom embed has been posted."
        );
      }

      // REPORTING & SECURITY
      case "report": {
        const reportUser = options.getUser("user");
        const reportReason = options.getString("reason");

        const owner = await interaction.client.application.fetch()
          .then(application => application.owner)
          .catch(error => {
            console.error("[REPORT OWNER FETCH FAILED]", error);
            return null;
          });

        if (owner) {
          await owner.send(
            `Report in ${guild.name}: ${reportUser.tag} — ${reportReason}`
          ).catch(error => {
            console.error("[REPORT OWNER DM FAILED]", error);
          });
        }

        return sendEmbed(
          interaction,
          "📩 Report Submitted",
          "Thank you for your report."
        );
      }

      case "security":
        return sendEmbed(
          interaction,
          "🛡️ Security Overview",
          "Redex anti-spam protection is active. Invite protection settings are available."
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
          "Thanks for your feedback!"
        );

      case "antispam":
      case "antiinvite":
        return sendEmbed(
          interaction,
          "⚙️ Setting Not Available",
          "This setting is not dynamically configurable yet."
        );

      // LEVELING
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
        const entries = getLeaderboard(guild.id, 10);

        if (!entries.length) {
          return sendEmbed(
            interaction,
            "🏆 Redex Leaderboard",
            "No XP has been recorded yet."
          );
        }

        const lines = entries.map((entry, index) => {
          const level = getLevel(entry.xp);

          return `**${index + 1}.** <@${entry.userId}> — Level **${level.toLocaleString()}** · ${entry.xp.toLocaleString()} XP`;
        });

        return sendEmbed(
          interaction,
          "🏆 Redex Leaderboard",
          lines.join("\n")
        );
      }

      case "level":
        return sendEmbed(
          interaction,
          "⭐ Redex Leveling",
          `XP per message: **5**\nXP per level: **100**\nMaximum level: **${MAX_LEVEL.toLocaleString()}**`
        );

      case "setlevel": {
        const level = options.getInteger("level");

        if (!target) {
          return sendEmbed(interaction, "❌ Error", "Member not found.");
        }

        await setUserLevel(guild.id, user.id, level);

        return sendEmbed(
          interaction,
          "⭐ Level Updated",
          `**${user.username}** is now level **${level.toLocaleString()}**.`
        );
      }

      case "resetxp": {
        if (!target) {
          return sendEmbed(interaction, "❌ Error", "Member not found.");
        }

        await resetUserXP(guild.id, user.id);

        return sendEmbed(
          interaction,
          "♻️ XP Reset",
          `XP for **${user.username}** has been reset.`
        );
      }

      // CONFIGURATION PLACEHOLDERS
      case "welcome":
      case "goodbye":
      case "logchannel":
        return sendEmbed(
          interaction,
          "⚙️ Configuration",
          "This command is registered, but channel configuration still needs to be connected."
        );

      default:
        return sendEmbed(
          interaction,
          "🚧 Not Connected Yet",
          "This command has not been connected yet."
        );
    }

  } catch (error) {
    console.error(`[HANDLER ERROR] /${commandName}`, error);
    throw error;
  }
}

async function handleMessage(message) {
  if (!message.guild || message.author.bot) return;

  // Exclude the spam channel from BOTH XP and anti-spam.
  if (message.channel.id === SPAM_CHANNEL_ID) {
    return;
  }

  // Award XP in all other channels.
  await awardXP(message);

  const key = `${message.guild.id}:${message.author.id}`;
  const now = Date.now();

  const recent = (spam.get(key) || []).filter(
    time => now - time < 5000
  );

  recent.push(now);
  spam.set(key, recent);

  // Five messages within five seconds triggers a timeout.
  if (recent.length >= 5) {
    if (!message.member) return;

    await message.member.timeout(
      60000,
      "Automatic anti-spam protection"
    ).catch(error => {
      console.error("[ANTI-SPAM TIMEOUT ERROR]", error);
    });

    spam.set(key, []);

    await message.channel.send({
      embeds: [
        createEmbed(
          "⚠️ Anti-Spam Protection",
          `${message.author}, please stop spamming.`
        )
      ]
    }).catch(error => {
      console.error("[ANTI-SPAM MESSAGE ERROR]", error);
    });
  }
}

module.exports = {
  handleCommand,
  handleMessage
};
