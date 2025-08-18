const fs = require('fs');
const xpManager = require('./xpManager');
const antiSpam = require('../utils/antiSpam');
const logger = require('../utils/logger');

class VoiceTracker {
    constructor() {
        this.activeVoiceUsers = new Map(); // userId -> { channelId, startTime, lastUpdate, guildId }
        this.voiceXpRate = 1; // 1 XP per minute in voice channels
        this.trackingInterval = 60000; // 1 minute intervals
        this.client = null;
        
        // Start the tracking loop
        this.startTrackingLoop();
    }
    
    setClient(client) {
        this.client = client;
    }
    
    initialize(client) {
        this.setClient(client);
        logger.info('VoiceTracker initialized');
    }
    
    async handleVoiceStateUpdate(oldState, newState) {
        try {
            const userId = newState.id;
            const member = newState.member;
            
            if (!member || member.bot) return;
            
            const wasInVoice = this.activeVoiceUsers.has(userId);
            const isNowInVoice = newState.channelId !== null;
            
            // User left voice channel
            if (wasInVoice && !isNowInVoice) {
                await this.endVoiceSession(userId);
                this.activeVoiceUsers.delete(userId);
                logger.debug(`${member.user.tag} left voice channel`);
            }
            // User joined voice channel
            else if (!wasInVoice && isNowInVoice) {
                this.activeVoiceUsers.set(userId, {
                    channelId: newState.channelId,
                    startTime: Date.now(),
                    lastUpdate: Date.now(),
                    guildId: newState.guild.id
                });
                logger.debug(`${member.user.tag} joined voice channel: ${newState.channel.name}`);
            }
            // User switched voice channels
            else if (wasInVoice && isNowInVoice && oldState.channelId !== newState.channelId) {
                // End old session and start new one
                await this.endVoiceSession(userId);
                
                this.activeVoiceUsers.set(userId, {
                    channelId: newState.channelId,
                    startTime: Date.now(),
                    lastUpdate: Date.now(),
                    guildId: newState.guild.id
                });
                logger.debug(`${member.user.tag} switched to voice channel: ${newState.channel.name}`);
            }
            
        } catch (error) {
            logger.error('Error in handleVoiceStateUpdate:', error);
        }
    }
    
    async endVoiceSession(userId) {
        try {
            const session = this.activeVoiceUsers.get(userId);
            if (!session) return;
            
            const sessionTime = Math.floor((Date.now() - session.startTime) / 1000 / 60); // minutes
            
            if (sessionTime < 1) return; // Ignore very short sessions
            
            // Anti-spam check for voice XP
            if (!antiSpam.canEarnXp(userId, 'voice_channel')) {
                logger.warn(`Voice XP anti-spam triggered for ${userId}`);
                return;
            }
            
            const xpEarned = Math.floor(sessionTime * this.voiceXpRate);
            
            if (xpEarned > 0) {
                await xpManager.addXp(userId, session.guildId, 'Voice Channel', xpEarned, sessionTime);
                antiSpam.recordXpGain(userId, 'voice_channel');
                
                logger.info(`Awarded ${xpEarned} voice XP to ${userId} for ${sessionTime}m in voice channel`);
            }
            
        } catch (error) {
            logger.error('Error ending voice session:', error);
        }
    }
    
    startTrackingLoop() {
        setInterval(() => {
            this.updateActiveVoiceSessions();
        }, this.trackingInterval);
    }
    
    async updateActiveVoiceSessions() {
        for (const [userId, session] of this.activeVoiceUsers.entries()) {
            try {
                const now = Date.now();
                const sessionTime = Math.floor((now - session.lastUpdate) / 1000 / 60);
                
                if (sessionTime >= 1) { // Award XP every minute
                    if (antiSpam.canEarnXp(userId, 'voice_channel')) {
                        await xpManager.addXp(userId, session.guildId, 'Voice Channel', this.voiceXpRate, 1);
                        antiSpam.recordXpGain(userId, 'voice_channel');
                        
                        session.lastUpdate = now;
                        
                        logger.debug(`Awarded ${this.voiceXpRate} voice XP to ${userId}`);
                    }
                }
            } catch (error) {
                logger.error(`Error updating voice session for ${userId}:`, error);
            }
        }
    }
    
    getVoiceXpRate() {
        return this.voiceXpRate;
    }
    
    setVoiceXpRate(rate) {
        this.voiceXpRate = Math.max(1, Math.min(10, rate)); // Between 1-10 XP per minute
        logger.info(`Voice XP rate set to ${this.voiceXpRate} XP/minute`);
    }
    
    getActiveVoiceUsers() {
        return Array.from(this.activeVoiceUsers.keys());
    }
}

module.exports = new VoiceTracker();