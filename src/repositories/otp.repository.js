const crypto = require("crypto");
const prisma = require("../config/database");

const hashOtp = (phone, code) =>
    crypto
        .createHmac("sha256", process.env.OTP_SECRET || process.env.JWT_SECRET || "babisound-otp-secret")
        .update(`${phone}:${code}`)
        .digest("hex");

class OtpRepository {
    upsertOtp = async (phone, rawCode, ttlMinutes = 10) => {
        const codeHash = hashOtp(phone, rawCode);
        const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

        return await prisma.otpCode.upsert({
            where: { phone },
            update: {
                codeHash,
                attempts: 0,
                expiresAt,
            },
            create: {
                phone,
                codeHash,
                attempts: 0,
                expiresAt,
            },
        });
    };

    findByPhone = async (phone) => {
        return await prisma.otpCode.findUnique({
            where: { phone },
        });
    };

    incrementAttempts = async (phone) => {
        return await prisma.otpCode.update({
            where: { phone },
            data: { attempts: { increment: 1 } },
        });
    };

    deleteByPhone = async (phone) => {
        await prisma.otpCode.deleteMany({
            where: { phone },
        });
    };

    verifyHash = (phone, rawCode, storedHash) => {
        const candidateHash = hashOtp(phone, rawCode);
        const a = Buffer.from(candidateHash, "hex");
        const b = Buffer.from(storedHash, "hex");
        if (a.length !== b.length) return false;
        return crypto.timingSafeEqual(a, b);
    };
}

module.exports = new OtpRepository();