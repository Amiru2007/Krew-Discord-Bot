const fs = require('fs');
const path = require('path');

class Logger {
    constructor() {
        this.logsDir = './logs';
        this.logFile = path.join(this.logsDir, 'bot.log');
        this.maxLogSize = 10 * 1024 * 1024; // 10MB
        
        this.ensureLogsDirectory();
    }
    
    ensureLogsDirectory() {
        if (!fs.existsSync(this.logsDir)) {
            fs.mkdirSync(this.logsDir, { recursive: true });
        }
    }
    
    formatMessage(level, message, ...args) {
        const timestamp = new Date().toISOString();
        const formattedArgs = args.length > 0 ? ' ' + args.map(arg => 
            typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
        ).join(' ') : '';
        
        return `[${timestamp}] [${level.toUpperCase()}] ${message}${formattedArgs}`;
    }
    
    writeToFile(formattedMessage) {
        try {
            // Check if log file is too large and rotate it
            if (fs.existsSync(this.logFile)) {
                const stats = fs.statSync(this.logFile);
                if (stats.size > this.maxLogSize) {
                    this.rotateLog();
                }
            }
            
            fs.appendFileSync(this.logFile, formattedMessage + '\n');
        } catch (error) {
            console.error('Failed to write to log file:', error);
        }
    }
    
    rotateLog() {
        try {
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const rotatedFile = path.join(this.logsDir, `bot-${timestamp}.log`);
            fs.renameSync(this.logFile, rotatedFile);
            
            // Keep only the last 5 log files
            const logFiles = fs.readdirSync(this.logsDir)
                .filter(file => file.startsWith('bot-') && file.endsWith('.log'))
                .sort()
                .reverse();
            
            if (logFiles.length > 5) {
                logFiles.slice(5).forEach(file => {
                    fs.unlinkSync(path.join(this.logsDir, file));
                });
            }
        } catch (error) {
            console.error('Failed to rotate log file:', error);
        }
    }
    
    info(message, ...args) {
        const formatted = this.formatMessage('info', message, ...args);
        console.log(formatted);
        this.writeToFile(formatted);
    }
    
    warn(message, ...args) {
        const formatted = this.formatMessage('warn', message, ...args);
        console.warn(formatted);
        this.writeToFile(formatted);
    }
    
    error(message, ...args) {
        const formatted = this.formatMessage('error', message, ...args);
        console.error(formatted);
        this.writeToFile(formatted);
    }
    
    debug(message, ...args) {
        // Only log debug messages if NODE_ENV is development
        if (process.env.NODE_ENV === 'development') {
            const formatted = this.formatMessage('debug', message, ...args);
            console.log(formatted);
            this.writeToFile(formatted);
        }
    }
    
    // Clean up old log files on startup
    cleanup() {
        try {
            const logFiles = fs.readdirSync(this.logsDir)
                .filter(file => file.endsWith('.log'))
                .map(file => ({
                    name: file,
                    path: path.join(this.logsDir, file),
                    time: fs.statSync(path.join(this.logsDir, file)).mtime
                }))
                .sort((a, b) => b.time - a.time);
            
            // Keep only the last 10 log files
            if (logFiles.length > 10) {
                logFiles.slice(10).forEach(file => {
                    fs.unlinkSync(file.path);
                });
            }
            
        } catch (error) {
            console.error('Failed to cleanup old logs:', error);
        }
    }
}

module.exports = new Logger();
