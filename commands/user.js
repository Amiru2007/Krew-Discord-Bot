const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const xpManager = require('../handlers/xpManager');
const levelManager = require('../handlers/levelManager');
const logger = require('../utils/logger');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('level')
        .setDescription('Check your level and XP status')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('User to check (defaults to yourself)')
                .setRequired(false)
        ),
    
    async execute(interaction) {
        try {
            const targetUser = interaction.options.getUser('user') || interaction.user;
            const userData = xpManager.getUserData(targetUser.id);
            
            if (!userData) {
                return await interaction.reply({
                    content: `${targetUser.id === interaction.user.id ? 'You are' : `${targetUser.username} is`} not registered in the leveling system yet. Play some multiplayer games to get started!`,
                    ephemeral: true
                });
            }
            
            const currentLevel = levelManager.calculateLevel(userData.totalXp);
            const nextLevelXp = levelManager.getXpForLevel(currentLevel + 1);
            const currentLevelXp = levelManager.getXpForLevel(currentLevel);
            const progressXp = userData.totalXp - currentLevelXp;
            const neededXp = nextLevelXp - currentLevelXp;
            const progressPercent = Math.floor((progressXp / neededXp) * 100);
            
            const embed = new EmbedBuilder()
                .setTitle(`${targetUser.username}'s Level Status`)
                .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
                .setColor('#00ff00')
                .addFields(
                    { name: 'Level', value: currentLevel.toString(), inline: true },
                    { name: 'Total XP', value: userData.totalXp.toString(), inline: true },
                    { name: 'Progress', value: `${progressXp}/${neededXp} XP (${progressPercent}%)`, inline: true },
                    { name: 'Games Played', value: Object.keys(userData.gameStats).length.toString(), inline: true },
                    { name: 'Total Play Time', value: `${Math.floor(userData.totalPlayTime / 60)} minutes`, inline: true }
                );
            
            // Add progress bar
            const progressBar = this.createProgressBar(progressPercent);
            embed.addFields({ name: 'Level Progress', value: progressBar, inline: false });
            
            // Add top games if available
            if (Object.keys(userData.gameStats).length > 0) {
                const topGames = Object.entries(userData.gameStats)
                    .sort((a, b) => b[1].xp - a[1].xp)
                    .slice(0, 3)
                    .map(([game, stats]) => `**${game}**: ${stats.xp} XP`)
                    .join('\n');
                
                embed.addFields({ name: 'Top Games', value: topGames, inline: false });
            }
            
            embed.setTimestamp();
            
            await interaction.reply({ embeds: [embed] });
            
        } catch (error) {
            logger.error('Error in level command:', error);
            await interaction.reply({
                content: 'An error occurred while fetching level information.',
                ephemeral: true
            });
        }
    },
    
    createProgressBar(percent) {
        const total = 20;
        const filled = Math.floor((percent / 100) * total);
        const empty = total - filled;
        
        return '█'.repeat(filled) + '░'.repeat(empty) + ` ${percent}%`;
    }
};
