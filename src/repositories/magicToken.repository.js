const prisma = require("../config/database");
const { MAGIC_TOKEN_PUBLIC_SELECT } = require("../utils/dbPublicSelect");
const { hashToken } = require("../utils/tokens");

class MagicTokenRepository {
    create = async ({ userId, bookingId, rawToken, ttlMs = 24 * 60 * 60 * 1000 }) => {
        const tokenHash = hashToken(rawToken);
        const expiresAt = new Date(Date.now() + ttlMs);

        return await prisma.magicActionToken.create({
            data: {
                tokenHash,
                userId,
                bookingId,
                expiresAt,
            },
            select: MAGIC_TOKEN_PUBLIC_SELECT
        });
    };

    findValidByRawToken = async (rawToken) => {
        const tokenHash = hashToken(rawToken);

        const record = await prisma.magicActionToken.findUnique({
            where: { tokenHash },
            select: MAGIC_TOKEN_PUBLIC_SELECT,
        });

        if (!record) return null;

        // Rejette si déjà utilisé ou si expiré
        if (record.usedAt || new Date() > record.expiresAt) {
            return null;
        }

        return record;
    };

    markAsUsed = async (id) => {
        return await prisma.magicActionToken.update({
            where: { id },
            data: { usedAt: new Date() },
            select: MAGIC_TOKEN_PUBLIC_SELECT,
        });
    };

    deleteExpired = async () => {
        return await prisma.magicActionToken.deleteMany({
            where: {
                expiresAt: { lt: new Date() },
            },
            select: MAGIC_TOKEN_PUBLIC_SELECT,
        });
    };
};

module.exports = new MagicTokenRepository();