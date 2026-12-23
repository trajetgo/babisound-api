const { hashToken } = require("./tokens");

// Associe tokenHash -> { userId, expiresAt }
const sessions = new Map();

exports.createSession = (userId, userRole, rawToken, ttlMs = 30 * 24 * 60 * 60 * 1000) => {
    const tokenHash = hashToken(rawToken);
    sessions.set(tokenHash, {
        userId,
        userRole,
        expiresAt: Date.now() + ttlMs,
    });
};

exports.getSessionByToken = (rawToken) => {
    const tokenHash = hashToken(rawToken);
    const session = sessions.get(tokenHash);

    if (!session) return null;

    if (Date.now() > session.expiresAt) {
        sessions.delete(tokenHash);
        return null;
    }

    return session;
};

exports.deleteSession = (rawToken) => {
    const tokenHash = hashToken(rawToken);
    sessions.delete(tokenHash);
};