
const { EmbedBuilder } = require("discord.js");

// REDEX LEVELING SETTINGS
const XP_PER_MESSAGE = 5;
const XP_PER_LEVEL = 100;
const MAX_LEVEL = 5_000_000;

const LEVEL_LOG_CHANNEL = "1546841382407249970";

// We'll add the public image URL after uploading the artwork.
const LEVEL_UP_IMAGE_URL = "";

const xp = new Map();

function getLevel(totalXP) {
  return Math.min(
    MAX_LEVEL,
    Math.floor(totalXP / XP_PER_LEVEL) + 1
  );
}

function getXPForNextLevel(level) {
  if (level >= MAX_LEVEL) return 0;
  return level * XP_PER_LEVEL;
}

async function awardXP(message) {
  if (!message.guild || message.author.bot) return;

  const key = `${message.guild.id}:${message.author.id}`;

  const oldXP = xp.get(key) || 0;
  const oldLevel = getLevel(oldXP);

  if (oldLevel >= MAX_LEVEL) return;

  const maxXP = (MAX_LEVEL - 1) * XP_PER_LEVEL + XP_PER_LEVEL - 1;
  const newXP = Math.min(oldXP + XP_PER_MESSAGE, maxXP);

  xp.set(key, newXP);

  const newLevel = getLevel(newXP);

  if (newLevel > oldLevel) {
    const channel = await message.client.channels
      .fetch(LEVEL_LOG_CHANNEL)
      .catch(() => null);

    if (!channel || !channel.isTextBased()) return;

    const embed = new EmbedBuilder()
      .setColor(0xE50914)
      .setTitle("🎉 LEVEL UP!")
      .setDescription(
        `Congratulations ${message.author}!\n\n` +
        `You've reached **Level ${newLevel.toLocaleString()}**!`
      )
      .setThumbnail(message.author.displayAvatarURL({ size: 256 }))
      .addFields(
        {
          name: "⭐ Current Level",
          value: `**${newLevel.toLocaleString()}**`,
          inline: true
        },
        {
          name: "✨ Total XP",
          value: `**${newXP.toLocaleString()} XP**`,
          inline: true
        }
      )
      .setFooter({
        text: "Redex Official • Leveling System"
      })
      .setTimestamp();

    if (LEVEL_UP_IMAGE_URL) {
      embed.setImage(LEVEL_UP_IMAGE_URL);
    }

    await channel.send({
      content: `🎊 Congratulations ${message.author}!`,
      embeds: [embed],
      allowedMentions: {
        users: [message.author.id]
      }
    });
  }
}

function getUserXP(guildId, userId) {
  return xp.get(`${guildId}:${userId}`) || 0;
}

module.exports = {
  awardXP,
  getLevel,
  getXPForNextLevel,
  getUserXP,
  MAX_LEVEL
};
