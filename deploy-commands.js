require("dotenv").config();
const { REST, Routes, SlashCommandBuilder } = require("discord.js");

// Điền thông tin Bot của bạn lấy từ .env
const CLIENT_ID = process.env.CLIENT_ID || "1522186374109728838"; 
const GUILD_ID = "1359853999167246336"; // ID Server lấy từ ảnh image_873069.png của bạn

// Định nghĩa lệnh /verify
const commands = [
    new SlashCommandBuilder()
        .setName('verify')
        .setDescription('Đăng ký tài khoản Chess.com của bạn vào hệ thống ELO')
        .addStringOption(option =>
            option.setName('username')
                .setDescription('Tên tài khoản trên Chess.com')
                .setRequired(true)),
].map(command => command.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

(async () => {
    try {
        console.log("🔄 Đang đăng ký slash commands...");

        await rest.put(
            Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
            { body: commands }
        );

        console.log("✅ Đăng ký lệnh /verify thành công!");
    } catch (error) {
        console.error("❌ Lỗi khi deploy lệnh:", error);
    }
})();