const crypto = require("crypto");

exports.generateOtpDigits = () => {
    return String(crypto.randomInt(1000, 10000));
}