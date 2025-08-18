const fs = require('fs');
const levelManager = require('./levelManager');
const logger = require('../utils/logger');

class XpManager {
    constructor() {
        this.dataPath = './data/users.json';
        this.guildsPath = './data/guilds.json';
    }
    
    initialize() {
        logger.info('XpManager initialized');
    }
    
    getUserData(userId) {
        try {
            const users = JSON.parse(fs.readFileSync(this.dataPath, 'utf8'));
            return users[userId] || null;
        } catch (error) {
            logger.error('Error reading user data:', error);
            return null;
        }
    }
    
    saveUserData(userId, userData) {
        try {
            const users = JSON.parse(fs.readFileSync(this.dataPath, 'utf8'));
            users[userId] = userData;
            fs.writeFileSync(this.dataPath, JSON.stringify(users, null, 2));
            return true;
        } catch (error) {
            logger.error('Error saving user data:', error);
            return false;
        }
    }
    
    initializeUser(userId, guildId) {
        const userData = {
            totalXp: 0,
            level: 1,
            totalPlayTime: 0, // in minutes
            gameStats: {},
            guilds: [guildId],
            joinedAt: new Date().toISOString(),
            lastActive: new Date().toISOString()
        };
        
        this.saveUserData(userId, userData);
        return userData;
    }
    
    async addXp(userId, guildId, gameName, xpAmount, playTimeMinutes) {
        try {
            let userData = this.getUserData(userId);
            
            if (!userData) {
                userData = this.initializeUser(userId, guildId);
            }
            
            // Update user data
            const oldLevel = levelManager.calculateLevel(userData.totalXp);
            userData.totalXp += xpAmount;
            userData.totalPlayTime += playTimeMinutes;
            userData.lastActive = new Date().toISOString();
            
            // Ensure guild is in user's guild list
            if (!userData.guilds.includes(guildId)) {
                userData.guilds.push(guildId);
            }
            
            // Update game-specific stats
            if (!userData.gameStats[gameName]) {
                userData.gameStats[gameName] = {
                    xp: 0,
                    playTime: 0,
                    sessions: 0
                };
            }
            
            userData.gameStats[gameName].xp += xpAmount;
            userData.gameStats[gameName].playTime += playTimeMinutes;
            userData.gameStats[gameName].sessions += 1;
            
            // Calculate new level
            const newLevel = levelManager.calculateLevel(userData.totalXp);
            userData.level = newLevel;
            
            // Save updated data
            this.saveUserData(userId, userData);
            
            // Check for level up
            if (newLevel > oldLevel) {
                // Get the client instance from the gameTracker module to avoid circular dependency
                const gameTracker = require('./gameTracker');
                const client = gameTracker.getClient ? gameTracker.getClient() : null;
                await this.handleLevelUp(userId, guildId, oldLevel, newLevel, client);
            }
            
            return {
                xpGained: xpAmount,
                totalXp: userData.totalXp,
                oldLevel,
                newLevel,
                leveledUp: newLevel > oldLevel
            };
            
        } catch (error) {
            logger.error('Error adding XP:', error);
            return null;
        }
    }
    
    async handleLevelUp(userId, guildId, oldLevel, newLevel, client) {
        try {
            // Get guild configuration
            const guilds = JSON.parse(fs.readFileSync(this.guildsPath, 'utf8'));
            const guildConfig = guilds[guildId];
            
            if (!guildConfig || !guildConfig.levelUpChannel) {
                return; // No level up channel configured
            }
            
            // Use the client passed as parameter
            if (!client) return;
            const guild = client.guilds.cache.get(guildId);
            
            if (!guild) return;
            
            const channel = guild.channels.cache.get(guildConfig.levelUpChannel);
            const member = await guild.members.fetch(userId).catch(() => null);
            
            if (!channel || !member) return;
            
            // Create level up embed
            const { EmbedBuilder } = require('discord.js');
            const embed = new EmbedBuilder()
                .setTitle('🎉 Level Up!')
                .setDescription(`${member} has reached **Level ${newLevel}**!`)
                .setColor('#00ff00')
                .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
                .addFields(
                    { name: 'Previous Level', value: oldLevel.toString(), inline: true },
                    { name: 'New Level', value: newLevel.toString(), inline: true },
                    { name: 'Total XP', value: this.getUserData(userId).totalXp.toString(), inline: true }
                )
                .setTimestamp();
            
            await channel.send({ embeds: [embed] });
            
            // Handle role rewards if configured
            await this.handleRoleRewards(member, newLevel);
            
            logger.info(`Level up: ${member.user.tag} reached level ${newLevel}`);
            
        } catch (error) {
            logger.error('Error handling level up:', error);
        }
    }
    
    async handleRoleRewards(member, level) {
        try {
            // Define level-based roles (can be moved to config file)
            const levelRoles = {
                5: 'Newcomer',
                10: 'Regular',
                25: 'Veteran',
                50: 'Elite',
                100: 'Legend'
            };
            
            const guild = member.guild;
            const roleName = levelRoles[level];
            
            if (!roleName) return;
            
            // Find or create the role
            let role = guild.roles.cache.find(r => r.name === roleName);
            
            if (!role) {
                // Create role if it doesn't exist
                role = await guild.roles.create({
                    name: roleName,
                    color: this.getRoleColor(level),
                    reason: 'Krew bot level reward role'
                });
            }
            
            // Add role to member
            if (!member.roles.cache.has(role.id)) {
                await member.roles.add(role);
                logger.info(`Added role ${roleName} to ${member.user.tag}`);
            }
            
        } catch (error) {
            logger.error('Error handling role rewards:', error);
        }
    }
    
    getRoleColor(level) {
        const colors = {
            5: '#95a5a6',   // Gray
            10: '#3498db',  // Blue
            25: '#e74c3c',  // Red
            50: '#9b59b6',  // Purple
            100: '#f1c40f' // Gold
        };
        
        return colors[level] || '#95a5a6';
    }
    
    getAllUsers() {
        try {
            return JSON.parse(fs.readFileSync(this.dataPath, 'utf8'));
        } catch (error) {
            logger.error('Error reading all user data:', error);
            return {};
        }
    }
    
    getTopUsers(limit = 10, guildId = null) {
        try {
            const users = this.getAllUsers();
            let userList = Object.entries(users);
            
            // Filter by guild if specified
            if (guildId) {
                userList = userList.filter(([userId, userData]) => 
                    userData.guilds && userData.guilds.includes(guildId)
                );
            }
            
            // Sort by total XP and limit results
            return userList
                .sort((a, b) => b[1].totalXp - a[1].totalXp)
                .slice(0, limit)
                .map(([userId, userData]) => ({
                    userId,
                    ...userData
                }));
                
        } catch (error) {
            logger.error('Error getting top users:', error);
            return [];
        }
    }
}

module.exports = new XpManager();
