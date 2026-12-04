
const {
  Client,
  GatewayIntentBits
} = require("discord.js");

const express = require("express");
const { handleCommand, handleMessage } = require("./handlers");
const commands = require("./commands");

const app = express();
const PORT = process.env.PORT || 3000;

app.get("/", (req, res) => {
  res.send("Redex Official is online!");
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("Redex Official server started.");
});

// DISCORD
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const CHAT_CHANNEL_ID = "1572516274339188778";

// GROQ
const MODEL = "openai/gpt-oss-20b";

const conversations = new Map();

// PERSONALITY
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

// GROQ REQUEST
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

// BOT ONLINE
client.once("ready", async () => {
  console.log(`Redex Official online as ${client.user.tag}`);

  // REGISTER SLASH COMMANDS
  try {
    await client.application.commands.set(
      commands.map(command => command.toJSON())
    );

    console.log(`${commands.length} slash commands registered.`);
  } catch (error) {
    console.error("Command registration failed:", error);
  }
});

// SLASH COMMAND SYSTEM
client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  try {
    await handleCommand(interaction);
  } catch (error) {
    console.error("Command error:", error);

    const reply = {
      content: "Something went wrong while running that command 😭",
      ephemeral: true
    };

    if (interaction.deferred || interaction.replied) {
      await interaction.followUp(reply).catch(console.error);
    } else {
      await interaction.reply(reply).catch(console.error);
    }
  }
});

// MESSAGE SYSTEM
client.on("messageCreate", async message => {
  if (message.author.bot || !message.guild) return;

  // RUN LEVELING, ANTI-SPAM AND OTHER MESSAGE HANDLERS
  try {
    await handleMessage(message);
  } catch (error) {
    console.error("Message handler error:", error);
  }

  // AI CHAT ONLY IN THE CONFIGURED CHANNEL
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

// DISCORD LOGIN
client.login(process.env.DISCORD_TOKEN).catch(error => {
  console.error("Discord login error:", error);
});
