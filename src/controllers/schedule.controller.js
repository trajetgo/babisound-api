const service = require("../services/schedule.service");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");

class ScheduleController {
    generate = asyncHandler(async (req, res) => {
        const result = await service.generateSchedule(
            req.user.id,
            req.params.id,
            req.body
        );

        return ApiResponse.created(
            res,
            result,
            `${result.createdCount} créneau(x) généré(s) avec succès`
        );
    });

    toggleSlot = asyncHandler(async (req, res) => {
        const updatedSlot = await service.toggleScheduleSlot(
            req.user.id,
            req.params.slotId,
            req.body
        );

        return ApiResponse.success(
            res,
            updatedSlot,
            updatedSlot.status === "BLOCKED"
                ? "Créneau bloqué"
                : "Créneau libéré"
        );
    });

    listByRange = asyncHandler(async (req, res) => {
        const schedules = await service.getStudioSchedule(
            req.user.id,
            req.params.id,
            req.query
        );

        return ApiResponse.success(
            res,
            schedules,
            "Emploi du temps récupéré"
        );
    });
};

module.exports = new ScheduleController();