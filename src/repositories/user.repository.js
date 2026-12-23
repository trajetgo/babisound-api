const prisma = require("../config/database");
const { USER_PUBLIC_SELECT } = require("../utils/dbPublicSelect");

class UserRepository {
    getUserById = async (id) => {
        return await prisma.user.findUnique({
            where: { id },
            select: USER_PUBLIC_SELECT,
        });
    };

    createUser = async (data) => {
        return await prisma.user.create({
            data,
            select: USER_PUBLIC_SELECT,
        });
    }

    getUserByPhone = async (phone) => {
        return await prisma.user.findUnique({
            where: { phone },
            select: USER_PUBLIC_SELECT,
        });
    };

    getOwners = async () => {
        return await prisma.user.findMany({
            where: { role: "OWNER" },
            select: USER_PUBLIC_SELECT
        });
    };

    markAsVerified = async (userId) => {
        return await prisma.user.update({
            where: { id: userId },
            data: { isVerified: true }
        });
    }
};

module.exports = new UserRepository();