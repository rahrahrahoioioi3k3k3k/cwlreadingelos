require("dotenv").config();
const { Client, GatewayIntentBits, ActivityType, EmbedBuilder } = require("discord.js");
const axios = require('axios');
const fs = require('fs');
const cron = require('node-cron');

const client = new Client({
    intents: [GatewayIntentBits.Guilds],
});

// Cấu hình đường dẫn file data và ID Kênh hiển thị
const DATA_FILE = './command/user.json'; 
const LEADERBOARD_CHANNEL_ID = '1359853999167246336'; // Nhớ thay bằng ID kênh chat của bạn nhé!

// Hàm đọc file JSON
const readData = () => {
    try {
        return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8') || '{}');
    } catch (e) {
        return {};
    }
};

// Hàm ghi file JSON
const writeData = (data) => fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));

// Hàm gọi API Chess.com lấy ELO Rapid
async function getChessElo(username) {
    try {
        const response = await axios.get(`https://api.chess.com/pub/player/${username}/stats`, {
            headers: { 'User-Agent': 'DiscordChessBot/1.0 (contact: test@example.com)' }
        });
        
        // Lấy ELO cờ nhanh (Rapid). Bạn có thể đổi thành chess_blitz nếu thích cờ chớp
        const rapidElo = response.data.chess_rapid?.last?.rating || 'Chưa có';
        return rapidElo;
    } catch (error) {
        console.error(`Không tìm thấy user ${username} trên Chess.com`);
        return null;
    }
}

// Hàm tổng hợp dữ liệu và gửi Leaderboard
async function updateLeaderboard() {
    const users = readData();
    const leaderboardData = [];

    for (const [discordId, chessUsername] of Object.entries(users)) {
        const elo = await getChessElo(chessUsername);
        if (elo && elo !== 'Chưa có') {
            leaderboardData.push({ discordId, chessUsername, elo });
        }
    }

    // Sắp xếp ELO từ cao xuống thấp
    leaderboardData.sort((a, b) => b.elo - a.elo);

    const embed = new EmbedBuilder()
        .setTitle('🏆 BẢNG XẾP HẠNG ELO SERVER CWL🏆')
        .setColor('#769656') 
        .setTimestamp()
        .setFooter({ text: 'Tự động cập nhật mỗi 24 giờ' });

    let description = '';
    if (leaderboardData.length === 0) {
        description = 'Chưa có kỳ thủ nào đăng ký bằng lệnh `/verify`!';
    } else {
        leaderboardData.forEach((user, index) => {
            const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
            description += `${medal} <@${user.discordId}> (${user.chessUsername}) - **${user.elo} ELO**\n`;
        });
    }

    embed.setDescription(description);

    try {
        const channel = await client.channels.fetch(LEADERBOARD_CHANNEL_ID);
        if (channel) {
            await channel.send({ embeds: [embed] });
            console.log('Đã tự động gửi Leaderboard lên kênh thành công!');
        }
    } catch (err) {
        console.error('Lỗi khi tự động gửi Leaderboard, ping haru để giải quyết:', err);
    }
}

// Khi Bot Onlline thành công
client.once("clientReady", () => {
    console.log(`yay đăng nhập thành công: ${client.user.tag}`);

    client.user.setActivity("Chess.com Elo", {
        type: ActivityType.Watching,
    });

    // Tự động quét và up leaderboard lúc 00:00 mỗi đêm
    cron.schedule('0 0 * * *', () => {
        console.log('uh..bắt đầu tự động quét cập nhật Leaderboard...');
        updateLeaderboard();
    });
});

// Lắng nghe các lệnh Slash Command từ Discord
client.on("interactionCreate", async (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    // Lệnh PING vui vẻ cũ của bạn
    if (interaction.commandName === "ping") {
        await interaction.reply("ping cai dai tao");
    }

    // Lệnh VERIFY tài khoản
    if (interaction.commandName === "verify") {
        const chessUsername = interaction.options.getString('username');
        await interaction.deferReply({ ephemeral: true }); // Phản hồi ẩn, chỉ người dùng thấy

        // Check sự tồn tại của tài khoản trên Chess.com
        const elo = await getChessElo(chessUsername);
        if (elo === null) {
            return interaction.editReply({ content: `(m quá ngu)Không tìm thấy tài khoản Chess.com nào tên là \`${chessUsername}\`. Check lại hộ cái!` });
        }

        // Lưu thông tin vào file json
        const users = readData();
        users[interaction.user.id] = chessUsername;
        writeData(users);

        await interaction.editReply({ content: `Genius: Đăng ký thành công! Tài khoản: \`${chessUsername}\` (ELO Hiện tại: ${elo}). Hãy chờ đến giờ reload để lên bảng vàng nhé.` });
    }
});

client.login(process.env.TOKEN);