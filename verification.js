
const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

// ================================
// REDEX OFFICIAL VERIFICATION
// ================================

const CHANNELS = {
  verification: "1585491362990661763",
  rules: "1547187286934949939",
  pending: "1578983803534319758",
  decline: "1578983683744858142",
  accept: "1578983374113218582"
};

const ROLES = {
  verified: "1578981294250008596",
  unverified: "1551572163293618308"
};

const STAFF_ROLES = [
  "1561954995589484574",
  "1576795138418802818",
  "1547885672520613898",
  "1550471795306659923",
  "1547613281059872811"
];

const VERIFY_BUTTON_ID = "redex_verify_start";

// Stores pending requests while the bot is running.
const pendingRequests = new Map();

// ================================
// EMBEDS
// ================================

function createEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(0xE50914)
    .setTitle(title)
    .setDescription(description)
    .setTimestamp();
}

// ================================
// STAFF CHECK
// ================================

function isStaff(member) {
  if (!member) return false;

  return STAFF_ROLES.some(roleId =>
    member.roles.cache.has(roleId)
  );
}

// ================================
// CHANNEL ACCESS
// ================================

async function configureChannelAccess(guild) {
  try {
    const channels = await guild.channels.fetch();

    for (const channel of channels.values()) {
      if (!channel) continue;
      if (!channel.permissionOverwrites) continue;

      const canView =
        channel.id === CHANNELS.rules ||
        channel.id === CHANNELS.verification;

      await channel.permissionOverwrites.edit(
        ROLES.unverified,
        {
          ViewChannel: canView,
          ReadMessageHistory: canView
        }
      ).catch(error => {
        console.error(
          `[VERIFICATION ACCESS] ${channel.name}:`,
          error.message
        );
      });
    }

    console.log(
      `[VERIFICATION] Channel access configured in ${guild.name}`
    );

  } catch (error) {
    console.error(
      "[VERIFICATION ACCESS ERROR]",
      error
    );
  }
}

// ================================
// VERIFICATION PANEL
// ================================

async function createVerificationPanel(guild) {
  try {
    const channel = await guild.channels.fetch(
      CHANNELS.verification
    );

    if (!channel) {
      console.log("[VERIFICATION] Verification channel not found.");
      return;
    }

    const messages = await channel.messages.fetch({
      limit: 30
    });

    const existingPanel = messages.find(message =>
      message.author.id === guild.client.user.id &&
      message.components.some(row =>
        row.components.some(component =>
          component.customId === VERIFY_BUTTON_ID
        )
      )
    );

    if (existingPanel) {
      console.log("[VERIFICATION] Existing panel found.");
      return;
    }

    const button = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(VERIFY_BUTTON_ID)
        .setLabel("Verify")
        .setStyle(ButtonStyle.Danger)
    );

    const embed = createEmbed(
      "REDEX OFFICIAL • VERIFICATION",
      "Click the button below to begin verification.\n\n" +
      "After submitting, your request will be sent to our staff team.\n\n" +
      "Please wait for a staff member to review your request."
    );

    await channel.send({
      embeds: [embed],
      components: [button]
    });

    console.log("[VERIFICATION] Panel created.");

  } catch (error) {
    console.error(
      "[VERIFICATION PANEL ERROR]",
      error
    );
  }
}

// ================================
// VERIFY BUTTON
// ================================

async function handleVerifyButton(interaction) {
  const member = interaction.member;
  const guild = interaction.guild;

  if (!guild || !member) return;

  if (member.roles.cache.has(ROLES.verified)) {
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

  try {
    const pendingChannel = await guild.channels.fetch(
      CHANNELS.pending
    );

    if (!pendingChannel) {
      return interaction.reply({
        content: "The pending verification channel could not be found.",
        ephemeral: true
      });
    }

    const submittedAt = Math.floor(Date.now() / 1000);

    const embed = createEmbed(
      "NEW VERIFICATION REQUEST",
      [
        `**Member:** <@${member.id}>`,
        `**Username:** ${member.user.tag}`,
        `**User ID:** ${member.id}`,
        "",
        `**Submitted:** <t:${submittedAt}:F>`,
        `**Waiting time:** <t:${submittedAt}:R>`,
        "",
        "Status: Awaiting staff review."
      ].join("\n")
    );

    const pendingMessage = await pendingChannel.send({
      content: `<@${member.id}>`,
      embeds: [embed],
      allowedMentions: {
        users: [member.id]
      }
    });

    pendingRequests.set(member.id, {
      username: member.user.tag,
      submittedAt,
      messageId: pendingMessage.id
    });

    await interaction.reply({
      content: "Your verification request has been submitted. Please wait for staff.",
      ephemeral: true
    });

    console.log(
      `[VERIFICATION] ${member.user.tag} submitted a request.`
    );

  } catch (error) {
    console.error(
      "[VERIFY BUTTON ERROR]",
      error
    );

    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({
        content: "Something went wrong while submitting your request.",
        ephemeral: true
      }).catch(() => {});
    }
  }
}

// ================================
// ACCEPT VERIFICATION
// ================================

async function acceptVerification(interaction) {
  if (!interaction.guild) return;

  if (!isStaff(interaction.member)) {
    return interaction.reply({
      content: "You do not have permission to approve verification.",
      ephemeral: true
    });
  }

  const targetUser = interaction.options.getUser("user");

  if (!targetUser) {
    return interaction.reply({
      content: "Please select a member.",
      ephemeral: true
    });
  }

  await interaction.deferReply({
    ephemeral: true
  });

  try {
    const guild = interaction.guild;

    const member = await guild.members.fetch(
      targetUser.id
    );

    await member.roles.add(ROLES.verified);
    await member.roles.remove(ROLES.unverified);

    const acceptChannel = await guild.channels.fetch(
      CHANNELS.accept
    );

    if (acceptChannel) {
      const embed = createEmbed(
        "VERIFICATION APPROVED",
        [
          `**Member:** <@${targetUser.id}>`,
          `**Username:** ${targetUser.tag}`,
          `**Approved by:** ${interaction.user.tag}`,
          "",
          "The member has successfully been verified."
        ].join("\n")
      );

      await acceptChannel.send({
        content: `<@${targetUser.id}>`,
        embeds: [embed],
        allowedMentions: {
          users: [targetUser.id]
        }
      });
    }

    // Notify the approved member.
    await targetUser.send({
      embeds: [
        createEmbed(
          "VERIFICATION APPROVED",
          "Your verification has been approved!\n\nWelcome to **Redex Official**. You now have access to the server."
        )
      ]
    }).catch(() => {
      console.log(
        `[VERIFICATION] Could not DM ${targetUser.tag}.`
      );
    });

    pendingRequests.delete(targetUser.id);

    await interaction.editReply({
      content: `Successfully approved <@${targetUser.id}>.`
    });

    console.log(
      `[VERIFICATION] ${targetUser.tag} was approved by ${interaction.user.tag}.`
    );

  } catch (error) {
    console.error(
      "[ACCEPT VERIFICATION ERROR]",
      error
    );

    await interaction.editReply({
      content: "Could not approve this member. Check the bot's role permissions."
    }).catch(() => {});
  }
}

// ================================
// DECLINE VERIFICATION
// ================================

async function declineVerification(interaction) {
  if (!interaction.guild) return;

  if (!isStaff(interaction.member)) {
    return interaction.reply({
      content: "You do not have permission to decline verification.",
      ephemeral: true
    });
  }

  const targetUser = interaction.options.getUser("user");

  if (!targetUser) {
    return interaction.reply({
      content: "Please select a member.",
      ephemeral: true
    });
  }

  await interaction.deferReply({
    ephemeral: true
  });

  try {
    const guild = interaction.guild;

    const member = await guild.members.fetch(
      targetUser.id
    ).catch(() => null);

    const declineChannel = await guild.channels.fetch(
      CHANNELS.decline
    );

    if (declineChannel) {
      const embed = createEmbed(
        "VERIFICATION DECLINED",
        [
          `**Member:** <@${targetUser.id}>`,
          `**Username:** ${targetUser.tag}`,
          `**Declined by:** ${interaction.user.tag}`,
          "",
          "This member's verification request was declined."
        ].join("\n")
      );

      // Ping the member who was declined.
      await declineChannel.send({
        content: `<@${targetUser.id}>`,
        embeds: [embed],
        allowedMentions: {
          users: [targetUser.id]
        }
      });
    }

    // Notify the declined member.
    await targetUser.send({
      embeds: [
        createEmbed(
          "VERIFICATION DECLINED",
          "Unfortunately, your verification request was declined by our staff team.\n\nYou still need to complete verification to access the server."
        )
      ]
    }).catch(() => {
      console.log(
        `[VERIFICATION] Could not DM ${targetUser.tag}.`
      );
    });

    pendingRequests.delete(targetUser.id);

    await interaction.editReply({
      content: `Declined the verification request for <@${targetUser.id}>.`
    });

    console.log(
      `[VERIFICATION] ${targetUser.tag} was declined by ${interaction.user.tag}.`
    );

  } catch (error) {
    console.error(
      "[DECLINE VERIFICATION ERROR]",
      error
    );

    await interaction.editReply({
      content: "Something went wrong while declining this member."
    }).catch(() => {});
  }
}

// ================================
// MAIN SETUP
// ================================

function setupVerification(client) {

  // Configure channels and create the panel.
  client.once("ready", async () => {
    for (const guild of client.guilds.cache.values()) {
      await configureChannelAccess(guild);
      await createVerificationPanel(guild);
    }
  });

  // Give new members the Unverified role.
  client.on("guildMemberAdd", async member => {
    try {
      await member.roles.add(ROLES.unverified);

      console.log(
        `[VERIFICATION] Added Unverified role to ${member.user.tag}.`
      );

    } catch (error) {
      console.error(
        "[UNVERIFIED ROLE ERROR]",
        error
      );
    }
  });

  // Apply restrictions to newly created channels.
  client.on("channelCreate", async channel => {
    try {
      if (!channel.guild || !channel.permissionOverwrites) return;

      const canView =
        channel.id === CHANNELS.rules ||
        channel.id === CHANNELS.verification;

      await channel.permissionOverwrites.edit(
        ROLES.unverified,
        {
          ViewChannel: canView,
          ReadMessageHistory: canView
        }
      );

    } catch (error) {
      console.error(
        "[NEW CHANNEL ACCESS ERROR]",
        error
      );
    }
  });

  // Handle buttons and verification commands.
  client.on("interactionCreate", async interaction => {
    try {
      if (interaction.isButton()) {
        if (interaction.customId === VERIFY_BUTTON_ID) {
          await handleVerifyButton(interaction);
        }

        return;
      }

      if (!interaction.isChatInputCommand()) return;

      if (
        interaction.commandName === "accept" &&
        interaction.options.getSubcommand() === "verification"
      ) {
        await acceptVerification(interaction);
        return;
      }

      if (
        interaction.commandName === "decline" &&
        interaction.options.getSubcommand() === "verification"
      ) {
        await declineVerification(interaction);
        return;
      }

    } catch (error) {
      console.error(
        "[VERIFICATION INTERACTION ERROR]",
        error
      );

      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({
          content: "An error occurred while processing verification.",
          ephemeral: true
        }).catch(() => {});
      }
    }
  });

  console.log("[VERIFICATION] System loaded.");
}

module.exports = setupVerification;
