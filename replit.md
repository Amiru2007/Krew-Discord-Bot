# Krew Discord Bot

## Overview

Krew is a Discord bot designed to track gaming activity and reward users with an XP-based leveling system. The bot monitors users' Discord presence to detect when they're playing supported games from a configured list, automatically awards XP based on playtime, and provides progression tracking through levels and leaderboards. The system encourages community engagement by tracking any games added to the configuration list.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes (August 18, 2025)
- Added support for cracked multiplayer games from game3rb with onlinefix
- Implemented voice channel XP tracking (1 XP per minute by default)
- Added case-insensitive game detection for all Discord activities
- Integrated UptimeRobot health check server for 24/7 uptime
- Added `/admin voicexp` command for voice XP management
- Updated bot to track any configured games regardless of multiplayer status

## System Architecture

### Core Bot Framework
- **Discord.js v14**: Modern Discord API wrapper handling bot interactions, slash commands, and presence monitoring
- **Event-driven Architecture**: Responds to Discord presence updates to track gaming activity in real-time
- **Modular Command System**: Slash commands organized by user roles (admin vs user commands)

### Data Management
- **File-based Storage**: JSON files for persistent data storage without external database dependencies
  - `users.json`: User XP, level, and gaming statistics
  - `guilds.json`: Server-specific configurations
  - `games.json`: Tracked games with XP rates and multiplayer settings
  - `levels.json`: Level progression configuration
- **In-memory Tracking**: Active gaming sessions stored in Maps for real-time performance

### Game Tracking System
- **Presence Monitoring**: Listens to Discord Rich Presence updates to detect game activity
- **Configured Game Detection**: Tracks any games in the configured games list, regardless of multiplayer status
- **Case-Insensitive Matching**: Handles different capitalizations (e.g., "VALORANT" matches "Valorant")
- **Session Management**: Tracks start/end times and calculates playtime for XP calculation
- **Voice Channel Tracking**: Awards XP for time spent in voice channels (configurable rate)

### XP and Leveling System
- **Time-based Rewards**: XP awarded per minute of gameplay, with different rates per game
- **Exponential Level Scaling**: Uses base XP (100) with 1.5x multiplier for challenging progression
- **Anti-spam Protection**: Cooldowns and rate limiting to prevent XP exploitation

### Security and Anti-abuse
- **Permission-based Commands**: Admin commands require Discord administrator permissions
- **Rate Limiting**: Minimum cooldowns between XP gains and session limits per hour
- **Session Validation**: Ensures only legitimate gaming sessions count toward progression

### Logging and Monitoring
- **Structured Logging**: Comprehensive logging system with file rotation and size management
- **Error Handling**: Graceful error recovery with detailed logging for troubleshooting
- **Health Check Server**: Express server on port 5000 for external uptime monitoring
- **24/7 Uptime Support**: Compatible with UptimeRobot and other monitoring services

## External Dependencies

### Discord Integration
- **Discord.js**: Primary framework for Discord API interactions and bot functionality
- **Discord Rich Presence**: Leverages Discord's built-in game detection for automatic tracking

### Runtime Environment
- **Node.js**: JavaScript runtime environment for server-side execution
- **File System**: Native Node.js fs module for JSON data persistence
- **Express**: Web server for health check endpoints and 24/7 uptime monitoring

### Game Database
- **Pre-configured Games**: Built-in support for popular games including Valorant, League of Legends, Counter-Strike 2, Overwatch 2, and others
- **Dynamic Game Management**: Admin commands allow adding/removing tracked games with custom XP rates

### No External APIs
- The bot operates entirely within Discord's ecosystem without requiring external web services, databases, or third-party APIs, making it self-contained and easy to deploy