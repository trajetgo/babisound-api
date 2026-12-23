const env = require("../config/env");

const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");

const service = require("../services/auth.service");
const { extractSessionMetadata } = require("../utils/requestMeta");

const COOKIE_OPTIONS = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
};

class AuthController {
    whoami = asyncHandler(async (req, res) => {
        return ApiResponse.success(
            res,
            req.user,
            "Utilisateur authentifié"
        );
    });

    signin = asyncHandler(async (req, res) => {
        const sessionMeta = extractSessionMetadata(req);
        const result = await service.signin(req.body, sessionMeta);

        if (result.requiresOtp) {
            return ApiResponse.success(
                res,
                {
                    requiresOtp: true,
                    user: result.user,
                    otp: result.otp,
                },
                "Veuillez vérifier votre numéro avec le code envoyé sur WhatsApp"
            );
        }

        res.cookie("auth_token", result.token, {
            ...COOKIE_OPTIONS,
            maxAge: result.maxAge,
        });

        return ApiResponse.created(
            res,
            { user: result.user, token: result.token },
            "Connexion réussie"
        );
    });

    signup = asyncHandler(async (req, res) => {
        const sessionMeta = extractSessionMetadata(req);
        const { user, otp } = await service.signup(req.body, sessionMeta);

        return ApiResponse.created(
            res,
            { user, otp },
            "User signed up successfully"
        )
    });

    verifyOtp = asyncHandler(async (req, res) => {
        const sessionMeta = extractSessionMetadata(req);
        const { user, token, maxAge } = await service.verifyOtp(req.body, sessionMeta);

        res.cookie("auth_token", token, {
            ...COOKIE_OPTIONS,
            maxAge,
        });

        return ApiResponse.success(
            res,
            { user, token },
            "Compte vérifié et connecté avec succès"
        );
    });

    resendOtp = asyncHandler(async (req, res) => {
        const data = await service.resendOtp(req.body);

        return ApiResponse.success(
            res,
            data,
            "Un nouveau code de vérification a été envoyé"
        );
    });

    signout = asyncHandler(async (req, res) => {
        const sessionMeta = extractSessionMetadata(req);
        await service.signout(
            req.token,
            sessionMeta
        );

        res.clearCookie("auth_token", COOKIE_OPTIONS);

        return ApiResponse.success(
            res,
            null,
            "Déconnexion réussie"
        )
    });

    consumeMagicLink = asyncHandler(async (req, res) => {
        const ua = req.headers["user-agent"] || "";
        if (/WhatsApp|facebookexternalhit|Facebot/i.test(ua)) {
            return res.status(200).send("Babi Sound - Lien de validation gérant");
        }

        const { token } = req.params;
        const sessionMeta = extractSessionMetadata(req);
        const { user, sessionToken, maxAge, bookingId } =
            await service.consumeMagicActionToken(token, sessionMeta);

        // Pose le cookie HttpOnly pour ouverture directe sur navigateur mobile/web
        res.cookie("auth_token", sessionToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge,
        });

        // Si appel depuis une app mobile (Accept: application/json)
        if (req.headers.accept?.includes("application/json")) {
            return ApiResponse.success(
                res,
                {
                    user,
                    token: sessionToken,
                    bookingId
                },
                "Session gérant ouverte"
            );
        }

        // Sinon redirection directe vers l'interface web propriétaire sur la réservation
        const frontendUrl = process.env.FRONTEND_URL || "http://localhost:8081";
        return res.redirect(`${frontendUrl}/owner/bookings?highlight=${bookingId}`);
    });
};

module.exports = new AuthController();