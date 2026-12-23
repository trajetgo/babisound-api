require("dotenv/config");
const express = require("express");
const path = require("path");
const cookieParser = require("cookie-parser");
const http = require("http");

const errorHandler = require("./src/middlewares/error.middleware");
const debugMiddleware = require("./src/middlewares/debug.middleware");
const corsConfig = require("./src/config/cors.config");

const app = express();

// 1. Toujours en premier pour répondre aux requêtes preflight OPTIONS
app.use(corsConfig);

// 2. Ensuite le parsing JSON et vos routes
app.use(express.json());
app.use(cookieParser());

app.set("trust proxy", 1);

if (process.env.NODE_ENV !== "production") {
  app.use(debugMiddleware);
}

app.get("/", (req, res) => {
    res.json({ 
        success: true, 
       message: "Server is runing successfully"
    });
});

app.use("/v1", require("./src/app"));

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use(errorHandler);

const PORT = process.env.PORT || 5000;
const HOSTNAME = process.env.API_IP || "0.0.0.0";

const server = http.createServer(app);

server.listen(PORT, HOSTNAME, () => {
    console.log(`Server running at http://${HOSTNAME}:${PORT}/ 🎉`);
});