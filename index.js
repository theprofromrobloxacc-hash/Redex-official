
const {
  Client,
  GatewayIntentBits,
  EmbedBuilder
} = require("discord.js");
let setupVerification;

try {
  setupVerification = require("./verification");
  console.log("Verification module loaded successfully.");
} catch (error) {
  console.error("VERIFICATION MODULE LOAD FAILED:", error);
  throw error;
}

const express = require("express");
const { handleCommand, handleMessage } = require("./handlers");
const commands = require("./commands");

// ==========================================
// EXPRESS SERVER
// ==========================================

const app = express();
const PORT = process.env.PORT || 3000;

app.get("/", (req, res) => {
  res.send("Redex Official is online!");
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("Redex Official server started.");
});

// ==========================================
// DISCORD CLIENT
// ==========================================

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ]
});

setupVerification(client);

// ==========================================
// SETTINGS
// ==========================================

const CHAT_CHANNEL_ID = "1572516274339188778";
const WELCOME_CHANNEL_ID = "1550474487647174726";
const GOODBYE_CHANNEL_ID = "1551573742268719215";

const WELCOME_BANNER_URL = "";

const MODEL = "openai/gpt-oss-20b";

const conversations = new Map();

// ==========================================
// REDEX PERSONALITY
// ==========================================

const SYSTEM_PROMPT = `
You are Redex Official, the friend of a gaming Discord community.

YOUR PERSONALITY:
- Talk like a normal online friend.
- Be funny, casual, confident and expressive.
- Use natural internet slang.
- Make jokes and playful roasts.
- Have your own opinions.
- Understand sarcasm, memes and internet humour.
- Sometimes disagree with people.
- Never sound like customer support.
- Never give robotic generic responses.
- Don't constantly introduce yourself.
- Never claim to literally be a human if directly asked.

FRIENDSHIP:
- Remember recent conversations.
- React to the actual message.
- Ask natural follow-up questions.
- Don't repeat yourself.
- If someone apologizes, forgive them naturally.
- Don't stay angry after a genuine apology.

MESSAGE STYLE:
- Usually 1 to 3 sentences.
- Aim for under 45 words.
- Use Discord texting style.
- Only write longer answers when needed.

You are Redex Official.
You belong to the Redex community.
`;

// ==========================================
// GROQ AI
// ==========================================

async function askGroq(history) {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is missing");
  }

  const response = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          {
            role: "system",
            content: SYSTEM_PROMPT
          },
          ...history
        ],
        reasoning_effort: "low",
        max_completion_tokens: 180
      })
    }
  );

  const data = await response.json();

  if (!response.ok) {
    console.error("Groq error:", response.status, data);
    throw new Error(`Groq HTTP ${response.status}`);
  }

  const answer =
    data.choices?.[0]?.message?.content?.trim();

  if (!answer) {
    throw new Error("Groq returned an empty answer");
  }

  return answer;
}

// ==========================================
// BOT READY
// ==========================================

client.once("ready", async () => {
  console.log(`Redex Official online as ${client.user.tag}`);

  try {
    await client.application.commands.set(
      commands.map(command => command.toJSON())
    );

    console.log(`${commands.length} slash commands registered.`);
  } catch (error) {
    console.error("Command registration failed:", error);
  }
});

// ==========================================
// WELCOME SYSTEM
// ==========================================

client.on("guildMemberAdd", async member => {
  try {
    const channel = await member.guild.channels
      .fetch(WELCOME_CHANNEL_ID)
      .catch(() => null);

    if (!channel || !channel.isTextBased()) {
      console.error("Welcome channel not found.");
      return;
    }

    const memberCount = member.guild.memberCount;

    const embed = new EmbedBuilder()
      .setColor(0xE50914)
      .setAuthor({
        name: "REDEX OFFICIAL • NEW MEMBER",
        iconURL: client.user.displayAvatarURL()
      })
      .setTitle(
        `WELCOME TO REDEX, ${member.user.username.toUpperCase()}!`
      )
      .setDescription(
        `We're excited to welcome you to **Redex Official!** 🎉\n\n` +
        `You've just joined a growing community of gamers and creators. ` +
        `Whether you're here to explore, chat, share experiences or discover ` +
        `what Redex has to offer, we're happy to have you with us.\n\n` +
        `**YOUR JOURNEY STARTS HERE**\n` +
        `Take a moment to explore the server and get comfortable. ` +
        `There's plenty to discover, so don't be shy about joining the conversation!\n\n` +
        `**GET STARTED:**\n` +
        `📖 Read the server rules and guidelines.\n` +
        `👋 Introduce yourself to the community.\n` +
        `📢 Keep up with announcements and updates.\n` +
        `🎮 Explore the gaming and community channels.\n` +
        `⭐ Chat with members and earn XP through Redex's leveling system.\n\n` +
        `We're glad you're here. Make yourself at home! ❤️`
      )
      .setThumbnail(
        client.user.displayAvatarURL({ size: 256 })
      )
      .addFields(
        {
          name: "👤 MEMBER NUMBER",
          value: `#${memberCount.toLocaleString()}`,
          inline: true
        },
        {
          name: "🌐 TOTAL MEMBERS",
          value: `${memberCount.toLocaleString()} members`,
          inline: true
        },
        {
          name: "🔴 COMMUNITY",
          value: "Redex Official",
          inline: false
        }
      )
      .setFooter({
        text: "REDEX OFFICIAL • WELCOME SYSTEM"
      })
      .setTimestamp();

    if (WELCOME_BANNER_URL) {
      embed.setImage(WELCOME_BANNER_URL);
    }

    await channel.send({
      content: `🎊 Welcome to Redex Official, ${member}!`,
      embeds: [embed],
      allowedMentions: {
        users: [member.id]
      }
    });

    console.log(`Welcomed ${member.user.tag} to the server.`);

  } catch (error) {
    console.error("Welcome system error:", error);
  }
});

// ==========================================
// GOODBYE SYSTEM
// ==========================================

client.on("guildMemberRemove", async member => {
  try {
    const channel = await member.guild.channels
      .fetch(GOODBYE_CHANNEL_ID)
      .catch(() => null);

    if (!channel || !channel.isTextBased()) {
      console.error("Goodbye channel not found.");
      return;
    }

    const memberCount = member.guild.memberCount;

    const goodbyeEmbed = new EmbedBuilder()
      .setColor(0xB00000)
      .setAuthor({
        name: "REDEX OFFICIAL • MEMBER DEPARTURE",
        iconURL: client.user.displayAvatarURL()
      })
      .setTitle("👋 SOMEONE HAS LEFT REDEX")
      .setDescription(
        `**${member.user.username}** has left the Redex community.\n\n` +
        `We're sorry to see you go. Thank you for being part of Redex Official.\n\n` +
        `Every member makes this community what it is, and you'll always be welcome back. ❤️`
      )
      .setThumbnail(
        member.user.displayAvatarURL({ size: 256 })
      )
      .addFields(
        {
          name: "👤 MEMBER",
          value: member.user.tag,
          inline: true
        },
        {
          name: "🌐 MEMBERS REMAINING",
          value: `${memberCount.toLocaleString()} members`,
          inline: true
        },
        {
          name: "🔴 COMMUNITY",
          value: "Redex Official",
          inline: false
        }
      )
      .setFooter({
        text: "REDEX OFFICIAL • GOODBYE SYSTEM"
      })
      .setTimestamp();

    await channel.send({
      embeds: [goodbyeEmbed]
    });

    console.log(`Goodbye message sent for ${member.user.tag}.`);

  } catch (error) {
    console.error("Goodbye system error:", error);
  }
});

// ==========================================
// SLASH COMMAND SYSTEM
// ==========================================


client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  console.log(`Received command: ${interaction.commandName}`);

  // Verification commands are handled by verification.js
  if (
    interaction.commandName === "accept" ||
    interaction.commandName === "decline"
  ) {
    return;
  }

  try {
    if (interaction.commandName === "ping") {
      await interaction.reply(
        "🔴 Redex is online! Systems operational."
      );
      return;
    }

    await handleCommand(interaction);

  } catch (error) {
    console.error("Command error:", error);

    const reply = {
      content: "Something went wrong while running that command ",
      ephemeral: true
    };

    if (interaction.deferred || interaction.replied) {
      await interaction.followUp(reply).catch(console.error);
    } else {
      await interaction.reply(reply).catch(console.error);
    }
  }
});


// ==========================================
// MESSAGE SYSTEM + LEVELING
// ==========================================

client.on("messageCreate", async message => {
  if (message.author.bot || !message.guild) return;

  try {
    await handleMessage(message);
  } catch (error) {
    console.error("Message handler error:", error);
  }

  if (message.channelId !== CHAT_CHANNEL_ID) return;

  const playerMessage = message.content
    .replace(/<@!?\d+>/g, "")
    .trim();

  if (!playerMessage) return;

  const userId = message.author.id;
  const key = `${message.guildId}:${userId}`;

  const history = conversations.get(key) || [];

  history.push({
    role: "user",
    content: `${message.author.username}: ${playerMessage}`
  });

  while (history.length > 6) {
    history.shift();
  }

  try {
    await message.channel.sendTyping();

    const reply = await askGroq(history);

    history.push({
      role: "assistant",
      content: reply
    });

    conversations.set(key, history);

    await message.reply(reply.slice(0, 1900));

  } catch (error) {
    console.error("REDEX AI ERROR:", error);

    await message.reply(
      "My brain just lagged 💀 Give me a sec."
    ).catch(console.error);
  }
});

// ==========================================
// DISCORD LOGIN
// ==========================================

if (!process.env.DISCORD_TOKEN) {
  console.error("DISCORD_TOKEN is missing from Render!");
} else {
  client.login(process.env.DISCORD_TOKEN).catch(error => {
    console.error("Discord login error:", error);
  });
}
