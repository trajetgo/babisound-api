const bcrypt = require("bcrypt");
const generator = require("generate-password");

exports.generatePassword = () => {
    const password = generator.generate({
        length: 8,
        numbers: true,
        symbols: true,
        uppercase: false,
        excludeSimilarCharacters: true,
        strict: true,

    });

    return password;
}

exports.hashPassword = async (password) => {
    const saltRounds = 12;
    const hashed = await bcrypt.hash(password, saltRounds);
    return hashed;
};

exports.comparePassword = async (password, storedPassword) => {
    const match = await bcrypt.compare(password, storedPassword);
    return match;
}