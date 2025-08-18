# Krew Discord Bot - User Guide

## What is Krew Bot?

Krew is a Discord bot that tracks your multiplayer gaming activity and rewards you with XP points. The more you play supported multiplayer games, the more XP you earn and the higher your level becomes!

## How It Works

1. **Automatic Tracking**: The bot monitors your Discord Rich Presence to detect when you're playing supported games
2. **Multiplayer Focus**: Only multiplayer gaming sessions count toward XP (single-player games are ignored)
3. **XP Rewards**: You earn XP per minute of gameplay, with different rates for different games
4. **Level Progression**: As you earn XP, you automatically level up with an exponential scaling system
5. **Community Features**: Compare your progress with other server members through leaderboards

## User Commands

### `/level` - Check Your Progress
- **Usage**: `/level [user]`
- **Description**: View your current level, XP, and gaming statistics
- **Examples**:
  - `/level` - Check your own stats
  - `/level @friend` - Check another user's stats

### `/level leaderboard`
- **Usage**: `/level leaderboard [limit]`
- **Description**: View the top players on the server
- **Example**: `/level leaderboard 10` - Show top 10 players

## Supported Games

The bot currently tracks these popular multiplayer games:

- **Valorant** (5 XP/minute)
- **League of Legends** (4 XP/minute)  
- **Counter-Strike 2** (4 XP/minute)
- **Overwatch 2** (4 XP/minute)
- **Apex Legends** (4 XP/minute)
- **Rocket League** (3 XP/minute)
- **Fortnite** (3 XP/minute)
- **Call of Duty: Warzone** (4 XP/minute)
- **Among Us** (2 XP/minute)
- **Fall Guys** (2 XP/minute)

*Note: Games must be detected as multiplayer sessions to earn XP*

## Level System

- **Starting Level**: Everyone begins at Level 1
- **Base XP**: 100 XP needed for Level 2
- **Scaling**: Each level requires 1.5x more XP than the previous level
- **Maximum Level**: 200

### Level Rewards

Earn special roles as you progress:
- **Level 5**: Newcomer role
- **Level 10**: Regular role
- **Level 25**: Veteran role
- **Level 50**: Elite role
- **Level 100**: Legend role

## How to Start Earning XP

1. **Join the Discord server** where Krew bot is installed
2. **Start playing a supported multiplayer game** on your computer
3. **Make sure Discord Rich Presence is enabled** in your game settings
4. **Play with friends or in multiplayer modes** - solo play won't count
5. **Watch your XP grow** every minute you play!

## Tips for Maximum XP

- Play games with higher XP rates (like Valorant at 5 XP/minute)
- Ensure you're in multiplayer lobbies or parties
- Keep Discord running while gaming
- Check your progress regularly with `/level`

## Bot Mentions

You can mention the bot (@Krew) in any channel to get a quick help message with basic information about commands and features.

## Anti-Spam Protection

The bot has built-in protections to ensure fair play:
- Cooldowns between XP gains
- Session limits per hour
- Validation that gaming sessions are legitimate multiplayer activities

## Getting Help

If you have questions or issues:
1. Use `/level` to check if your gaming is being tracked
2. Mention the bot (@Krew) for quick help
3. Contact server administrators for bot configuration issues
4. Make sure your game supports Discord Rich Presence

## Admin Features

Server administrators have access to additional commands through `/admin`:
- Add or remove tracked games
- Configure XP rates for games
- Set up level-up announcement channels
- Manage bot settings per server

---

**Have fun gaming and leveling up with Krew!** 🎮