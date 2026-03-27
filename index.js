const { 
  Client, 
  GatewayIntentBits, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle, 
  SlashCommandBuilder,
  REST,
  Routes 
} = require('discord.js');

// 🔐 TOKEN from Replit Secrets
const TOKEN = process.env.TOKEN;

// 🆔 Replace these
const CLIENT_ID = '1486880470317666495';
const GUILD_ID = '994401438878945380';

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

// ---------------- QUESTIONS ----------------
const questions = [
  "When faced with a locked door, you...",
  "Your greatest strength is...",
  "In a fight, you prefer to...",
  "Your ideal weapon is...",
  "What motivates you most?",
  "Your biggest weakness is...",
  "Your role in a group is usually...",
  "If betrayed, you would...",
  "Your preferred environment is...",
  "You value...",
  "How do you solve problems?",
  "Your ideal companion is...",
  "In combat, your focus is...",
  "What scares you most?",
  "Your moral compass is...",
  "You prefer to learn through...",
  "What kind of reputation do you want?",
  "When resting, you...",
  "Your approach to power is...",
  "Your ultimate goal is..."
];

const answers = ["A", "B", "C", "D"];

// ---------------- ROLE SCORES ----------------
const baseScores = {
  thief: 0,
  assassin: 0,
  battle_mage: 0,
  mage: 0,
  archer: 0,
  bard: 0,
  knight: 0,
  cleric: 0,
  necromancer: 0,
  monk: 0
};

// ---------------- SCORE LOGIC ----------------
function scoreAnswer(answer, score) {
  switch(answer) {
    case "A":
      score.thief++;
      score.assassin++;
      score.archer++;
      break;
    case "B":
      score.knight++;
      score.monk++;
      break;
    case "C":
      score.mage++;
      score.battle_mage++;
      score.necromancer++;
      break;
    case "D":
      score.bard++;
      score.cleric++;
      break;
  }
}

// ---------------- USER DATA ----------------
const userProgress = new Map();

// ---------------- SLASH COMMAND ----------------
client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'quiz') {
    userProgress.set(interaction.user.id, {
      question: 0,
      score: JSON.parse(JSON.stringify(baseScores))
    });

    sendQuestion(interaction);
  }
});

// ---------------- SEND QUESTION ----------------
async function sendQuestion(interaction) {
  const data = userProgress.get(interaction.user.id);
  const qIndex = data.question;

  const row = new ActionRowBuilder().addComponents(
    answers.map(letter =>
      new ButtonBuilder()
        .setCustomId(letter)
        .setLabel(letter)
        .setStyle(ButtonStyle.Primary)
    )
  );

  await interaction.reply({
    content: `**Q${qIndex + 1}:** ${questions[qIndex]}`,
    components: [row],
    ephemeral: true
  });
}

// ---------------- BUTTON HANDLER ----------------
client.on('interactionCreate', async interaction => {
  if (!interaction.isButton()) return;

  const userData = userProgress.get(interaction.user.id);
  if (!userData) return;

  scoreAnswer(interaction.customId, userData.score);
  userData.question++;

  if (userData.question >= questions.length) {
    return finishQuiz(interaction);
  }

  const row = new ActionRowBuilder().addComponents(
    answers.map(letter =>
      new ButtonBuilder()
        .setCustomId(letter)
        .setLabel(letter)
        .setStyle(ButtonStyle.Primary)
    )
  );

  await interaction.update({
    content: `**Q${userData.question + 1}:** ${questions[userData.question]}`,
    components: [row]
  });
});

// ---------------- FINISH QUIZ ----------------
async function finishQuiz(interaction) {
  const userData = userProgress.get(interaction.user.id);

  const result = Object.entries(userData.score)
    .sort((a, b) => b[1] - a[1])[0][0];

  const roleName = result.replace("_", " ");

  await interaction.update({
    content: `✨ Your class is: **${roleName.toUpperCase()}**`,
    components: []
  });

  // Assign role
  const guild = interaction.guild;
  const member = await guild.members.fetch(interaction.user.id);

  const role = guild.roles.cache.find(
    r => r.name.toLowerCase() === roleName
  );

  if (role) {
    await member.roles.add(role);
  }

  userProgress.delete(interaction.user.id);
}

// ---------------- REGISTER COMMAND ----------------
const commands = [
  new SlashCommandBuilder()
    .setName('quiz')
    .setDescription('Start your character quiz')
].map(cmd => cmd.toJSON());

const rest = new REST({ version: '10' }).setToken(TOKEN);

(async () => {
  await rest.put(
    Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
    { body: commands }
  );
})();

client.login(TOKEN);
