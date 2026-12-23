const debugMiddleware = (req, res, next) => {
    const start = Date.now();
    const timestamp = new Date().toISOString();

    console.log(`\n--- [${timestamp}] REQUÊTE ENTRANTE ---`);
    console.log(`➡️  ${req.method} ${req.originalUrl}`);
    console.log(`📍 IP client : ${req.ip || req.socket.remoteAddress}`);

    if (Object.keys(req.query || {}).length > 0) {
        console.log("🔎 Query :", JSON.stringify(req.query));
    }

    res.on("finish", () => {
        const duration = Date.now() - start;
        const statusIcon = res.statusCode >= 400 ? "❌" : "✅";
        console.log(`${statusIcon} Réponse : ${res.statusCode} (${duration}ms)`);
        console.log("------------------------------------------");
    });

    next();
};

module.exports = debugMiddleware;
