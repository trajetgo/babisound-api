const prisma = require("../config/database");
const { hashToken } = require("../utils/tokens");

class SessionRepository {
    create = async (userId, rawToken, ttlMs = 7 * 24 * 60 * 60 * 1000, meta = {}) => {
        const tokenHash = hashToken(rawToken);
        const validTtl = typeof ttlMs === "number" && ttlMs > 0 ? ttlMs : 7 * 24 * 60 * 60 * 1000;
        const expiresAt = new Date(Date.now() + validTtl);

        return await prisma.session.create({
            data: {
                tokenHash,
                userId,
                expiresAt,
                source: meta.source || "MOBILE_APP",
                ipAddress: meta.ipAddress || null,
                userAgent: meta.userAgent || null,
                deviceName: meta.deviceName || null,
            },
        });
    };

    findValidByRawToken = async (rawToken) => {
        const tokenHash = hashToken(rawToken);

        const session = await prisma.session.findUnique({
            where: { tokenHash },
            include: { user: true },
        });

        console.log("DEBUG SESSION:", {
            id: session.id,
            revokedAt: session.revokedAt,
            expiresAt: session.expiresAt,
            now: new Date(),
            isExpired: new Date() > session.expiresAt,
        });


        if (!session) return null;

        // Rejette si révoquée par l'admin/utilisateur ou expirée
        if (session.revokedAt || new Date() > session.expiresAt) {
            return null;
        }

        // Met à jour lastActiveAt au maximum toutes les 5 minutes pour éviter d'écrire à chaque requête
        const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
        if (new Date(session.lastActiveAt).getTime() < fiveMinutesAgo) {
            prisma.session
                .update({
                    where: { id: session.id },
                    data: { lastActiveAt: new Date() },
                })
                .catch(() => { });
        }

        return session;
    };

    revokeByRawToken = async (rawToken) => {
        const tokenHash = hashToken(rawToken);
        await prisma.session.updateMany({
            where: { tokenHash, revokedAt: null },
            data: { revokedAt: new Date() },
        });
    };

    revokeById = async (sessionId) => {
        return await prisma.session.update({
            where: { id: sessionId },
            data: { revokedAt: new Date() },
        });
    };

    findAllForAudit = async ({ userId, activeOnly = false, limit = 50 } = {}) => {
        const now = new Date();
        return await prisma.session.findMany({
            where: {
                ...(userId ? { userId } : {}),
                ...(activeOnly
                    ? { revokedAt: null, expiresAt: { gt: now } }
                    : {}),
            },
            include: {
                user: {
                    select: {
                        id: true,
                        fullName: true,
                        artistName: true,
                        phone: true,
                        role: true,
                    },
                },
            },
            orderBy: { createdAt: "desc" },
            take: limit,
        });
    };
}

module.exports = new SessionRepository();