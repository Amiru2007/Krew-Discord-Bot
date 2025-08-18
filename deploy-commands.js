const { REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');

// Load environment variables
const token = process.env.DISCORD_TOKEN;

// We'll get the client ID from the bot when it's running
// For now, let's create a simpler approach by adding command registration to the main bot

if (!token) {
    console.error('DISCORD_TOKEN environment variable is not set');
    process.exit(1);
}

const commands = [];

// Load commands from files
const commandFolders = ['commands'];

for (const folder of commandFolders) {
    const commandFiles = fs.readdirSync(path.join(__dirname, folder)).filter(file => file.endsWith('.js'));
    
    for (const file of commandFiles) {
        const command = require(path.join(__dirname, folder, file));
        if (command.data && command.execute) {
            commands.push(command.data.toJSON());
            console.log(`Loaded command: ${command.data.name}`);
        }
    }
}

// Create REST instance
const rest = new REST({ version: '10' }).setToken(token);

// Deploy commands
(async () => {
    try {
        console.log(`Started refreshing ${commands.length} application (/) commands.`);

        // Register commands globally (takes up to 1 hour to update)
        // For faster testing, you can use guild-specific commands instead
        const data = await rest.put(
            Routes.applicationCommands(clientId),
            { body: commands },
        );

        console.log(`Successfully reloaded ${data.length} application (/) commands.`);
        console.log('Commands deployed:', data.map(cmd => cmd.name).join(', '));
        
    } catch (error) {
        console.error('Error deploying commands:', error);
        
        if (error.code === 50001) {
            console.log('Note: Missing Access - Make sure the bot is added to your server with the "applications.commands" scope');
        }
        
        if (error.code === 40003) {
            console.log('Note: Resource is being rate limited - Try again in a few minutes');
        }
    }
})();