const express = require('express');
const app = express();
const port = process.env.PORT || 5000;

// Health check endpoint for UptimeRobot
app.get('/', (req, res) => {
    res.json({
        status: 'online',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        message: 'Krew Discord Bot is running'
    });
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        bot: 'Krew Discord Bot',
        timestamp: new Date().toISOString()
    });
});

// Start the server
app.listen(port, '0.0.0.0', () => {
    console.log(`Health check server running on port ${port}`);
});

module.exports = app;