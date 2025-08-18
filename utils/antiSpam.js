class AntiSpam {
    constructor() {
        this.userCooldowns = new Map(); // userId -> { game -> lastXpTime }
        this.gameSessionLimits = new Map(); // userId -> { game -> sessionCount }
        
        // Configuration
        this.minCooldown = 30 * 1000; // 30 seconds minimum between XP gains
        this.maxSessionsPerHour = 10; // Maximum game sessions per hour
        this.maxXpPerHour = 1000; // Maximum XP per hour per game
        
        // Cleanup old entries every 10 minutes
        setInterval(() => this.cleanup(), 10 * 60 * 1000);
    }
    
    canEarnXp(userId, gameName) {
        const now = Date.now();
        const userKey = `${userId}_${gameName}`;
        
        // Check cooldown
        if (this.isOnCooldown(userId, gameName, now)) {
            return false;
        }
        
        // Check session limits
        if (this.exceedsSessionLimit(userId, gameName, now)) {
            return false;
        }
        
        // Check XP limits
        if (this.exceedsXpLimit(userId, gameName, now)) {
            return false;
        }
        
        return true;
    }
    
    isOnCooldown(userId, gameName, now) {
        const userCooldowns = this.userCooldowns.get(userId);
        if (!userCooldowns) return false;
        
        const lastXpTime = userCooldowns[gameName];
        if (!lastXpTime) return false;
        
        return (now - lastXpTime) < this.minCooldown;
    }
    
    exceedsSessionLimit(userId, gameName, now) {
        const sessions = this.gameSessionLimits.get(userId);
        if (!sessions) return false;
        
        const gameSessions = sessions[gameName];
        if (!gameSessions) return false;
        
        // Count sessions in the last hour
        const oneHourAgo = now - (60 * 60 * 1000);
        const recentSessions = gameSessions.filter(time => time > oneHourAgo);
        
        return recentSessions.length >= this.maxSessionsPerHour;
    }
    
    exceedsXpLimit(userId, gameName, now) {
        // This would require tracking XP gains over time
        // For now, we'll implement a basic version
        const userCooldowns = this.userCooldowns.get(userId);
        if (!userCooldowns) return false;
        
        const gameData = userCooldowns[`${gameName}_xp`];
        if (!gameData) return false;
        
        const oneHourAgo = now - (60 * 60 * 1000);
        const recentXpGains = gameData.filter(entry => entry.time > oneHourAgo);
        const totalXp = recentXpGains.reduce((sum, entry) => sum + entry.xp, 0);
        
        return totalXp >= this.maxXpPerHour;
    }
    
    recordXpGain(userId, gameName, xpAmount = 1) {
        const now = Date.now();
        
        // Record cooldown
        if (!this.userCooldowns.has(userId)) {
            this.userCooldowns.set(userId, {});
        }
        
        const userCooldowns = this.userCooldowns.get(userId);
        userCooldowns[gameName] = now;
        
        // Record XP gain for limits
        const xpKey = `${gameName}_xp`;
        if (!userCooldowns[xpKey]) {
            userCooldowns[xpKey] = [];
        }
        
        userCooldowns[xpKey].push({ time: now, xp: xpAmount });
        
        // Keep only recent XP gains
        const oneHourAgo = now - (60 * 60 * 1000);
        userCooldowns[xpKey] = userCooldowns[xpKey].filter(entry => entry.time > oneHourAgo);
    }
    
    recordGameSession(userId, gameName) {
        const now = Date.now();
        
        if (!this.gameSessionLimits.has(userId)) {
            this.gameSessionLimits.set(userId, {});
        }
        
        const userSessions = this.gameSessionLimits.get(userId);
        if (!userSessions[gameName]) {
            userSessions[gameName] = [];
        }
        
        userSessions[gameName].push(now);
        
        // Keep only recent sessions
        const oneHourAgo = now - (60 * 60 * 1000);
        userSessions[gameName] = userSessions[gameName].filter(time => time > oneHourAgo);
    }
    
    cleanup() {
        const now = Date.now();
        const oneHourAgo = now - (60 * 60 * 1000);
        
        // Cleanup user cooldowns
        for (const [userId, cooldowns] of this.userCooldowns.entries()) {
            const cleanedCooldowns = {};
            let hasRecentData = false;
            
            for (const [key, value] of Object.entries(cooldowns)) {
                if (key.endsWith('_xp')) {
                    // Clean XP tracking arrays
                    const recentEntries = value.filter(entry => entry.time > oneHourAgo);
                    if (recentEntries.length > 0) {
                        cleanedCooldowns[key] = recentEntries;
                        hasRecentData = true;
                    }
                } else if (typeof value === 'number' && value > oneHourAgo) {
                    // Keep recent cooldown timestamps
                    cleanedCooldowns[key] = value;
                    hasRecentData = true;
                }
            }
            
            if (hasRecentData) {
                this.userCooldowns.set(userId, cleanedCooldowns);
            } else {
                this.userCooldowns.delete(userId);
            }
        }
        
        // Cleanup session limits
        for (const [userId, sessions] of this.gameSessionLimits.entries()) {
            const cleanedSessions = {};
            let hasRecentSessions = false;
            
            for (const [gameName, sessionTimes] of Object.entries(sessions)) {
                const recentSessions = sessionTimes.filter(time => time > oneHourAgo);
                if (recentSessions.length > 0) {
                    cleanedSessions[gameName] = recentSessions;
                    hasRecentSessions = true;
                }
            }
            
            if (hasRecentSessions) {
                this.gameSessionLimits.set(userId, cleanedSessions);
            } else {
                this.gameSessionLimits.delete(userId);
            }
        }
    }
    
    // Get anti-spam statistics
    getStats() {
        return {
            activeUsers: this.userCooldowns.size,
            activeSessions: this.gameSessionLimits.size,
            configuration: {
                minCooldown: this.minCooldown / 1000, // in seconds
                maxSessionsPerHour: this.maxSessionsPerHour,
                maxXpPerHour: this.maxXpPerHour
            }
        };
    }
    
    // Check if user is currently rate limited
    isRateLimited(userId, gameName) {
        const now = Date.now();
        return !this.canEarnXp(userId, gameName);
    }
    
    // Get remaining cooldown time
    getRemainingCooldown(userId, gameName) {
        const userCooldowns = this.userCooldowns.get(userId);
        if (!userCooldowns) return 0;
        
        const lastXpTime = userCooldowns[gameName];
        if (!lastXpTime) return 0;
        
        const now = Date.now();
        const remainingCooldown = this.minCooldown - (now - lastXpTime);
        
        return Math.max(0, remainingCooldown);
    }
}

module.exports = new AntiSpam();
