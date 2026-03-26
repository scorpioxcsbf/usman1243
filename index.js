import 'dotenv/config';
import { 
    Client, 
    GatewayIntentBits, 
    EmbedBuilder, 
    ActionRowBuilder, 
    ButtonBuilder, 
    ButtonStyle, 
    Events 
} from 'discord.js';

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ]
});

// --- SETTINGS ---
const VERIFY_CHANNEL_ID = '1459824977149956139';
const APPEALS_CHANNEL_ID = '1459825023736090777';

const VERIFIED_ROLE_ID = '1459824944685912179';
const UNVERIFIED_ROLE_ID = '1460611142828425289';
const QUARANTINE_ROLE_ID = '1459830171808039116';
const MEMBER_ROLE_ID = '1459824942966378642'; // <--- REPLACE THIS WITH YOUR MEMBER ROLE ID

client.once(Events.ClientReady, async () => {
    console.log(`✅ Bot Online as ${client.user.tag}`);

    // Setup Verification Panel
    await setupPanel(VERIFY_CHANNEL_ID, {
        title: '🔒 Server Verification',
        desc: 'Click the button below to verify and gain access.',
        btnLabel: 'Verify ✅',
        btnId: 'verify_btn',
        btnStyle: ButtonStyle.Success,
        color: 0x2ecc71
    });

    // Setup Appeals Panel
    await setupPanel(APPEALS_CHANNEL_ID, {
        title: '📝 Quarantine Appeal Portal',
        desc: 'Click below to appeal your quarantine status and regain full access.',
        btnLabel: 'Appeal',
        btnId: 'appeal_btn',
        btnStyle: ButtonStyle.Primary,
        color: 0x5865f2
    });
});

async function setupPanel(channelId, config) {
    try {
        const channel = await client.channels.fetch(channelId);
        if (!channel) return;

        // Prevent double-posting if the bot already sent a message recently
        const messages = await channel.messages.fetch({ limit: 10 });
        if (messages.find(m => m.author.id === client.user.id)) return;

        const embed = new EmbedBuilder()
            .setTitle(config.title)
            .setDescription(config.desc)
            .setColor(config.color);

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(config.btnId)
                .setLabel(config.btnLabel)
                .setStyle(config.btnStyle)
        );

        await channel.send({ embeds: [embed], components: [row] });
    } catch (error) {
        console.warn(`⚠️ Skipping channel ${channelId}: Bot lacks permission or channel not found.`);
    }
}

client.on(Events.InteractionCreate, async interaction => {
    if (!interaction.isButton()) return;
    const { customId, member } = interaction;

    try {
        // --- VERIFICATION PROCESS ---
        if (customId === 'verify_btn') {
            await member.roles.add(VERIFIED_ROLE_ID);
            
            if (member.roles.cache.has(UNVERIFIED_ROLE_ID)) {
                await member.roles.remove(UNVERIFIED_ROLE_ID);
            }
            
            return interaction.reply({ content: '✅ You have been verified!', ephemeral: true });
        }

        // --- APPEAL PROCESS ---
        if (customId === 'appeal_btn') {
            // Check if they are actually quarantined
            if (!member.roles.cache.has(QUARANTINE_ROLE_ID)) {
                return interaction.reply({ content: '❌ You do not have the Quarantine role.', ephemeral: true });
            }

            // 1. Remove Quarantine role
            await member.roles.remove(QUARANTINE_ROLE_ID);

            // 2. Add both Verified and Member roles
            // We use an array to update both at once
            await member.roles.add([VERIFIED_ROLE_ID, MEMBER_ROLE_ID]);

            // 3. Clean up Unverified role if they still have it
            if (member.roles.cache.has(UNVERIFIED_ROLE_ID)) {
                await member.roles.remove(UNVERIFIED_ROLE_ID);
            }

            return interaction.reply({ 
                content: '✅ Appeal successful! Your quarantine has been lifted, and you now have Member and Verified access.', 
                ephemeral: true 
            });
        }
    } catch (err) {
        console.error("Role error:", err);
        return interaction.reply({ 
            content: '❌ Role Error: Please ensure my bot role is HIGHER in the list than the roles I am trying to manage.', 
            ephemeral: true 
        });
    }
});

client.login(process.env.DISCORD_TOKEN);