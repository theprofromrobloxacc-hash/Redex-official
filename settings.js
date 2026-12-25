
const fs = require("fs");
const path = require("path");

const FILE = path.join(__dirname, "server-settings.json");

let settings = {};

function loadSettings() {
  try {
    if (fs.existsSync(FILE)) {
      settings = JSON.parse(fs.readFileSync(FILE, "utf8"));
    }
  } catch (error) {
    console.error("[SETTINGS] Load failed:", error);
    settings = {};
  }
}

function saveSettings() {
  fs.writeFileSync(FILE, JSON.stringify(settings, null, 2));
}

function getChannel(guildId, type, fallback = null) {
  return settings[guildId]?.[type] || fallback;
}

function setChannel(guildId, type, channelId) {
  if (!settings[guildId]) settings[guildId] = {};
  settings[guildId][type] = channelId;
  saveSettings();
}

loadSettings();

module.exports = { getChannel, setChannel };
