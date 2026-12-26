
const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder
} = require("discord.js");

// Original Redex channels
const ORIGINAL_CHANNELS = {
  normal: "1547255433595584542",
  sos: "1562112563053854780"
};

// Redex Moderator SOS channel
const MODERATOR_SOS_CHANNEL = "1586211724133007411";

// Original Redex staff roles
const ORIGINAL_ROLES = [
  "1547885672520613898",
  "1561954995589484574",
  "1562050133225644082"
];

// Redex Moderator staff roles
const MODERATOR_ROLES = [
  "1586207265705427004", // Owner
  "1586207964912427060", // Moderator
  "1586212520727806063", // Support Team
  "1586211890537701458"  // Helper
];

function getStaffRoles(guild) {
  return [...ORIGINAL_ROLES, ...MODERATOR_ROLES]
    .filter(id => guild.roles.cache.has(id));
}

function createPanel(type) {
  const isSOS = type === "sos";

  const embed = new EmbedBuilder()
    .setColor(isSOS ? 0xFF3333 : 0xE50914)
    .setTitle(isSOS ? "🆘 SOS SUPPORT TICKETS" : "🎫 REDEX SUPPORT TICKETS")
    .setDescription(
      isSOS
        ? "Need urgent assistance? Create an SOS ticket and explain what help you need.\n\nOur support team will be notified."
        : "Need help or have an issue?\n\nCreate a ticket and our support team will assist you as soon as possible."
    )
    .setFooter({ text: "Redex Official • Support System" })
    .setTimestamp();

  const button = new ButtonBuilder()
    .setCustomId(`ticket_create_${type}`)
    .setLabel(isSOS ? "Create SOS Ticket" : "Create Ticket")
    .setEmoji(isSOS ? "🆘" : "🎫")
    .setStyle(isSOS ? ButtonStyle.Danger : ButtonStyle.Primary);

  return {
    embeds: [embed],
    components: [
      new ActionRowBuilder().addComponents(button)
    ]
  };
}

async function deployPanel(client, channelId, type) {
  try {
    const channel = await client.channels.fetch(channelId);

    if (!channel || !channel.isTextBased()) {
      console.error(`[TICKETS] ${type} channel not found: ${channelId}`);
      return;
    }

    const messages = await channel.messages.fetch({ limit: 50 });

    const alreadyExists = messages.some(message =>
      message.author.id === client.user.id &&
      message.components.some(row =>
        row.components.some(component =>
          component.customId === `ticket_create_${type}`
        )
      )
    );

    if (alreadyExists) {
      console.log(`[TICKETS] ${type} panel already exists in ${channelId}.`);
      return;
    }

    await channel.send(createPanel(type));
    console.log(`[TICKETS] ${type} panel created in ${channelId}.`);
  } catch (error) {
    console.error(`[TICKETS] Panel deployment failed in ${channelId}:`, error);
  }
}

async function createTicket(interaction, type, title, response) {
  const guild = interaction.guild;

  if (!guild) {
    throw new Error("Tickets can only be created inside a server.");
  }

  await guild.roles.fetch();

  const isSOS = type === "sos";
  const staffRoles = getStaffRoles(guild);

  const safeTitle = title
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 35) || "support";

  const channelName = `${isSOS ? "sos" : "ticket"}-${safeTitle}`;

  const permissionOverwrites = [
    {
      id: guild.roles.everyone.id,
      deny: [PermissionFlagsBits.ViewChannel]
    },
    {
      id: interaction.user.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.AttachFiles
      ]
    },
    {
      id: interaction.client.user.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.ManageChannels,
        PermissionFlagsBits.ManageMessages
      ]
    },
    ...staffRoles.map(roleId => ({
      id: roleId,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory
      ]
    }))
  ];

  const ticketChannel = await guild.channels.create({
    name: channelName,
    type: ChannelType.GuildText,
    topic: `Ticket owner: ${interaction.user.id} | Type: ${type}`,
    permissionOverwrites
  });

  console.log(`[TICKETS] Channel created: ${ticketChannel.id}`);

  try {
    const staffMentions = staffRoles
      .map(id => `<@&${id}>`)
      .join(" ");

    const embed = new EmbedBuilder()
      .setColor(isSOS ? 0xFF3333 : 0xE50914)
      .setTitle(isSOS ? "🆘 SOS SUPPORT REQUEST" : "🎫 SUPPORT TICKET")
      .setDescription(
        `**Created by:** ${interaction.user}\n\n` +
        `**Title:** ${title}\n\n` +
        `**${isSOS ? "Help response" : "Response"}:**\n${response}`
      )
      .setFooter({ text: "Redex Official • Support System" })
      .setTimestamp();

    const closeButton = new ButtonBuilder()
      .setCustomId("ticket_close")
      .setLabel("Close Ticket")
      .setEmoji("🔒")
      .setStyle(ButtonStyle.Danger);

    await ticketChannel.send({
      content: `${interaction.user} ${staffMentions}`,
      embeds: [embed],
      components: [
        new ActionRowBuilder().addComponents(closeButton)
      ],
      allowedMentions: {
        users: [interaction.user.id],
        roles: staffRoles
      }
    });
  } catch (error) {
    console.error("[TICKETS] Ticket message failed:", error);
  }

  await interaction.editReply({
    content: `Your ticket has been created: ${ticketChannel}`
  });

  console.log(
    `[TICKETS] ${type} ticket created by ${interaction.user.tag} in ${guild.name}`
  );
}

async function handleTicketInteraction(interaction) {
  if (interaction.isButton()) {
    const customId = interaction.customId;

    if (
      customId === "ticket_create_normal" ||
      customId === "ticket_create_sos"
    ) {
      const type = customId === "ticket_create_sos"
        ? "sos"
        : "normal";

      const isSOS = type === "sos";

      const modal = new ModalBuilder()
        .setCustomId(`ticket_modal_${type}`)
        .setTitle(isSOS ? "Create SOS Ticket" : "Create Support Ticket");

      const titleInput = new TextInputBuilder()
        .setCustomId("ticket_title")
        .setLabel("Title")
        .setPlaceholder("What is your issue about?")
        .setStyle(TextInputStyle.Short)
        .setMaxLength(100)
        .setRequired(true);

      const responseInput = new TextInputBuilder()
        .setCustomId("ticket_response")
        .setLabel(isSOS ? "Help response" : "Response")
        .setPlaceholder(
          isSOS
            ? "Explain what help you need..."
            : "Explain your issue..."
        )
        .setStyle(TextInputStyle.Paragraph)
        .setMaxLength(1000)
        .setRequired(true);

      modal.addComponents(
        new ActionRowBuilder().addComponents(titleInput),
        new ActionRowBuilder().addComponents(responseInput)
      );

      return interaction.showModal(modal);
    }

    if (customId === "ticket_close") {
      const channel = interaction.channel;

      if (!channel || channel.type !== ChannelType.GuildText) return;

      const topic = channel.topic || "";
      const ownerMatch = topic.match(/Ticket owner: (\d+)/);
      const ownerId = ownerMatch?.[1];

      await interaction.guild.roles.fetch();

      const staffRoles = getStaffRoles(interaction.guild);
      const memberRoles = interaction.member?.roles;

      const isStaff = staffRoles.some(roleId =>
        Array.isArray(memberRoles)
          ? memberRoles.includes(roleId)
          : memberRoles?.cache?.has(roleId)
      );

      const isOwner = interaction.user.id === ownerId;

      if (!isOwner && !isStaff) {
        return interaction.reply({
          content: "You cannot close this ticket.",
          ephemeral: true
        });
      }

      await interaction.reply({
        content: "🔒 Closing this ticket...",
        ephemeral: true
      });

      console.log(
        `[TICKETS] Ticket ${channel.id} closed by ${interaction.user.tag}`
      );

      await channel.delete(
        `Ticket closed by ${interaction.user.tag}`
      ).catch(error => {
        console.error("[TICKETS] Failed to delete ticket:", error);
      });

      return;
    }
  }

  if (interaction.isModalSubmit()) {
    if (
      interaction.customId !== "ticket_modal_normal" &&
      interaction.customId !== "ticket_modal_sos"
    ) {
      return;
    }

    const type = interaction.customId === "ticket_modal_sos"
      ? "sos"
      : "normal";

    const title = interaction.fields.getTextInputValue("ticket_title");
    const response = interaction.fields.getTextInputValue("ticket_response");

    try {
      await interaction.deferReply({ ephemeral: true });
      await createTicket(interaction, type, title, response);
    } catch (error) {
      console.error("[TICKETS] Ticket creation failed:", error);

      if (interaction.deferred && !interaction.replied) {
        await interaction.editReply({
          content: "Sorry, I couldn't create your ticket. Please contact staff."
        }).catch(console.error);
      }
    }
  }
}

function setupTickets(client) {
  client.on("interactionCreate", async interaction => {
    try {
      await handleTicketInteraction(interaction);
    } catch (error) {
      console.error("[TICKETS] Interaction error:", error);

      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({
          content: "Something went wrong with the ticket system.",
          ephemeral: true
        }).catch(console.error);
      }
    }
  });

  client.once("ready", async () => {
    console.log("[TICKETS] Deploying ticket panels...");

    // Original Redex: normal + SOS
    await deployPanel(client, ORIGINAL_CHANNELS.normal, "normal");
    await deployPanel(client, ORIGINAL_CHANNELS.sos, "sos");

    // Redex Moderator: SOS only
    await deployPanel(client, MODERATOR_SOS_CHANNEL, "sos");

    console.log("[TICKETS] Panel deployment finished.");
  });
}

module.exports = setupTickets;
