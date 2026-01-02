const mongoose = require('mongoose');
const GuildDataSchema = new mongoose.Schema({
    language: { type: String, default: "English" },
    welcomer: {
        name: { type: String },
        channel: { type: String },
        content: { type: String },
        embeds: { type: Object, default: [] }
    }
}, { timestamps: true });
const GuildData = mongoose.model('GuildData', GuildDataSchema);
async function ConnectDB() {
    try {
        await mongoose.connect(`mongodb+srv://imohammedali999:anaxahmmed.2@databases.gvj0kcj.mongodb.net/`, { dbName: "Vortex" });
        console.log('[※ Project Manager]: Connected to MongoDB ✅'.green);
    } catch (error) {
        console.error(`[※ Errors Manager]: ❌ Failed to connect to MongoDB: ${error}`.red);
    }
}
module.exports = { ConnectDB, GuildData };