# Krew Discord Bot

## Overview

Krew is a Discord bot designed to track multiplayer gaming activity and reward users with an XP-based leveling system. The bot monitors users' Discord presence to detect when they're playing supported multiplayer games, automatically awards XP based on playtime, and provides progression tracking through levels and leaderboards. The system encourages community engagement by focusing specifically on multiplayer gaming sessions.

## User Preferences

Preferred communication style: Simple, everyday language.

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
- **Multiplayer Detection**: Filters for multiplayer gaming sessions to ensure community-focused XP rewards
- **Session Management**: Tracks start/end times and calculates playtime for XP calculation

### XP and Leveling System
- **Time-based Rewards**: XP awarded per minute of gameplay, with different rates per game
- **Exponential Level Scaling**: Uses base XP (100) with 1.5x multiplier for challenging progression
- **Anti-spam Protection**: Cooldowns and rate limiting to prevent XP exploitation

### Security and Anti-abuse
- **Permission-based Commands**: Admin commands require Discord administrator permissions
- **Rate Limiting**: Minimum cooldowns between XP gains and session limits per hour
- **Session Validation**: Ensures only legitimate multiplayer sessions count toward progression

### Logging and Monitoring
- **Structured Logging**: Comprehensive logging system with file rotation and size management
- **Error Handling**: Graceful error recovery with detailed logging for troubleshooting

## External Dependencies

### Discord Integration
- **Discord.js**: Primary framework for Discord API interactions and bot functionality
- **Discord Rich Presence**: Leverages Discord's built-in game detection for automatic tracking

### Runtime Environment
- **Node.js**: JavaScript runtime environment for server-side execution
- **File System**: Native Node.js fs module for JSON data persistence

### Game Database
- **Pre-configured Games**: Built-in support for popular multiplayer games including Valorant, League of Legends, Counter-Strike 2, Overwatch 2, and others
- **Dynamic Game Management**: Admin commands allow adding/removing tracked games with custom XP rates

### No External APIs
- The bot operates entirely within Discord's ecosystem without requiring external web services, databases, or third-party APIs, making it self-contained and easy to deploy