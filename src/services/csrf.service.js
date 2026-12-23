const crypto = require("crypto");

class CsrfService {
    generateToken = async () => {
        const token = crypto.randomBytes(32).toString('hex');
        return token;
    }
};

module.exports = new CsrfService();