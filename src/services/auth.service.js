const magicTokenRepository = require("../repositories/magicToken.repository");
const otpRepository = require("../repositories/otp.repository");
const sessionRepository = require("../repositories/session.repository");
const userRepository = require("../repositories/user.repository");
const ApiError = require("../utils/ApiError");
const { generateOtpDigits } = require("../utils/OTPs");
const { hashPassword, comparePassword } = require("../utils/password");
const { generateToken } = require("../utils/tokens");
const whatsappService = require("./whatsapp.service");

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 jours
const MAX_OTP_ATTEMPTS = 5;

class AuthService {
    issueAndSendOtp = async (phone) => {
        const rawCode = generateOtpDigits();
        await otpRepository.upsertOtp(phone, rawCode, 10);

        await whatsappService.sendOtpWhatsApp({
            phone,
            code: rawCode,
        });

        // Renvoie le code uniquement en mode développement pour faciliter vos tests
        return process.env.NODE_ENV !== "production" ? rawCode : undefined;
    };

    whoami = async (userId) => {
        const user = await userRepository.getUserById(userId);

        if (!user) {
            throw new ApiError(
                404,
                "NOT_FOUND",
                "Identifiants invalides"
            );
        }

        return user;
    };

    signin = async (data, meta) => {
        const { phone, password, acceptTerms } = data;

        if (!acceptTerms) {
            throw new ApiError(
                400,
                "TERMS_NOT_ACCEPTED",
                "Vous devez accepter les conditions"
            );
        }

        if (!phone || !password) {
            throw new ApiError(
                400,
                "MISSING_CREDENTIALS",
                "Numéro de téléphone et mot de passe requis"
            );
        }

        const cleanPhone = String(phone).replace(/\s+/g, "");
        const user = await userRepository.getUserByPhone(cleanPhone);

        if (!user) {
            throw new ApiError(401, "INVALID_CREDENTIALS", "Identifiants invalides");
        }

        // Vérification du mot de passe haché avec bcrypt
        if (!user.password) {
            throw new ApiError(
                401,
                "PASSWORD_NOT_SET",
                "Aucun mot de passe défini sur ce compte. Veuillez réinitialiser votre accès."
            );
        }

        const isPasswordValid = await comparePassword(password, user.password);
        if (!isPasswordValid) {
            throw new ApiError(401, "INVALID_CREDENTIALS", "Identifiants invalides");
        }

        // Si le compte n'est pas encore vérifié via OTP, on renvoie un code WhatsApp
        if (!user.isVerified) {
            const devOtp = await this.issueAndSendOtp(cleanPhone);
            const { password: _, ...safeUnverified } = user;

            return {
                requiresOtp: true,
                user: safeUnverified,
                otp: devOtp,
            };
        }

        // Génère le token brut et enregistre son hash SHA-256 dans PostgreSQL
        const token = generateToken();
        await sessionRepository.create(
            user.id,
            token,
            SESSION_TTL_MS,
            {
                source: meta.source || "MOBILE_APP",
                ipAddress: meta.ipAddress,
                userAgent: meta.userAgent,
                deviceName: meta.deviceName,
            }
        );

        const { password: _, ...safeUser } = user;

        return {
            requiresOtp: false,
            user: safeUser,
            token,
            maxAge: SESSION_TTL_MS,
        };
    };

    signup = async (data, meta) => {
        const { name, phone, password } = data;

        if (!name || !phone || !password) {
            throw new ApiError(
                400,
                "MISSING_REQUIRED_DATA",
                "Nom, numéro de téléphone et mot de passe requis"
            );
        }

        if (String(password).length < 6) {
            throw new ApiError(
                400,
                "WEAK_PASSWORD",
                "Le mot de passe doit contenir au moins 6 caractères"
            );
        }

        const cleanPhone = String(phone).replace(/\s+/g, "");
        const existingUser = await userRepository.getUserByPhone(cleanPhone);

        if (existingUser) {
            // Si le compte existe mais n'a jamais finalisé sa vérification OTP, on lui renvoie un code
            if (!existingUser.isVerified) {
                const devOtp = await this.issueAndSendOtp(cleanPhone);
                const { password: _, ...safeExisting } = existingUser;
                return {
                    user: safeExisting,
                    otp: devOtp,
                };
            }

            throw new ApiError(
                409,
                "PHONE_ALREADY_EXISTS",
                "Ce numéro de téléphone est déjà utilisé. Veuillez vous connecter."
            );
        }

        const hashedPassword = await hashPassword(password);

        const newUser = await userRepository.createUser({
            fullName: String(name).trim(),
            phone: cleanPhone,
            password: hashedPassword,
            role: "USER",
            isVerified: false,
        });

        // Génère l'OTP, stocke son hash SHA-256 en base et l'envoie via WhatsApp Cloud API
        const devOtp = await this.issueAndSendOtp(cleanPhone);
        const token = generateToken();
        await sessionRepository.create(
            newUser.id,
            token,
            SESSION_TTL_MS,
            {
                source: meta.source || "MOBILE_APP",
                ipAddress: meta.ipAddress,
                userAgent: meta.userAgent,
                deviceName: meta.deviceName,
            }
        );

        const { password: _, ...safeUser } = newUser;

        return {
            user: safeUser,
            otp: devOtp,
        };
    };

    verifyOtp = async ({ phone, code }, meta) => {
        const cleanPhone = String(phone || "").replace(/\s+/g, "");
        const cleanCode = String(code || "").trim();

        if (!cleanPhone || !cleanCode) {
            throw new ApiError(400, "MISSING_FIELDS", "Numéro de téléphone et code OTP requis");
        }

        const user = await userRepository.findByPhone(cleanPhone);
        if (!user) {
            throw new ApiError(404, "USER_NOT_FOUND", "Aucun compte associé à ce numéro");
        }

        const otpRecord = await otpRepository.findByPhone(cleanPhone);
        if (!otpRecord) {
            throw new ApiError(
                400,
                "OTP_NOT_FOUND",
                "Aucun code actif pour ce numéro. Demandez un nouvel envoi."
            );
        }

        if (new Date() > otpRecord.expiresAt) {
            await otpRepository.deleteByPhone(cleanPhone);
            throw new ApiError(400, "OTP_EXPIRED", "Ce code a expiré. Demandez un nouveau code.");
        }

        if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
            await otpRepository.deleteByPhone(cleanPhone);
            throw new ApiError(
                429,
                "TOO_MANY_ATTEMPTS",
                "Trop de tentatives incorrectes. Demandez un nouveau code."
            );
        }

        const isValid = otpRepository.verifyHash(cleanPhone, cleanCode, otpRecord.codeHash);

        if (!isValid) {
            await otpRepository.incrementAttempts(cleanPhone);
            const remaining = MAX_OTP_ATTEMPTS - (otpRecord.attempts + 1);
            throw new ApiError(
                400,
                "INVALID_OTP",
                remaining > 0
                    ? `Code incorrect (${remaining} tentative(s) restante(s)).`
                    : "Code incorrect. Veuillez demander un nouveau code."
            );
        }

        // 1. Supprime l'OTP consommé & marque le compte comme vérifié
        await otpRepository.deleteByPhone(cleanPhone);
        const verifiedUser = await userRepository.markAsVerified(user.id);

        // 2. Ouvre automatiquement la session
        const token = generateToken();
        await sessionRepository.create(
            verifiedUser.id,
            token,
            SESSION_TTL_MS,
            {
                source: meta.source || "MOBILE_APP",
                ipAddress: meta.ipAddress,
                userAgent: meta.userAgent,
                deviceName: meta.deviceName,
            }
        );

        const { password: _, ...safeUser } = verifiedUser;

        return {
            user: safeUser,
            token,
            maxAge: SESSION_TTL_MS,
        };
    };

    resendOtp = async ({ phone }, meta) => {
        const cleanPhone = String(phone || "").replace(/\s+/g, "");
        if (!cleanPhone) {
            throw new ApiError(400, "MISSING_PHONE", "Numéro de téléphone requis");
        }

        const user = await userRepository.findByPhone(cleanPhone);
        if (!user) {
            throw new ApiError(404, "USER_NOT_FOUND", "Aucun compte trouvé avec ce numéro");
        }

        if (user.isVerified) {
            throw new ApiError(400, "ALREADY_VERIFIED", "Ce compte est déjà vérifié. Connectez-vous.");
        }

        // Anti-spam : empêche le renvoi si le code précédent a moins de 45 secondes
        const existing = await otpRepository.findByPhone(cleanPhone);
        if (existing) {
            const elapsedSec = (Date.now() - new Date(existing.createdAt).getTime()) / 1000;
            if (elapsedSec < 45) {
                throw new ApiError(
                    429,
                    "RESEND_TOO_SOON",
                    `Veuillez patienter ${Math.ceil(45 - elapsedSec)}s avant de renvoyer un code.`
                );
            }
        }

        const devOtp = await this.issueAndSendOtp(cleanPhone);
        const token = generateToken();
        await sessionRepository.create(
            user.id,
            token,
            SESSION_TTL_MS,
            {
                source: meta.source || "MOBILE_APP",
                ipAddress: meta.ipAddress,
                userAgent: meta.userAgent,
                deviceName: meta.deviceName,
            }
        );

        return { otp: devOtp };
    };

    signout = async (rawToken) => {
        if (rawToken) {
            await sessionRepository.revokeByRawToken(rawToken);
        }

        return { success: true }
    }

    consumeMagicActionToken = async (rawMagicToken) => {
        if (!rawMagicToken || typeof rawMagicToken !== "string") {
            throw new ApiError(400, "MISSING_MAGIC_TOKEN", "Lien d'accès invalide");
        }

        const magicRecord = await magicTokenRepository.findValidByRawToken(rawMagicToken);

        if (!magicRecord || !magicRecord.user) {
            throw new ApiError(
                401,
                "INVALID_OR_EXPIRED_LINK",
                "Ce lien WhatsApp a expiré ou a déjà été utilisé. Veuillez vous connecter normalement."
            );
        }

        if (magicRecord.user.role !== "OWNER" && magicRecord.user.role !== "ADMIN") {
            throw new ApiError(
                403,
                "FORBIDDEN",
                "Ce lien est réservé au propriétaire du studio"
            );
        }

        // 1. Invalide immédiatement le lien magique (usage unique)
        await magicTokenRepository.markAsUsed(magicRecord.id);

        // 2. Crée une nouvelle session authentifiée pour le gérant
        const sessionToken = generateToken();
        await sessionRepository.create(magicRecord.user.id, sessionToken, SESSION_TTL_MS);

        const { password: _, ...safeUser } = magicRecord.user;

        return {
            user: safeUser,
            sessionToken,
            maxAge: SESSION_TTL_MS,
            bookingId: magicRecord.bookingId,
        };
    };
};

module.exports = new AuthService();