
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

const CHANNELS = {
  normal: "1547255433595584542",
  sos: "1562112563053854780"
};

const ROLES = {
  staff: "1547885672520613898",
  admin: "1561954995589484574",
  owner: "1562050133225644082"
};

const ROLE_IDS = Object.values(ROLES);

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

async function deployPanel(client, type) {
  const channel = await client.channels.fetch(CHANNELS[type]);

  if (!channel || !channel.isTextBased()) {
    console.error(`[TICKETS] ${type} panel channel not found.`);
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
    console.log(`[TICKETS] ${type} panel already exists.`);
    return;
  }

  await channel.send(createPanel(type));
  console.log(`[TICKETS] ${type} panel created.`);
}

async function createTicket(interaction, type, title, response) {
  const guild = interaction.guild;

  if (!guild) {
    throw new Error("Tickets can only be created inside a server.");
  }

  const isSOS = type === "sos";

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
    ...ROLE_IDS.map(roleId => ({
      id: roleId,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory
      ]
    }))
  ];

  // Create the channel first.
  const ticketChannel = await guild.channels.create({
    name: channelName,
    type: ChannelType.GuildText,
    topic: `Ticket owner: ${interaction.user.id} | Type: ${type}`,
    permissionOverwrites
  });

  console.log(`[TICKETS] Channel created: ${ticketChannel.id}`);

  // The ticket exists now. Never report creation failure after this point.
  try {
    const staffMentions = ROLE_IDS.map(id => `<@&${id}>`).join(" ");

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
        roles: ROLE_IDS
      }
    });
  } catch (error) {
    console.error(
      "[TICKETS] Channel exists, but ticket message failed:",
      error
    );
  }

  // Use editReply because the modal was already deferred.
  await interaction.editReply({
    content: `Your ticket has been created: ${ticketChannel}`
  });

  console.log(
    `[TICKETS] ${type} ticket created by ${interaction.user.tag}`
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

      const memberRoles = interaction.member?.roles;
      const isStaff = ROLE_IDS.some(roleId =>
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

      // Only show failure when channel creation itself failed.
      if (interaction.deferred && !interaction.replied) {
        await interaction.editReply({
          content: "Sorry, I couldn't create your ticket. Please contact staff."
        }).catch(replyError => {
          console.error("[TICKETS] Failure reply failed:", replyError);
        });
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
    try {
      await deployPanel(client, "normal");
      await deployPanel(client, "sos");
    } catch (error) {
      console.error("[TICKETS] Panel setup failed:", error);
    }
  });
}

module.exports = setupTickets;
