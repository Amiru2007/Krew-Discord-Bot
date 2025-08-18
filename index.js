// Minimal Discord bot to test basic functionality
const { Client, GatewayIntentBits, Collection } = require('discord.js');
const fs = require('fs');
const path = require('path');
const logger = require('./utils/logger');

// Start health check server for UptimeRobot
require('./server');

// Load handlers
const gameTracker = require('./handlers/gameTracker');
const xpManager = require('./handlers/xpManager');
const levelManager = require('./handlers/levelManager');
const voiceTracker = require('./handlers/voiceTracker');

// Initialize Discord client
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildPresences,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildVoiceStates
    ]
});

// Initialize collections for commands
client.commands = new Collection();

// Load commands
const loadCommands = () => {
    const commandFolders = ['commands'];
    
    for (const folder of commandFolders) {
        const commandFiles = fs.readdirSync(path.join(__dirname, folder)).filter(file => file.endsWith('.js'));
        
        for (const file of commandFiles) {
            const command = require(path.join(__dirname, folder, file));
            if (command.data && command.execute) {
                client.commands.set(command.data.name, command);
                logger.info(`Loaded command: ${command.data.name}`);
            }
        }
    }
};

// Initialize handlers
const initializeHandlers = () => {
    gameTracker.initialize(client);
    xpManager.initialize();
    levelManager.initialize();
    voiceTracker.initialize(client);
    logger.info('All handlers initialized');
};

// Deploy slash commands to Discord
const deployCommands = async () => {
    try {
        const { REST, Routes } = require('discord.js');
        const commands = [];
        
        // Collect all command data
        client.commands.forEach(command => {
            commands.push(command.data.toJSON());
        });
        
        const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
        
        logger.info(`Deploying ${commands.length} slash commands...`);
        
        // Deploy commands globally
        await rest.put(
            Routes.applicationCommands(client.user.id),
            { body: commands }
        );
        
        logger.info('Successfully deployed slash commands!');
        console.log('✓ Slash commands are now available in Discord');
        
    } catch (error) {
        logger.error('Failed to deploy commands:', error);
        console.log('❌ Failed to deploy slash commands - they may not appear in Discord');
    }
};

// Bot ready event
client.once('ready', async () => {
    logger.info(`${client.user.tag} is now online and ready!`);
    console.log(`${client.user.tag} is now online and ready!`);
    
    // Load commands and initialize handlers
    loadCommands();
    initializeHandlers();
    
    // Deploy commands to Discord
    await deployCommands();
    
    // Set bot activity
    const { ActivityType } = require('discord.js');
    client.user.setActivity('gaming sessions', { type: ActivityType.Watching });
});

// Handle errors
client.on('error', (error) => {
    logger.error('Discord client error:', error);
});

// Simple slash command interaction handler
client.on('interactionCreate', async (interaction) => {
    if (!interaction.isCommand()) return;
    
    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    try {
        await command.execute(interaction);
    } catch (error) {
        logger.error('Error executing command:', error);
        await interaction.reply({ content: 'There was an error executing this command!', ephemeral: true });
    }
});

// Guild member join event
client.on('guildMemberAdd', async (member) => {
    try {
        // Initialize user data when they join
        const userData = xpManager.getUserData(member.id);
        if (!userData) {
            xpManager.initializeUser(member.id, member.guild.id);
            logger.info(`Initialized new user: ${member.user.tag}`);
        }
    } catch (error) {
        logger.error('Error handling new member:', error);
    }
});

// Presence update tracking for gaming activity
client.on('presenceUpdate', async (oldPresence, newPresence) => {
    try {
        await gameTracker.handlePresenceUpdate(oldPresence, newPresence);
    } catch (error) {
        logger.error('Error handling presence update:', error);
    }
});

// Voice state update tracking for voice channel XP
client.on('voiceStateUpdate', async (oldState, newState) => {
    try {
        await voiceTracker.handleVoiceStateUpdate(oldState, newState);
    } catch (error) {
        logger.error('Error handling voice state update:', error);
    }
});

// Message event for bot mentions
client.on('messageCreate', async (message) => {
    // Ignore bot messages
    if (message.author.bot) return;
    
    // Handle bot mentions for help or info
    if (message.mentions.has(client.user)) {
        try {
            const { EmbedBuilder } = require('discord.js');
            const embed = new EmbedBuilder()
                .setTitle('🎮 Krew Gaming Bot')
                .setDescription('Track your multiplayer gaming activity and earn XP!')
                .setColor(0x00ff00)
                .addFields(
                    {
                        name: 'Commands',
                        value: '`/level` - Check your level and XP\n`/admin` - Admin management commands',
                        inline: false
                    },
                    {
                        name: 'How it works',
                        value: 'Play supported multiplayer games and earn XP automatically!',
                        inline: false
                    }
                )
                .setFooter({ text: 'Use slash commands for best experience' });
            
            await message.reply({ embeds: [embed] });
        } catch (error) {
            logger.error('Error responding to mention:', error);
        }
    }
});

// Start the bot
const startBot = async () => {
    try {
        const token = process.env.DISCORD_TOKEN;
        if (!token) {
            throw new Error('DISCORD_TOKEN environment variable is not set');
        }
        
        logger.info('Starting Krew Discord Bot...');
        await client.login(token);
        
    } catch (error) {
        logger.error('Failed to start bot:', error);
        process.exit(1);
    }
};

startBot();