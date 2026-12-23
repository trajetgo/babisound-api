require("dotenv").config();

const requiredEnvVars = [
    "PORT",
    "NODE_ENV",
    "DATABASE_URL",
];

requiredEnvVars.forEach((key) => {
    if (!process.env[key]) {
        throw new Error(`❌ Missing required environment variable: ${key}`);
    }
});

module.exports = {
    port: Number(process.env.PORT),

    nodeEnv: process.env.NODE_ENV,

    databaseUrl: process.env.DATABASE_URL,
};