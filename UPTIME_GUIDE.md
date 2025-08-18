# 24/7 Uptime Setup Guide

## Overview
Your Krew Discord bot now includes a health check server that allows external monitoring services like UptimeRobot to keep it online 24/7.

## How It Works
The bot runs an Express server on port 5000 that responds to health check requests. When UptimeRobot pings this endpoint regularly, it prevents your Replit from going to sleep.

## Health Check Endpoints
- **Main endpoint**: `https://your-repl-name.your-username.repl.co/`
- **Health check**: `https://your-repl-name.your-username.repl.co/health`

Both endpoints return JSON with bot status information.

## Setting Up UptimeRobot (Free)

### Step 1: Get Your Bot's URL
1. In Replit, click the "Open in new tab" button when your bot is running
2. Copy the URL (it should look like: `https://krew-discord-bot.your-username.repl.co`)
3. Test the URL in your browser - you should see a JSON response

### Step 2: Create UptimeRobot Account
1. Go to [uptimerobot.com](https://uptimerobot.com)
2. Sign up for a free account
3. Verify your email address

### Step 3: Add Monitor
1. In your UptimeRobot dashboard, click "Add New Monitor"
2. Configure the monitor:
   - **Monitor Type**: HTTP(s)
   - **Friendly Name**: Krew Discord Bot
   - **URL**: Your bot's health check URL
   - **Monitoring Interval**: 5 minutes (free plan)
   - **Monitor Timeout**: 30 seconds
3. Click "Create Monitor"

### Step 4: Verify Setup
1. Wait a few minutes for the first ping
2. Check your UptimeRobot dashboard - status should show "Up"
3. Your bot will now stay online 24/7

## Alternative Monitoring Services

If you prefer other services, these also work:

### Pingdom (Free tier available)
- Similar setup to UptimeRobot
- Supports mobile notifications

### StatusCake (Free tier available)
- More advanced features
- Detailed uptime reports

### Simple Cron Job
If you have access to a server, you can create a simple cron job:
```bash
# Add to crontab (runs every 5 minutes)
*/5 * * * * curl -s https://your-bot-url.repl.co > /dev/null
```

## Troubleshooting

### Bot Shows as Down
1. Check if your Replit is running
2. Verify the health check URL loads in your browser
3. Ensure no code errors are preventing the server from starting

### UptimeRobot Not Working
1. Double-check the URL in your monitor settings
2. Make sure the URL is publicly accessible
3. Try accessing the URL from an incognito/private browser window

### Replit Still Going to Sleep
1. Ensure UptimeRobot is pinging at least every 5 minutes
2. Check that the Express server is running (look for "Health check server running on port 5000" in logs)
3. Verify your Replit account hasn't hit usage limits

## Benefits of 24/7 Uptime

With proper monitoring:
- Your Discord bot stays online continuously
- Users can earn XP and check levels anytime
- No missed game sessions or XP tracking
- Consistent level-up announcements
- Reliable command responses

## Monitoring Your Uptime

UptimeRobot provides:
- Real-time status monitoring
- Email notifications for downtime
- Uptime percentage statistics
- Response time tracking
- Monthly uptime reports

You can access detailed statistics and set up additional notifications through your UptimeRobot dashboard.