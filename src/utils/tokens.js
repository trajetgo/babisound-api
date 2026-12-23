const crypto = require("crypto");

exports.generateToken = () => {
    const token = crypto.randomBytes(32).toString("hex");
    return token
};

exports.hashToken = (token) => {
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    return hash;
}