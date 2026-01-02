const express = require('express');
const session = require('express-session');
const cors = require("cors");
const { MongoStore } = require('connect-mongo');
const DiscordOauth2 = require("discord-oauth2");
const { ConnectDB, GuildData } = require('./MongoDBManager');
const BotSettings = require('./settings.json');
require('colors');
ConnectDB();
const app = express();
app.use(express.json());
const oauth = new DiscordOauth2();
app.use(session({
  secret: 'secret-key',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: BotSettings.MongoDB,
    ttl: 2592000
  }),
  cookie: { maxAge: 2592000000 }
}));
app.use(cors({
  origin: "http://vortexbot.web.app",
  credentials: true
}));
app.get('/dashboard', (req, res) => {
  if (req.session.user) {
    res.json({
      user: req.session.user,
      guilds: req.session.guilds || []
    });
  } else {
    res.json({ user: null });
  }
});
app.get('/server/:id', async (req, res) => {
  const { id } = req.params;
  const guild = await fetch(`https://discord.com/api/v10/guilds/${id}?with_counts=true`, {
    headers: { Authorization: `Bot ${BotSettings.Token}`}
  }).then(res => res.json());
  const channels = await fetch(`https://discord.com/api/v10/guilds/${id}/channels`, {
    headers: { Authorization: `Bot ${BotSettings.Token}`}
  }).then(res => res.json());
  const settings = await GuildData.findOne({ id: id });
  res.json({ guild, channels, settings });
});
app.get('/server/:id/updatelanguage/:language', async (req, res) => {
    const { id, language } = req.params;
    const server = await GuildData.findOne({ id: id });
    server.language = language;
    await server.save();
    res.json({ success: true, message: "Language saved successfully"});
});
app.post('/:ServerID/welcomer', async (req, res) => {
  try {
    const { ServerID } = req.params;
    const { message, channel } = req.body;
    const server = await GuildData.findOne({ id: ServerID });
    if (!server) return res.status(404).json({ error: "Server not found" });
    server.WelcomerMessage = message, server.WelcomerChannel = channel;
    await server.save();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});
app.get('/login', (req, res) => {
  res.redirect(`https://discord.com/oauth2/authorize?client_id=1092806624093151252&response_type=code&redirect_uri=http%3A%2F%2Flocalhost%3A3001%2Flogin%2Fcallback&scope=identify+guilds`);
});
app.get("/login/callback", async (req, res) => {
  const code = req.query.code;

  try {
    const token = await oauth.tokenRequest({
      clientId: "1092806624093151252",
      clientSecret: "dU3b4LwwF88Cm4ke8aRgtQa55RJn8hXc",
      code,
      scope: "identify guilds",
      grantType: "authorization_code",
      redirectUri: "http://localhost:3001/login/callback"
    });
    const user = await oauth.getUser(token.access_token);
    const guilds = await oauth.getUserGuilds(token.access_token);
    req.session.user = user;
    req.session.guilds = guilds;
    res.redirect("http://localhost:3000/dashboard");
  } catch (error) {
    console.error(error);
    res.status(500).send("حدث خطأ أثناء تسجيل الدخول");
  }
});
app.get('/logout', (req, res) => {
  req.session.destroy(error => {
    if (error) return res.status(500).json({ success: false });
    res.clearCookie('connect.sid');
    res.json({ success: true });
  });
});
app.listen(3001, () => console.log('Server running on http://localhost:3001'));