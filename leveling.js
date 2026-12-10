
const { EmbedBuilder } = require("discord.js");

// ==========================================
// REDEX LEVELING SETTINGS
// ==========================================

const XP_PER_MESSAGE = 5;
const XP_PER_LEVEL = 100;
const MAX_LEVEL = 5_000_000;

const LEVEL_LOG_CHANNEL = "1546841382407249970";
const LEVEL_UP_IMAGE_URL = "";

// ==========================================
// GITHUB STORAGE SETTINGS
// ==========================================

const GITHUB_API = "https://api.github.com";

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const GITHUB_REPO = process.env.GITHUB_REPO;
const GITHUB_BRANCH = process.env.GITHUB_BRANCH || "main";
const GITHUB_FILE_PATH =
  process.env.GITHUB_FILE_PATH || "data/levels.json";

const SAVE_DELAY = 30_000;

const xp = new Map();

let fileSha = null;
let initialized = false;
let dirty = false;
let saveTimer = null;
let saveQueue = Promise.resolve();

// ==========================================
// LEVEL CALCULATIONS
// ==========================================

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

function getMaximumXP() {
  return MAX_LEVEL * XP_PER_LEVEL - 1;
}

// ==========================================
// GITHUB REQUESTS
// ==========================================

function githubHeaders() {
  return {
    Authorization: `Bearer ${GITHUB_TOKEN}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json"
  };
}

function getFileUrl() {
  return `${GITHUB_API}/repos/${GITHUB_REPO}/contents/${GITHUB_FILE_PATH}`;
}

async function fetchGitHubFile() {
  const response = await fetch(
    `${getFileUrl()}?ref=${encodeURIComponent(GITHUB_BRANCH)}`,
    {
      method: "GET",
      headers: githubHeaders()
    }
  );

  if (response.status === 404) {
    fileSha = null;
    return {};
  }

  if (!response.ok) {
    throw new Error(
      `GitHub download failed: HTTP ${response.status}`
    );
  }

  const data = await response.json();

  if (!data.content) {
    throw new Error("GitHub XP file has no content.");
  }

  fileSha = data.sha;

  const decoded = Buffer.from(
    data.content.replace(/\n/g, ""),
    "base64"
  ).toString("utf8");

  return JSON.parse(decoded);
}

// ==========================================
// INITIALIZE XP DATABASE
// ==========================================

async function initializeLeveling() {
  if (initialized) return;

  if (!GITHUB_TOKEN || !GITHUB_REPO) {
    console.warn(
      "GitHub XP storage is not configured. XP is currently memory-only."
    );

    initialized = true;
    return;
  }

  try {
    console.log("Loading Redex XP database from GitHub...");

    const savedData = await fetchGitHubFile();

    xp.clear();

    for (const [key, value] of Object.entries(savedData)) {
      const amount = Number(value);

      if (
        Number.isSafeInteger(amount) &&
        amount >= 0
      ) {
        xp.set(key, Math.min(amount, getMaximumXP()));
      }
    }

    initialized = true;

    console.log(
      `Loaded ${xp.size} XP records from GitHub.`
    );

    if (!fileSha) {
      dirty = true;
      await flushLeveling();
    }

  } catch (error) {
    console.error("XP database initialization failed:", error);
    throw error;
  }
}

// ==========================================
// SCHEDULE SAVES
// ==========================================

function scheduleSave() {
  if (!GITHUB_TOKEN || !GITHUB_REPO) return;

  dirty = true;

  if (saveTimer) {
    clearTimeout(saveTimer);
  }

  saveTimer = setTimeout(() => {
    saveTimer = null;

    flushLeveling().catch(error => {
      console.error("Automatic XP save failed:", error);
    });
  }, SAVE_DELAY);

  if (saveTimer.unref) {
    saveTimer.unref();
  }
}

// ==========================================
// SAVE XP TO GITHUB
// ==========================================

async function uploadXPFile() {
  if (!dirty) return;

  if (!GITHUB_TOKEN || !GITHUB_REPO) {
    console.warn("Cannot save XP: GitHub settings are missing.");
    return;
  }

  const snapshot = Object.fromEntries(xp);
  const content = Buffer.from(
    JSON.stringify(snapshot, null, 2)
  ).toString("base64");

  const body = {
    message: "Update Redex leveling database",
    content,
    branch: GITHUB_BRANCH
  };

  if (fileSha) {
    body.sha = fileSha;
  }

  let response = await fetch(getFileUrl(), {
    method: "PUT",
    headers: githubHeaders(),
    body: JSON.stringify(body)
  });

  // Refresh the file SHA and retry once if GitHub reports a conflict.
  if (response.status === 409 || response.status === 422) {
    const latest = await fetchGitHubFile();

    // Preserve the current in-memory XP records.
    const currentSnapshot = Object.fromEntries(xp);

    for (const [key, value] of Object.entries(latest)) {
      if (!(key in currentSnapshot)) {
        const amount = Number(value);

        if (Number.isSafeInteger(amount) && amount >= 0) {
          currentSnapshot[key] = amount;
        }
      }
    }

    const retryContent = Buffer.from(
      JSON.stringify(currentSnapshot, null, 2)
    ).toString("base64");

    const retryBody = {
      message: "Update Redex leveling database",
      content: retryContent,
      branch: GITHUB_BRANCH
    };

    if (fileSha) {
      retryBody.sha = fileSha;
    }

    response = await fetch(getFileUrl(), {
      method: "PUT",
      headers: githubHeaders(),
      body: JSON.stringify(retryBody)
    });
  }

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `GitHub upload failed: HTTP ${response.status} ${errorText}`
    );
  }

  const result = await response.json();

  fileSha = result.content?.sha || fileSha;
  dirty = false;

  console.log("Redex XP database saved to GitHub.");
}

function flushLeveling() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }

  saveQueue = saveQueue
    .catch(() => {})
    .then(() => uploadXPFile());

  return saveQueue;
}

// ==========================================
// XP AWARDING
// ==========================================

async function awardXP(message) {
  if (!message.guild || message.author.bot) return;

  const key = `${message.guild.id}:${message.author.id}`;

  const oldXP = xp.get(key) || 0;
  const oldLevel = getLevel(oldXP);

  if (oldLevel >= MAX_LEVEL) return;

  const newXP = Math.min(
    oldXP + XP_PER_MESSAGE,
    getMaximumXP()
  );

  xp.set(key, newXP);

  scheduleSave();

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
      .setThumbnail(
        message.author.displayAvatarURL({ size: 256 })
      )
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

// ==========================================
// GET USER XP
// ==========================================

function getUserXP(guildId, userId) {
  return xp.get(`${guildId}:${userId}`) || 0;
}

// ==========================================
// SET USER LEVEL
// ==========================================

async function setUserLevel(guildId, userId, level) {
  if (
    !Number.isInteger(level) ||
    level < 1 ||
    level > MAX_LEVEL
  ) {
    throw new Error("Invalid level.");
  }

  const totalXP = (level - 1) * XP_PER_LEVEL;

  xp.set(`${guildId}:${userId}`, totalXP);

  scheduleSave();

  return totalXP;
}

// ==========================================
// RESET USER XP
// ==========================================

async function resetUserXP(guildId, userId) {
  xp.set(`${guildId}:${userId}`, 0);

  scheduleSave();

  return true;
}

// ==========================================
// LEADERBOARD
// ==========================================

function getLeaderboard(guildId, limit = 10) {
  const prefix = `${guildId}:`;

  return [...xp.entries()]
    .filter(([key]) => key.startsWith(prefix))
    .map(([key, amount]) => ({
      userId: key.slice(prefix.length),
      xp: amount
    }))
    .sort((a, b) => b.xp - a.xp)
    .slice(0, limit);
}

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  awardXP,
  getLevel,
  getXPForNextLevel,
  getUserXP,
  setUserLevel,
  resetUserXP,
  getLeaderboard,
  initializeLeveling,
  flushLeveling,
  MAX_LEVEL
};
