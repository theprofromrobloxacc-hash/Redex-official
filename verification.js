
const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

// CHANNELS
const VERIFICATION_CHANNEL_ID = "1551572214527299714";
const PENDING_CHANNEL_ID = "1578983803534319758";
const DECLINE_CHANNEL_ID = "1578983683744858142";
const ACCEPT_CHANNEL_ID = "1578983374113218582";

// MEMBER ROLES
const VERIFIED_ROLE_ID = "1578981294250008596";
const UNVERIFIED_ROLE_ID = "1551572163293618308";

// STAFF ROLES
const STAFF_ROLE_IDS = [
  "1561954995589484574", // Admin
  "1576795138418802818", // Trial Staff
  "1547885672520613898", // Staff
  "1550471795306659923", // Manager
  "1547613281059872811"  // Moderator
];

const pendingRequests = new Map();

const VERIFY_BUTTON_ID = "redex_verify_start";

// CHECK STAFF PERMISSIONS
function isVerificationStaff(member) {
  return STAFF_ROLE_IDS.some(roleId =>
    member.roles.cache.has(roleId)
  );
}

// SEND VERIFICATION PANEL
async function createVerificationPanel(client) {
  const channel = await client.channels
    .fetch(VERIFICATION_CHANNEL_ID)
    .catch(() => null);

  if (!channel) {
    console.log("Verification channel not found.");
    return;
  }

  const messages = await channel.messages.fetch({ limit: 50 });

  const existingPanel = messages.find(message =>
    message.author.id === client.user.id &&
    message.components.some(row =>
      row.components.some(component =>
        component.customId === VERIFY_BUTTON_ID
      )
    )
  );

  if (existingPanel) return;

  const embed = new EmbedBuilder()
    .setColor(0xE53935)
    .setTitle("🔴 Redex Verification")
    .setDescription(
      "Welcome to Redex!\n\n" +
      "Click the button below to submit your verification request.\n\n" +
      "A staff member must approve your request before you can access the server."
    )
    .setFooter({ text: "Redex Official Verification System" })
    .setTimestamp();

  const button = new ButtonBuilder()
    .setCustomId(VERIFY_BUTTON_ID)
    .setLabel("Start Verification")
    .setEmoji("🔐")
    .setStyle(ButtonStyle.Danger);

  const row = new ActionRowBuilder().addComponents(button);

  await channel.send({
    embeds: [embed],
    components: [row]
  });

  console.log("Verification panel created.");
}

// MEMBER JOINS
async function handleMemberJoin(member) {
  if (member.user.bot) return;

  const unverifiedRole = member.guild.roles.cache.get(
    UNVERIFIED_ROLE_ID
  );

  if (!unverifiedRole) {
    console.log("Unverified role not found.");
    return;
  }

  await member.roles.add(
    unverifiedRole,
    "New member awaiting verification"
  ).catch(console.error);
}

// START VERIFICATION REQUEST
async function handleVerifyButton(interaction) {
  if (interaction.user.bot) {
    return interaction.reply({
      content: "Bots cannot verify.",
      ephemeral: true
    });
  }

  const member = await interaction.guild.members
    .fetch(interaction.user.id)
    .catch(() => null);

  if (!member) {
    return interaction.reply({
      content: "Could not find your server membership.",
      ephemeral: true
    });
  }

  if (member.roles.cache.has(VERIFIED_ROLE_ID)) {
    return interaction.reply({
      content: "You are already verified!",
      ephemeral: true
    });
  }

  if (pendingRequests.has(member.id)) {
    return interaction.reply({
      content: "Your verification request is already pending.",
      ephemeral: true
    });
  }

  const pendingChannel = await interaction.guild.channels
    .fetch(PENDING_CHANNEL_ID)
    .catch(() => null);

  if (!pendingChannel) {
    return interaction.reply({
      content: "The pending channel could not be found. Contact staff.",
      ephemeral: true
    });
  }

  pendingRequests.set(member.id, {
    username: member.user.tag,
    submittedAt: Date.now()
  });

  const staffPings = STAFF_ROLE_IDS
    .map(roleId => `<@&${roleId}>`)
    .join(" ");

  const embed = new EmbedBuilder()
    .setColor(0xF1C40F)
    .setTitle("⏳ Verification Pending")
    .setDescription(
      `**Member:** ${member.user}\n` +
      `**Username:** ${member.user.tag}\n` +
      `**User ID:** ${member.id}\n` +
      `**Status:** Awaiting staff response\n` +
      `**Submitted:** <t:${Math.floor(Date.now() / 1000)}:F>\n\n` +
      "**Waiting for:** Admin, Manager, Moderator, Staff or Trial Staff"
    )
    .setFooter({ text: "Redex Verification System" })
    .setTimestamp();

  await pendingChannel.send({
    content: staffPings,
    embeds: [embed],
    allowedMentions: { roles: STAFF_ROLE_IDS }
  });

  await interaction.reply({
    content: "Your verification request has been submitted! Please wait for a staff member to review it.",
    ephemeral: true
  });
}

// ACCEPT VERIFICATION
async function acceptVerification(interaction) {
  if (!isVerificationStaff(interaction.member)) {
    return interaction.reply({
      content: "You do not have permission to approve verifications.",
      ephemeral: true
    });
  }

  const user = interaction.options.getUser("user");

  if (user.bot) {
    return interaction.reply({
      content: "Bots cannot be verified.",
      ephemeral: true
    });
  }

  const member = await interaction.guild.members
    .fetch(user.id)
    .catch(() => null);

  if (!member) {
    return interaction.reply({
      content: "That member is not in this server.",
      ephemeral: true
    });
  }

  if (member.roles.cache.has(VERIFIED_ROLE_ID)) {
    return interaction.reply({
      content: "That member is already verified.",
      ephemeral: true
    });
  }

  try {
    await member.roles.add(VERIFIED_ROLE_ID);
    await member.roles.remove(UNVERIFIED_ROLE_ID);

    pendingRequests.delete(member.id);

    const channel = await interaction.guild.channels
      .fetch(ACCEPT_CHANNEL_ID)
      .catch(() => null);

    if (channel) {
      const embed = new EmbedBuilder()
        .setColor(0x2ECC71)
        .setTitle("✅ Verification Accepted")
        .setDescription(
          `**Member:** ${member.user}\n` +
          `**Approved by:** ${interaction.user}\n` +
          `**Status:** Verified and granted server access`
        )
        .setTimestamp();

      await channel.send({ embeds: [embed] });
    }

    await member.send(
      "🎉 Your Redex verification has been accepted! You can now access the server."
    ).catch(() => null);

    await interaction.reply({
      content: `Successfully verified ${member.user}.`,
      ephemeral: true
    });

  } catch (error) {
    console.error("Verification approval error:", error);

    await interaction.reply({
      content: "I couldn't update that member's roles. Check my Manage Roles permission and role hierarchy.",
      ephemeral: true
    });
  }
}

// DECLINE VERIFICATION
async function declineVerification(interaction) {
  if (!isVerificationStaff(interaction.member)) {
    return interaction.reply({
      content: "You do not have permission to decline verifications.",
      ephemeral: true
    });
  }

  const user = interaction.options.getUser("user");

  if (user.bot) {
    return interaction.reply({
      content: "Bots cannot submit verification requests.",
      ephemeral: true
    });
  }

  const member = await interaction.guild.members
    .fetch(user.id)
    .catch(() => null);

  if (!member) {
    return interaction.reply({
      content: "That member is not in this server.",
      ephemeral: true
    });
  }

  if (member.roles.cache.has(VERIFIED_ROLE_ID)) {
    return interaction.reply({
      content: "That member is already verified.",
      ephemeral: true
    });
  }

  pendingRequests.delete(member.id);

  const channel = await interaction.guild.channels
    .fetch(DECLINE_CHANNEL_ID)
    .catch(() => null);

  if (channel) {
    const embed = new EmbedBuilder()
      .setColor(0xE74C3C)
      .setTitle("❌ Verification Declined")
      .setDescription(
        `**Member:** ${member.user}\n` +
        `**Declined by:** ${interaction.user}\n` +
        "**Status:** Remains unverified"
      )
      .setTimestamp();

    await channel.send({ embeds: [embed] });
  }

  await member.send(
    "Your Redex verification request was declined. Please contact the staff team if you need assistance."
  ).catch(() => null);

  await interaction.reply({
    content: `Declined the verification request for ${member.user}.`,
    ephemeral: true
  });
}

// CONNECT THE VERIFICATION SYSTEM
function setupVerification(client) {
  client.once("ready", () => {
    createVerificationPanel(client).catch(console.error);
  });

  client.on("guildMemberAdd", handleMemberJoin);

  client.on("interactionCreate", async interaction => {
    if (
  interaction.commandName === "decline" &&
  interaction.channelId === "1578983374113218582"
) {
  return interaction.reply({
    content: "You cannot use /decline in the Accept channel.",
    ephemeral: true
  });
    }
    try {
      if (interaction.isButton()) {
        if (interaction.customId === VERIFY_BUTTON_ID) {
          return handleVerifyButton(interaction);
        }
      }

      if (!interaction.isChatInputCommand()) return;

      if (
        interaction.commandName === "accept" &&
        interaction.options.getSubcommand() === "verification"
      ) {
        return acceptVerification(interaction);
      }

      if (
        interaction.commandName === "decline" &&
        interaction.options.getSubcommand() === "verification"
      ) {
        return declineVerification(interaction);
      }

    } catch (error) {
      console.error("Verification system error:", error);

      if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
        await interaction.reply({
          content: "Something went wrong with verification. Please contact staff.",
          ephemeral: true
        }).catch(() => null);
      }
    }
  });

  console.log("Redex verification system loaded.");
}

module.exports = setupVerification;

