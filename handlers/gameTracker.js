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
            if (currentActivity && games[currentActivity.name] && !wasPlaying) {
                // Check if user is in a party/group (indicates multiplayer)
                if (this.isMultiplayerSession(currentActivity)) {
                    this.activeUsers.set(userId, {
                        game: currentActivity.name,
                        startTime: Date.now(),
                        lastUpdate: Date.now(),
                        guildId: member.guild.id
                    });
                    
                    logger.info(`Started tracking ${currentActivity.name} for ${member.user.tag}`);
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
        // Check various indicators that suggest multiplayer gameplay
        if (!activity.party && !activity.details && !activity.state) {
            return false; // Likely single player if no rich presence
        }
        
        // Check for party information
        if (activity.party && activity.party.size && activity.party.size[0] > 1) {
            return true;
        }
        
        // Check for multiplayer keywords in details/state
        const multiplayerKeywords = [
            'party', 'squad', 'team', 'lobby', 'match', 'online',
            'multiplayer', 'co-op', 'pvp', 'battle', 'ranked'
        ];
        
        const activityText = `${activity.details || ''} ${activity.state || ''}`.toLowerCase();
        
        return multiplayerKeywords.some(keyword => activityText.includes(keyword));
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
}

module.exports = new GameTracker();
