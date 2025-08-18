const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const fs = require('fs');
const xpManager = require('../handlers/xpManager');
const levelManager = require('../handlers/levelManager');
const logger = require('../utils/logger');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('admin')
        .setDescription('Admin commands for the Krew bot')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(subcommand =>
            subcommand
                .setName('addgame')
                .setDescription('Add a game to the tracking list')
                .addStringOption(option =>
                    option.setName('name')
                        .setDescription('Game name')
                        .setRequired(true)
                )
                .addIntegerOption(option =>
                    option.setName('xprate')
                        .setDescription('XP per minute for this game')
                        .setRequired(true)
                        .setMinValue(1)
                        .setMaxValue(100)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('removegame')
                .setDescription('Remove a game from the tracking list')
                .addStringOption(option =>
                    option.setName('name')
                        .setDescription('Game name')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('listgames')
                .setDescription('List all tracked games')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('leaderboard')
                .setDescription('Show the server leaderboard')
                .addIntegerOption(option =>
                    option.setName('limit')
                        .setDescription('Number of users to show (default: 10)')
                        .setRequired(false)
                        .setMinValue(5)
                        .setMaxValue(25)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('testxp')
                .setDescription('Test XP system by manually awarding XP')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('User to award XP to')
                        .setRequired(true)
                )
                .addIntegerOption(option =>
                    option.setName('amount')
                        .setDescription('Amount of XP to award')
                        .setRequired(true)
                        .setMinValue(1)
                        .setMaxValue(1000)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('setlevelchannel')
                .setDescription('Set the channel for level-up announcements')
                .addChannelOption(option =>
                    option.setName('channel')
                        .setDescription('Channel for level-up announcements')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('resetuser')
                .setDescription('Reset a user\'s XP and level')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('User to reset')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('voicexp')
                .setDescription('Manage voice channel XP settings')
                .addStringOption(option =>
                    option.setName('action')
                        .setDescription('Action to perform')
                        .setRequired(true)
                        .addChoices(
                            { name: 'View Current Rate', value: 'view' },
                            { name: 'Set Rate', value: 'set' }
                        )
                )
                .addIntegerOption(option =>
                    option.setName('rate')
                        .setDescription('XP per minute for voice channels (1-10)')
                        .setRequired(false)
                        .setMinValue(1)
                        .setMaxValue(10)
                )
        ),
    
    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        
        try {
            switch (subcommand) {
                case 'addgame':
                    await this.addGame(interaction);
                    break;
                case 'removegame':
                    await this.removeGame(interaction);
                    break;
                case 'listgames':
                    await this.listGames(interaction);
                    break;
                case 'leaderboard':
                    await this.showLeaderboard(interaction);
                    break;
                case 'setlevelchannel':
                    await this.setLevelChannel(interaction);
                    break;
                case 'resetuser':
                    await this.resetUser(interaction);
                    break;
                case 'testxp':
                    await this.testXp(interaction);
                    break;
                case 'voicexp':
                    await this.manageVoiceXp(interaction);
                    break;
            }
        } catch (error) {
            logger.error(`Error in admin command ${subcommand}:`, error);
            await interaction.reply({
                content: 'An error occurred while executing the admin command.',
                ephemeral: true
            });
        }
    },
    
    async addGame(interaction) {
        const gameName = interaction.options.getString('name');
        const xpRate = interaction.options.getInteger('xprate');
        
        const games = JSON.parse(fs.readFileSync('./config/games.json', 'utf8'));
        
        games[gameName] = {
            xpPerMinute: xpRate,
            isMultiplayer: true,
            addedBy: interaction.user.id,
            addedAt: new Date().toISOString()
        };
        
        fs.writeFileSync('./config/games.json', JSON.stringify(games, null, 2));
        
        await interaction.reply({
            content: `✅ Added **${gameName}** to the tracking list with ${xpRate} XP per minute.`,
            ephemeral: false
        });
        
        logger.info(`Game added: ${gameName} by ${interaction.user.tag}`);
    },
    
    async removeGame(interaction) {
        const gameName = interaction.options.getString('name');
        
        const games = JSON.parse(fs.readFileSync('./config/games.json', 'utf8'));
        
        if (!games[gameName]) {
            return await interaction.reply({
                content: `❌ **${gameName}** is not in the tracking list.`,
                ephemeral: true
            });
        }
        
        delete games[gameName];
        fs.writeFileSync('./config/games.json', JSON.stringify(games, null, 2));
        
        await interaction.reply({
            content: `✅ Removed **${gameName}** from the tracking list.`,
            ephemeral: false
        });
        
        logger.info(`Game removed: ${gameName} by ${interaction.user.tag}`);
    },
    
    async listGames(interaction) {
        const games = JSON.parse(fs.readFileSync('./config/games.json', 'utf8'));
        
        if (Object.keys(games).length === 0) {
            return await interaction.reply({
                content: '📝 No games are currently being tracked. Use `/admin addgame` to add games.',
                ephemeral: true
            });
        }
        
        const gameList = Object.entries(games)
            .map(([name, config]) => `**${name}**: ${config.xpPerMinute} XP/min`)
            .join('\n');
        
        const embed = new EmbedBuilder()
            .setTitle('🎮 Tracked Multiplayer Games')
            .setDescription(gameList)
            .setColor('#0099ff')
            .setFooter({ text: `Total: ${Object.keys(games).length} games` })
            .setTimestamp();
        
        await interaction.reply({ embeds: [embed] });
    },
    
    async showLeaderboard(interaction) {
        const limit = interaction.options.getInteger('limit') || 10;
        const users = JSON.parse(fs.readFileSync('./data/users.json', 'utf8'));
        
        if (Object.keys(users).length === 0) {
            return await interaction.reply({
                content: '📊 No users have earned XP yet. Play some multiplayer games to get started!',
                ephemeral: true
            });
        }
        
        // Filter users from this guild only
        const guildMembers = await interaction.guild.members.fetch();
        const guildUsers = Object.entries(users)
            .filter(([userId]) => guildMembers.has(userId))
            .sort((a, b) => b[1].totalXp - a[1].totalXp)
            .slice(0, limit);
        
        if (guildUsers.length === 0) {
            return await interaction.reply({
                content: '📊 No users in this server have earned XP yet.',
                ephemeral: true
            });
        }
        
        const leaderboard = guildUsers
            .map(([userId, userData], index) => {
                const member = guildMembers.get(userId);
                const username = member ? member.displayName : 'Unknown User';
                const level = levelManager.calculateLevel(userData.totalXp);
                const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '🏅';
                
                return `${medal} **${index + 1}.** ${username} - Level ${level} (${userData.totalXp} XP)`;
            })
            .join('\n');
        
        const embed = new EmbedBuilder()
            .setTitle('🏆 Server Leaderboard')
            .setDescription(leaderboard)
            .setColor('#gold')
            .setFooter({ text: `Showing top ${guildUsers.length} players` })
            .setTimestamp();
        
        await interaction.reply({ embeds: [embed] });
    },
    
    async setLevelChannel(interaction) {
        const channel = interaction.options.getChannel('channel');
        
        const guilds = JSON.parse(fs.readFileSync('./data/guilds.json', 'utf8'));
        
        if (!guilds[interaction.guild.id]) {
            guilds[interaction.guild.id] = {};
        }
        
        guilds[interaction.guild.id].levelUpChannel = channel.id;
        fs.writeFileSync('./data/guilds.json', JSON.stringify(guilds, null, 2));
        
        await interaction.reply({
            content: `✅ Level-up announcements will now be sent to ${channel}.`,
            ephemeral: false
        });
        
        logger.info(`Level channel set to ${channel.name} in guild ${interaction.guild.name}`);
    },
    
    async resetUser(interaction) {
        const user = interaction.options.getUser('user');
        const users = JSON.parse(fs.readFileSync('./data/users.json', 'utf8'));
        
        if (!users[user.id]) {
            return await interaction.reply({
                content: `❌ ${user.username} is not registered in the system.`,
                ephemeral: true
            });
        }
        
        delete users[user.id];
        fs.writeFileSync('./data/users.json', JSON.stringify(users, null, 2));
        
        await interaction.reply({
            content: `✅ Reset ${user.username}'s XP and level data.`,
            ephemeral: false
        });
        
        logger.info(`User reset: ${user.tag} by ${interaction.user.tag}`);
    },
    
    async testXp(interaction) {
        const user = interaction.options.getUser('user');
        const amount = interaction.options.getInteger('amount');
        
        try {
            // Manually award XP using the xpManager
            const levelBefore = xpManager.getUserData(user.id) ? 
                levelManager.calculateLevel(xpManager.getUserData(user.id).totalXp) : 1;
            
            await xpManager.addXp(user.id, interaction.guild.id, 'Testing', amount, 1);
            
            const userData = xpManager.getUserData(user.id);
            const levelAfter = levelManager.calculateLevel(userData.totalXp);
            
            const embed = new EmbedBuilder()
                .setTitle('🧪 XP Test Results')
                .setDescription(`Successfully awarded ${amount} XP to ${user.username}`)
                .setColor('#00ff00')
                .addFields(
                    { name: 'Level Before', value: levelBefore.toString(), inline: true },
                    { name: 'Level After', value: levelAfter.toString(), inline: true },
                    { name: 'Total XP', value: userData.totalXp.toString(), inline: true }
                )
                .setTimestamp();
            
            await interaction.reply({ embeds: [embed] });
            
            logger.info(`Test XP awarded: ${amount} XP to ${user.tag} by ${interaction.user.tag}`);
            
        } catch (error) {
            logger.error('Error in testXp:', error);
            await interaction.reply({
                content: `❌ Failed to award XP: ${error.message}`,
                ephemeral: true
            });
        }
    },
    
    async manageVoiceXp(interaction) {
        const voiceTracker = require('../handlers/voiceTracker');
        const action = interaction.options.getString('action');
        const rate = interaction.options.getInteger('rate');
        
        try {
            if (action === 'view') {
                const currentRate = voiceTracker.getVoiceXpRate();
                const activeUsers = voiceTracker.getActiveVoiceUsers();
                
                const embed = new EmbedBuilder()
                    .setTitle('🎤 Voice Channel XP Settings')
                    .setColor('#9b59b6')
                    .addFields(
                        { name: 'Current Rate', value: `${currentRate} XP per minute`, inline: true },
                        { name: 'Active Voice Users', value: activeUsers.length.toString(), inline: true }
                    )
                    .setFooter({ text: 'Users earn XP for being in voice channels' })
                    .setTimestamp();
                
                await interaction.reply({ embeds: [embed] });
                
            } else if (action === 'set') {
                if (!rate) {
                    return await interaction.reply({
                        content: '❌ Please specify a rate (1-10 XP per minute) when setting voice XP.',
                        ephemeral: true
                    });
                }
                
                const oldRate = voiceTracker.getVoiceXpRate();
                voiceTracker.setVoiceXpRate(rate);
                
                const embed = new EmbedBuilder()
                    .setTitle('✅ Voice XP Rate Updated')
                    .setColor('#00ff00')
                    .addFields(
                        { name: 'Previous Rate', value: `${oldRate} XP/min`, inline: true },
                        { name: 'New Rate', value: `${rate} XP/min`, inline: true }
                    )
                    .setDescription('Voice channel XP rate has been updated successfully.')
                    .setTimestamp();
                
                await interaction.reply({ embeds: [embed] });
                
                logger.info(`Voice XP rate changed from ${oldRate} to ${rate} by ${interaction.user.tag}`);
            }
            
        } catch (error) {
            logger.error('Error in manageVoiceXp:', error);
            await interaction.reply({
                content: '❌ Failed to manage voice XP settings.',
                ephemeral: true
            });
        }
    }
};
