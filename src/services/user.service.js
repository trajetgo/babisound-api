const repository = require("../repositories/user.repository");
const ApiError = require("../utils/ApiError");

class UserService {
    getUserById = async (userId) => {
        const user = await repository.getUserById(userId);

        if (!user) {
            throw new ApiError(
                401,
                "NOT_FOUND",
                "Utilisateur non trouvé"
            );
        }

        return user;
    }

    getUserByPhone = async (phone) => {
        const user = await repository.getUserByPhone(phone);

        if (!user) {
            throw new ApiError(
                401,
                "NOT_FOUND",
                "Utilisateur non trouvé"
            );
        }

        return user;
    }

    createUser = async ({ name, phone, password }) => {
        return await repository.createUser({
            name,
            phone,
            password
        });
    }
};

module.exports = new UserService();