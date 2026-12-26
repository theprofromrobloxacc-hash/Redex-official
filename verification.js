
const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionsBitField
} = require("discord.js");

// CHANNELS
const VERIFICATION_CHANNEL_ID = "1585491362990661763";
const RULES_CHANNEL_ID = "1547187286934949939";
const PENDING_CHANNEL_ID = "1578983803534319758";
const DECLINE_CHANNEL_ID = "1578983683744858142";
const ACCEPT_CHANNEL_ID = "1578983374113218582";

// MEMBER ROLES
const VERIFIED_ROLE_ID = "1578981294250008596";
const UNVERIFIED_ROLE_ID = "1551572163293618308";

// STAFF ROLES
const STAFF_ROLE_IDS = [
  "1561954995589484574",
  "1576795138418802818",
  "1547885672520613898",
  "1550471795306659923",
  "1547613281059872811"
];

const VERIFY_BUTTON_ID = "redex_verify_start";
const pendingRequests = new Map();

// CHECK STAFF
function isVerificationStaff(member) {
  if (!member) return false;

  return STAFF_ROLE_IDS.some(roleId =>
    member.roles.cache.has(roleId)
  );
}

// CONFIGURE UNVERIFIED CHANNEL ACCESS
async function configureChannelAccess(guild) {
  const unverifiedRole = await guild.roles
    .fetch(UNVERIFIED_ROLE_ID)
    .catch(() => null);

  if (!unverifiedRole) {
    console.error("[VERIFY] Unverified role not found.");
    return;
  }

  const allowedChannels = [
    RULES_CHANNEL_ID,
    VERIFICATION_CHANNEL_ID
  ];

  console.log("[VERIFY] Configuring unverified channel access...");

  const channels = await guild.channels.fetch();

  for (const [id, channel] of channels) {
    if (!channel || !channel.permissionOverwrites) continue;

    try {
      const canView = allowedChannels.includes(id);

      await channel.permissionOverwrites.edit(
        unverifiedRole,
        {
          ViewChannel: canView,
          ReadMessageHistory: canView
        },
        {
          reason: "Redex verification access control"
        }
      );
    } catch (error) {
      console.error(
        `[VERIFY] Could not update permissions for ${channel.name}:`,
        error.message
      );
    }
  }

  console.log("[VERIFY] Unverified channel access configured.");
}

// SEND VERIFICATION PANEL
async function createVerificationPanel(client) {
  try {
    const channel = await client.channels
      .fetch(VERIFICATION_CHANNEL_ID)
      .catch(() => null);

    if (!channel || !channel.isTextBased()) {
      console.error("[VERIFY] Verification channel not found.");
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

    if (existingPanel) {
      console.log("[VERIFY] Panel already exists.");
      return;
    }

    const embed = new EmbedBuilder()
      .setColor(0xE53935)
      .setTitle("Redex Verification")
      .setDescription(
        "Welcome to Redex!\n\n" +
        "Click the button below to submit your verification request.\n\n" +
        "A staff member must approve your request before you can access the server."
      )
      .setFooter({
        text: "Redex Official Verification System"
      })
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

    console.log("[VERIFY] Panel created.");
  } catch (error) {
    console.error("[VERIFY PANEL ERROR]", error);
  }
}

// MEMBER JOINS
async function handleMemberJoin(member) {
  if (member.user.bot) return;

  try {
    await member.roles.add(
      UNVERIFIED_ROLE_ID,
      "New member awaiting verification"
    );

    console.log(
      `[VERIFY] Unverified role assigned to ${member.user.tag}`
    );
  } catch (error) {
    console.error("[VERIFY JOIN ERROR]", error);
  }
}

// START VERIFICATION
async function handleVerifyButton(interaction) {
  await interaction.deferReply({ ephemeral: true });

  try {
    const member = await interaction.guild.members.fetch(
      interaction.user.id
    );

    if (member.roles.cache.has(VERIFIED_ROLE_ID)) {
      return interaction.editReply({
        content: "You are already verified!"
      });
    }

    if (!member.roles.cache.has(UNVERIFIED_ROLE_ID)) {
      return interaction.editReply({
        content: "Your Unverified role is missing. Please contact staff."
      });
    }

    if (pendingRequests.has(member.id)) {
      return interaction.editReply({
        content: "Your verification request is already pending."
      });
    }

    const pendingChannel = await interaction.guild.channels
      .fetch(PENDING_CHANNEL_ID)
      .catch(() => null);

    if (!pendingChannel || !pendingChannel.isTextBased()) {
      return interaction.editReply({
        content: "The pending channel could not be found. Contact staff."
      });
    }

    const submittedAt = Date.now();

    const staffPings = STAFF_ROLE_IDS
      .map(roleId => `<@&${roleId}>`)
      .join(" ");

    const embed = new EmbedBuilder()
      .setColor(0xF1C40F)
      .setTitle("Verification Pending")
      .setDescription(
        `**Member:** ${member.user}\n` +
        `**Username:** ${member.user.tag}\n` +
        `**User ID:** ${member.id}\n` +
        "**Status:** Awaiting staff response\n" +
        `**Submitted:** <t:${Math.floor(submittedAt / 1000)}:F>`
      )
      .setFooter({
        text: "Redex Verification System"
      })
      .setTimestamp();

    await pendingChannel.send({
      content: staffPings,
      embeds: [embed],
      allowedMentions: {
        roles: STAFF_ROLE_IDS
      }
    });

    pendingRequests.set(member.id, {
      username: member.user.tag,
      submittedAt
    });

    return interaction.editReply({
      content: "Your verification request has been submitted! Please wait for staff."
    });
  } catch (error) {
    console.error("[VERIFY BUTTON ERROR]", error);

    return interaction.editReply({
      content: "Something went wrong submitting your request."
    }).catch(() => null);
  }
}

// ACCEPT VERIFICATION
async function acceptVerification(interaction) {
  await interaction.deferReply({ ephemeral: true });

  try {
    if (!isVerificationStaff(interaction.member)) {
      return interaction.editReply({
        content: "You do not have permission to approve verifications."
      });
    }

    const user = interaction.options.getUser("user");

    if (user.bot) {
      return interaction.editReply({
        content: "Bots cannot be verified."
      });
    }

    const member = await interaction.guild.members
      .fetch(user.id)
      .catch(() => null);

    if (!member) {
      return interaction.editReply({
        content: "That member is not in this server."
      });
    }

    if (member.roles.cache.has(VERIFIED_ROLE_ID)) {
      return interaction.editReply({
        content: "That member is already verified."
      });
    }

    await member.roles.add(VERIFIED_ROLE_ID);
    await member.roles.remove(UNVERIFIED_ROLE_ID);

    pendingRequests.delete(member.id);

    const channel = await interaction.guild.channels
      .fetch(ACCEPT_CHANNEL_ID)
      .catch(() => null);

    if (channel && channel.isTextBased()) {
      const embed = new EmbedBuilder()
        .setColor(0x2ECC71)
        .setTitle("Verification Accepted")
        .setDescription(
          `**Member:** ${member.user}\n` +
          `**Approved by:** ${interaction.user}\n` +
          "**Status:** Verified"
        )
        .setTimestamp();

      await channel.send({ embeds: [embed] });
    }

    await member.send(
      "Your Redex verification has been accepted! Welcome to the server."
    ).catch(() => null);

    return interaction.editReply({
      content: `Successfully verified ${member.user}.`
    });
  } catch (error) {
    console.error("[VERIFY APPROVAL ERROR]", error);

    return interaction.editReply({
      content: "I couldn't update the member's roles. Check my Manage Roles permission and role hierarchy."
    }).catch(() => null);
  }
}

// DECLINE VERIFICATION
async function declineVerification(interaction) {
  await interaction.deferReply({ ephemeral: true });

  try {
    if (!isVerificationStaff(interaction.member)) {
      return interaction.editReply({
        content: "You do not have permission to decline verifications."
      });
    }

    const user = interaction.options.getUser("user");

    if (user.bot) {
      return interaction.editReply({
        content: "Bots cannot submit verification requests."
      });
    }

    const member = await interaction.guild.members
      .fetch(user.id)
      .catch(() => null);

    if (!member) {
      return interaction.editReply({
        content: "That member is not in this server."
      });
    }

    if (member.roles.cache.has(VERIFIED_ROLE_ID)) {
      return interaction.editReply({
        content: "That member is already verified."
      });
    }

    pendingRequests.delete(member.id);

    const channel = await interaction.guild.channels
      .fetch(DECLINE_CHANNEL_ID)
      .catch(() => null);

    if (channel && channel.isTextBased()) {
      const embed = new EmbedBuilder()
        .setColor(0xE74C3C)
        .setTitle("Verification Declined")
        .setDescription(
          `**Member:** ${member.user}\n` +
          `**Declined by:** ${interaction.user}\n` +
          "**Status:** Remains unverified"
        )
        .setTimestamp();

      await channel.send({ embeds: [embed] });
    }

    await member.send(
      "Your Redex verification request was declined. Please contact staff if you need assistance."
    ).catch(() => null);

    return interaction.editReply({
      content: `Declined the verification request for ${member.user}.`
    });
  } catch (error) {
    console.error("[VERIFY DECLINE ERROR]", error);

    return interaction.editReply({
      content: "Something went wrong while declining this verification."
    }).catch(() => null);
  }
}

// INITIALIZE VERIFICATION
function setupVerification(client) {
  client.once("ready", async () => {
    const guild = client.guilds.cache.first();

    if (!guild) {
      console.error("[VERIFY] Server not found.");
      return;
    }

    await configureChannelAccess(guild);
    await createVerificationPanel(client);
  });

  client.on("guildMemberAdd", handleMemberJoin);

  client.on("channelCreate", async channel => {
    if (!channel.guild) return;

    const role = await channel.guild.roles
      .fetch(UNVERIFIED_ROLE_ID)
      .catch(() => null);

    if (!role) return;

    const canView = [
      RULES_CHANNEL_ID,
      VERIFICATION_CHANNEL_ID
    ].includes(channel.id);

    await channel.permissionOverwrites.edit(role, {
      ViewChannel: canView,
      ReadMessageHistory: canView
    }).catch(error => {
      console.error("[VERIFY CHANNEL CREATE ERROR]", error);
    });
  });

  client.on("interactionCreate", async interaction => {
    try {
      if (interaction.isButton()) {
        if (interaction.customId === VERIFY_BUTTON_ID) {
          return await handleVerifyButton(interaction);
        }
        return;
      }

      if (!interaction.isChatInputCommand()) return;

      if (
        interaction.commandName === "accept" &&
        interaction.options.getSubcommand() === "verification"
      ) {
        return await acceptVerification(interaction);
      }

      if (
        interaction.commandName === "decline" &&
        interaction.options.getSubcommand() === "verification"
      ) {
        return await declineVerification(interaction);
      }
    } catch (error) {
      console.error("[VERIFICATION SYSTEM ERROR]", error);

      if (interaction.isRepliable()) {
        if (interaction.deferred) {
          await interaction.editReply({
            content: "Something went wrong with verification."
          }).catch(() => null);
        } else if (!interaction.replied) {
          await interaction.reply({
            content: "Something went wrong with verification.",
            ephemeral: true
          }).catch(() => null);
        }
      }
    }
  });

  console.log("[VERIFY] Redex verification system loaded.");
}

module.exports = setupVerification;
