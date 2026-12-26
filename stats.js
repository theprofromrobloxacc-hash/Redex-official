
const {
  ChannelType,
  PermissionFlagsBits
} = require("discord.js");

const CATEGORY_NAME = "Server Stats";
const UPDATE_INTERVAL = 5 * 60 * 1000;

const COUNTERS = [
  { key: "members", prefix: "Members:" },
  { key: "online", prefix: "Online:" },
  { key: "boosts", prefix: "Nitro Boosts:" }
];

const pendingUpdates = new Map();

function getOnlineCount(guild) {
  return guild.presences.cache.filter(presence => {
    if (presence.status === "offline") return false;

    const member = guild.members.cache.get(presence.userId);

    return member && !member.user.bot;
  }).size;
}

async function updateStats(guild) {
  try {
    const category = guild.channels.cache.find(
      channel =>
        channel.type === ChannelType.GuildCategory &&
        channel.name === CATEGORY_NAME
    );

    if (!category) return;

    const counts = {
      members: guild.memberCount,
      online: getOnlineCount(guild),
      boosts: guild.premiumSubscriptionCount || 0
    };

    for (const counter of COUNTERS) {
      const channel = guild.channels.cache.find(
        channel =>
          channel.parentId === category.id &&
          channel.type === ChannelType.GuildVoice &&
          channel.name.startsWith(counter.prefix)
      );

      if (!channel) continue;

      const newName = `${counter.prefix} ${counts[counter.key]}`;

      if (channel.name !== newName) {
        await channel.setName(newName);
        console.log(`[STATS] Updated ${newName}`);
      }
    }

  } catch (error) {
    console.error("[STATS UPDATE ERROR]", error);
  }
}

function scheduleUpdate(guild, delay = 10000) {
  if (pendingUpdates.has(guild.id)) {
    clearTimeout(pendingUpdates.get(guild.id));
  }

  const timer = setTimeout(() => {
    pendingUpdates.delete(guild.id);
    updateStats(guild);
  }, delay);

  pendingUpdates.set(guild.id, timer);
}

async function setupGuildStats(guild, client) {
  try {
    let category = guild.channels.cache.find(
      channel =>
        channel.type === ChannelType.GuildCategory &&
        channel.name === CATEGORY_NAME
    );

    const overwrites = [
      {
        id: guild.roles.everyone.id,
        deny: [PermissionFlagsBits.ViewChannel]
      },
      {
        id: client.user.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.ManageChannels
        ]
      }
    ];

    if (!category) {
      category = await guild.channels.create({
        name: CATEGORY_NAME,
        type: ChannelType.GuildCategory,
        permissionOverwrites: overwrites
      });

      console.log("[STATS] Created Server Stats category.");
    } else {
      await category.permissionOverwrites.set(overwrites);
    }

    const initialNames = {
      members: `Members: ${guild.memberCount}`,
      online: `Online: ${getOnlineCount(guild)}`,
      boosts: `Nitro Boosts: ${guild.premiumSubscriptionCount || 0}`
    };

    for (const counter of COUNTERS) {
      let channel = guild.channels.cache.find(
        existing =>
          existing.parentId === category.id &&
          existing.type === ChannelType.GuildVoice &&
          existing.name.startsWith(counter.prefix)
      );

      if (!channel) {
        channel = await guild.channels.create({
          name: initialNames[counter.key],
          type: ChannelType.GuildVoice,
          parent: category.id,
          permissionOverwrites: overwrites
        });

        console.log(
          `[STATS] Created ${initialNames[counter.key]}`
        );
      } else if (channel.name !== initialNames[counter.key]) {
        await channel.setName(initialNames[counter.key]);
      }
    }

    await updateStats(guild);

    console.log(
      `[STATS] Counters ready in ${guild.name}.`
    );

  } catch (error) {
    console.error("[STATS SETUP ERROR]", error);
  }
}

function setupStats(client) {
  client.once("ready", async () => {
    console.log("[STATS] Starting server counters...");

    for (const guild of client.guilds.cache.values()) {
      // Fetch members so the online count can use cached presences.
      try {
        await guild.members.fetch({
          withPresences: true
        });
      } catch (error) {
        console.error(
          "[STATS] Member/presence fetch failed:",
          error.message
        );
      }

      await setupGuildStats(guild, client);
    }

    setInterval(() => {
      for (const guild of client.guilds.cache.values()) {
        updateStats(guild);
      }
    }, UPDATE_INTERVAL);
  });

  client.on("guildMemberAdd", member => {
    scheduleUpdate(member.guild);
  });

  client.on("guildMemberRemove", member => {
    scheduleUpdate(member.guild);
  });

  client.on("guildMemberUpdate", (oldMember, newMember) => {
    if (oldMember.premiumSince !== newMember.premiumSince) {
      scheduleUpdate(newMember.guild);
    }
  });

  client.on("presenceUpdate", (oldPresence, newPresence) => {
    const guild = newPresence?.guild || oldPresence?.guild;

    if (guild) {
      scheduleUpdate(guild, 30000);
    }
  });

  console.log("[STATS] System loaded.");
}

module.exports = setupStats;
