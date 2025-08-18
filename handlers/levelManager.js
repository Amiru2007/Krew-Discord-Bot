const fs = require('fs');
const logger = require('../utils/logger');

class LevelManager {
    constructor() {
        this.levelsPath = './config/levels.json';
        this.loadLevelConfig();
    }
    
    initialize() {
        logger.info('LevelManager initialized');
    }
    
    loadLevelConfig() {
        try {
            this.levelConfig = JSON.parse(fs.readFileSync(this.levelsPath, 'utf8'));
        } catch (error) {
            logger.error('Error loading level config:', error);
            // Fallback to default config
            this.levelConfig = {
                baseXp: 100,
                multiplier: 1.5,
                maxLevel: 200
            };
        }
    }
    
    calculateLevel(totalXp) {
        if (totalXp <= 0) return 1;
        
        let level = 1;
        let xpNeeded = this.levelConfig.baseXp;
        let currentXp = totalXp;
        
        while (currentXp >= xpNeeded && level < this.levelConfig.maxLevel) {
            currentXp -= xpNeeded;
            level++;
            xpNeeded = Math.floor(xpNeeded * this.levelConfig.multiplier);
        }
        
        return Math.min(level, this.levelConfig.maxLevel);
    }
    
    getXpForLevel(level) {
        if (level <= 1) return 0;
        
        let totalXp = 0;
        let xpNeeded = this.levelConfig.baseXp;
        
        for (let i = 1; i < level; i++) {
            totalXp += xpNeeded;
            if (i < this.levelConfig.maxLevel) {
                xpNeeded = Math.floor(xpNeeded * this.levelConfig.multiplier);
            }
        }
        
        return totalXp;
    }
    
    getXpToNextLevel(currentXp) {
        const currentLevel = this.calculateLevel(currentXp);
        const nextLevelXp = this.getXpForLevel(currentLevel + 1);
        return nextLevelXp - currentXp;
    }
    
    getLevelProgress(currentXp) {
        const currentLevel = this.calculateLevel(currentXp);
        const currentLevelXp = this.getXpForLevel(currentLevel);
        const nextLevelXp = this.getXpForLevel(currentLevel + 1);
        const progressXp = currentXp - currentLevelXp;
        const neededXp = nextLevelXp - currentLevelXp;
        
        return {
            currentLevel,
            progressXp,
            neededXp,
            percentage: Math.floor((progressXp / neededXp) * 100)
        };
    }
    
    // Calculate estimated time to next level based on average XP gain
    getEstimatedTimeToNextLevel(userData) {
        try {
            if (!userData || !userData.totalPlayTime || userData.totalPlayTime === 0) {
                return null;
            }
            
            const avgXpPerMinute = userData.totalXp / userData.totalPlayTime;
            const xpToNext = this.getXpToNextLevel(userData.totalXp);
            const estimatedMinutes = Math.ceil(xpToNext / avgXpPerMinute);
            
            return {
                minutes: estimatedMinutes,
                hours: Math.floor(estimatedMinutes / 60),
                avgXpPerMinute: Math.round(avgXpPerMinute * 10) / 10
            };
            
        } catch (error) {
            logger.error('Error calculating estimated time to next level:', error);
            return null;
        }
    }
    
    // Get level statistics - to be called with users data passed as parameter
    getLevelStats(users) {
        try {
            if (!users || Object.keys(users).length === 0) {
                return null;
            }
            
            const levels = {};
            
            Object.values(users).forEach(userData => {
                const level = this.calculateLevel(userData.totalXp);
                levels[level] = (levels[level] || 0) + 1;
            });
            
            return {
                totalUsers: Object.keys(users).length,
                levelDistribution: levels,
                highestLevel: Math.max(...Object.keys(levels).map(Number)),
                averageLevel: this.calculateAverageLevel(users)
            };
            
        } catch (error) {
            logger.error('Error getting level stats:', error);
            return null;
        }
    }
    
    calculateAverageLevel(users) {
        const totalLevels = Object.values(users).reduce((sum, userData) => {
            return sum + this.calculateLevel(userData.totalXp);
        }, 0);
        
        return Math.round((totalLevels / Object.keys(users).length) * 10) / 10;
    }
    
    // Update level configuration
    updateLevelConfig(newConfig) {
        try {
            this.levelConfig = { ...this.levelConfig, ...newConfig };
            fs.writeFileSync(this.levelsPath, JSON.stringify(this.levelConfig, null, 2));
            logger.info('Level configuration updated');
            return true;
        } catch (error) {
            logger.error('Error updating level config:', error);
            return false;
        }
    }
}

module.exports = new LevelManager();
