const service = require("../services/csrf.service");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");

class CsrfController {
    generateToken = asyncHandler(async (req, res) => {
        const token = await service.generateToken();
        // Set session cookie
        res.cookie("csrfToken", token, {
            httpOnly: false,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 60 * 60 * 1000,
        });

        console.log("CSRF Token ", token);

        return ApiResponse.success(
            res,
            { csrfToken: token },
            'CSRF token generated successfully'
        );
    })

};

module.exports = new CsrfController();