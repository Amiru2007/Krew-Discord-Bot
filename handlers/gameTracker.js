const fs = require('fs');
const xpManager = require('./xpManager');
const antiSpam = require('../utils/antiSpam');
const logger = require('../utils/logger');

class GameTracker {
    constructor() {
        this.activeUsers = new Map(); // userId -> { game, startTime, lastUpdate }
        this.trackingInterval = 60000; // 1 minute intervals
        this.client = null; // Store client reference
        
        // Start the tracking loop
        this.startTrackingLoop();
    }
    
    setClient(client) {
        this.client = client;
    }
    
    initialize(client) {
        this.setClient(client);
        logger.info('GameTracker initialized');
    }
    
    getClient() {
        return this.client;
    }
    
    async handlePresenceUpdate(oldPresence, newPresence) {
        try {
            const userId = newPresence.userId;
            const member = newPresence.member;
            
            if (!member || member.bot) return;
            
            const games = this.getTrackedGames();
            const currentActivity = this.getCurrentGame(newPresence);
            const wasPlaying = this.activeUsers.has(userId);
            
            // Debug logging
            if (currentActivity) {
                logger.debug(`${member.user.tag} is playing: ${currentActivity.name}`);
                const gameConfig = this.findGameConfig(games, currentActivity.name);
                if (gameConfig) {
                    logger.debug(`Game ${currentActivity.name} is tracked! (matched: ${gameConfig.matchedName})`);
                } else {
                    logger.debug(`Game ${currentActivity.name} is NOT tracked`);
                }
            }
            
            // User stopped playing or switched games
            if (wasPlaying) {
                const activeSession = this.activeUsers.get(userId);
                
                // If user stopped playing or switched to a different game
                if (!currentActivity || currentActivity.name !== activeSession.game) {
                    await this.endGameSession(userId, activeSession);
                    this.activeUsers.delete(userId);
                }
            }
            
            // User started playing a tracked multiplayer game
            const gameConfig = currentActivity ? this.findGameConfig(games, currentActivity.name) : null;
            if (currentActivity && gameConfig && !wasPlaying) {
                logger.debug(`Checking multiplayer status for ${currentActivity.name}...`);
                logger.debug(`Activity details:`, {
                    name: currentActivity.name,
                    details: currentActivity.details,
                    state: currentActivity.state,
                    party: currentActivity.party
                });
                
                // For testing, let's be more lenient with multiplayer detection
                const isMultiplayer = this.isMultiplayerSession(currentActivity);
                logger.debug(`Is multiplayer: ${isMultiplayer}`);
                
                if (isMultiplayer) {
                    this.activeUsers.set(userId, {
                        game: gameConfig.matchedName, // Use the matched name from config
                        startTime: Date.now(),
                        lastUpdate: Date.now(),
                        guildId: member.guild.id
                    });
                    
                    logger.info(`Started tracking ${gameConfig.matchedName} for ${member.user.tag}`);
                } else {
                    logger.debug(`Not tracking ${currentActivity.name} for ${member.user.tag} - not detected as multiplayer`);
                }
            }
            
        } catch (error) {
            logger.error('Error in handlePresenceUpdate:', error);
        }
    }
    
    getCurrentGame(presence) {
        if (!presence.activities) return null;
        
        // Look for gaming activities
        const gameActivity = presence.activities.find(activity => 
            activity.type === 0 && // PLAYING type
            activity.name
        );
        
        return gameActivity;
    }
    
    isMultiplayerSession(activity) {
        // For testing purposes, let's assume all tracked games are multiplayer by default
        // since we only track multiplayer games in our config
        
        // Check for party information first (most reliable)
        if (activity.party && activity.party.size && activity.party.size[0] > 1) {
            logger.debug(`Multiplayer detected via party size: ${activity.party.size[0]}`);
            return true;
        }
        
        // Check for multiplayer keywords in details/state
        const multiplayerKeywords = [
            'party', 'squad', 'team', 'lobby', 'match', 'online',
            'multiplayer', 'co-op', 'pvp', 'battle', 'ranked',
            'competitive', 'unrated', 'deathmatch', 'spike rush'
        ];
        
        const activityText = `${activity.details || ''} ${activity.state || ''}`.toLowerCase();
        const hasKeyword = multiplayerKeywords.some(keyword => activityText.includes(keyword));
        
        if (hasKeyword) {
            logger.debug(`Multiplayer detected via keywords in: "${activityText}"`);
            return true;
        }
        
        // For games like Valorant, if we have any rich presence data, assume it's multiplayer
        // since the game is inherently multiplayer
        const alwaysMultiplayerGames = ['valorant', 'league of legends', 'counter-strike 2', 'overwatch 2'];
        if (alwaysMultiplayerGames.includes(activity.name.toLowerCase()) && (activity.details || activity.state)) {
            logger.debug(`Multiplayer assumed for ${activity.name} with rich presence`);
            return true;
        }
        
        logger.debug(`Not detected as multiplayer - no party, keywords, or known multiplayer game`);
        return false;
    }
    
    async endGameSession(userId, session) {
        try {
            const playTime = Math.floor((Date.now() - session.startTime) / 1000 / 60); // minutes
            
            if (playTime < 1) return; // Ignore very short sessions
            
            // Anti-spam check
            if (!antiSpam.canEarnXp(userId, session.game)) {
                logger.warn(`Anti-spam triggered for ${userId} in ${session.game}`);
                return;
            }
            
            const games = this.getTrackedGames();
            const gameConfig = games[session.game];
            
            if (!gameConfig) return;
            
            const xpEarned = Math.floor(playTime * gameConfig.xpPerMinute);
            
            if (xpEarned > 0) {
                await xpManager.addXp(userId, session.guildId, session.game, xpEarned, playTime);
                antiSpam.recordXpGain(userId, session.game);
                
                logger.info(`Awarded ${xpEarned} XP to ${userId} for ${playTime}m of ${session.game}`);
            }
            
        } catch (error) {
            logger.error('Error ending game session:', error);
        }
    }
    
    startTrackingLoop() {
        setInterval(() => {
            this.updateActiveSessions();
        }, this.trackingInterval);
    }
    
    async updateActiveSessions() {
        for (const [userId, session] of this.activeUsers.entries()) {
            try {
                const now = Date.now();
                const sessionTime = Math.floor((now - session.lastUpdate) / 1000 / 60);
                
                if (sessionTime >= 1) { // Award XP every minute
                    const games = this.getTrackedGames();
                    const gameConfig = games[session.game];
                    
                    if (gameConfig && antiSpam.canEarnXp(userId, session.game)) {
                        const xpEarned = gameConfig.xpPerMinute;
                        await xpManager.addXp(userId, session.guildId, session.game, xpEarned, 1);
                        antiSpam.recordXpGain(userId, session.game);
                        
                        session.lastUpdate = now;
                        
                        logger.debug(`Awarded ${xpEarned} XP to ${userId} for ${session.game}`);
                    }
                }
            } catch (error) {
                logger.error(`Error updating session for ${userId}:`, error);
            }
        }
    }
    
    getTrackedGames() {
        try {
            return JSON.parse(fs.readFileSync('./config/games.json', 'utf8'));
        } catch (error) {
            logger.error('Error reading games config:', error);
            return {};
        }
    }
    
    findGameConfig(games, activityName) {
        // First try exact match
        if (games[activityName]) {
            return { ...games[activityName], matchedName: activityName };
        }
        
        // Try case-insensitive match
        const lowerActivityName = activityName.toLowerCase();
        for (const [gameName, config] of Object.entries(games)) {
            if (gameName.toLowerCase() === lowerActivityName) {
                return { ...config, matchedName: gameName };
            }
        }
        
        return null;
    }
}

module.exports = new GameTracker();
