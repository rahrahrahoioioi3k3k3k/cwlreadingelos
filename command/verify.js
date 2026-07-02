const { SlashCommandBuilder } = require("discord.js");
const axios = require("axios");

module.exports = {
    data: new SlashCommandBuilder()
        .setName("verify")
        .setDescription("Liên kết tài khoản Chess.com")
        .addStringOption(option =>
            option
                .setName("username")
                .setDescription("Tên Chess.com")
                .setRequired(true)
        ),

    async execute(interaction) {

        const username = interaction.options.getString("username");

        try {

            const response = await axios.get(
                `https://api.chess.com/pub/player/${username}/stats`
            );

            const rapid =
                response.data.chess_rapid?.last?.rating ?? "Chưa có";

            const blitz =
                response.data.chess_blitz?.last?.rating ?? "Chưa có";

            const bullet =
                response.data.chess_bullet?.last?.rating ?? "Chưa có";

            await interaction.reply({
                embeds: [{
                    title: "✅ Chess.com Profile",
                    description:
                        `**Username:** ${username}\n\n` +
                        `Rapid: **${rapid}**\n` +
                        `Blitz: **${blitz}**\n` +
                        `Bullet: **${bullet}**`
                }]
            });

        } catch {

            await interaction.reply({
                content: "❌ Không tìm thấy tài khoản Chess.com.",
                ephemeral: true
            });

        }

    }
};