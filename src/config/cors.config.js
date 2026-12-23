const cors = require("cors");

const ALLOWED_ORIGINS = [
    "http://localhost:8081",
    "http://127.0.0.1:8081",
    "http://localhost:8082",
    "http://127.0.0.1:8082",
    "http://192.168.1.68:8081",
    "http://192.168.1.68:8082",
    "http://localhost:19006",
    process.env.FRONTEND_URL,
    process.env.ADMIN_URL,
    process.env.OWNER_URL
].filter(Boolean);

const corsOptions = {
    origin: (origin, callback) => {
        // Autorise les apps mobiles (origin === undefined) ou les origines listées
        if (!origin || ALLOWED_ORIGINS.includes(origin)) {
            return callback(null, true);
        }

        // En développement, autorise aussi les IP locales (192.168.x.x)
        if (
            process.env.NODE_ENV !== "production" &&
            /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+)(:\d+)?$/.test(origin)
        ) {
            return callback(null, true);
        }

        return callback(new Error("Bloqué par la politique CORS"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
        "Content-Type",
        "Authorization",
        "x-csrf-token",
        "X-CSRF-Token",
    ],
    credentials: true,
};

module.exports = cors(corsOptions);