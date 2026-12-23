const asyncHandler = require("../utils/asyncHandler");

const service = require("../services/studio.service");
const ApiResponse = require("../utils/ApiResponse");

class StudioController {
    list = asyncHandler(async (req, res) => {
        const studios = await service.list();

        return ApiResponse.success(
            res,
            studios,
            "Studios retrieved successfully"
        )
    });

    getById = asyncHandler(async (req, res) => {
        const studio = await service.getById(
            req.params.id
        );


        return ApiResponse.success(
            res,
            studio,
            "Studios retrieved successfully"
        )
    });

    getByCommune = asyncHandler(async (req, res) => {
        const studio = await service.getByCommune(
            req.query.commune
        );


        return ApiResponse.success(
            res,
            studio,
            "Studios retrieved successfully"
        )
    });

    getStudiosByOwner = asyncHandler(async (req, res) => {
        const studios = await service.getStudiosByOwnerId(
            req.user.id
        );

        return ApiResponse.success(
            res,
            studios,
            "Studios retrieved successfully"
        )
    });

    getSchedules = asyncHandler(async (req, res) => {
        const schedules = await service.getScheduleByStudioId(
            req.params.id
        );

        return ApiResponse.success(
            res,
            schedules,
            "Schedules retrieved successfully"
        )
    })
};

module.exports = new StudioController();