const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");

const service = require("../services/user.service");

class UserController {
    getById = asyncHandler(async (req, res) => {
        const user = await service.getById(
            req.params.id
        );

        return ApiResponse.success(
            res,
            user,
            "User retrieved successfully"
        );
    })
};

module.exports = new UserController();