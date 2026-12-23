const service = require("../services/owner.service");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");

class OwnerController {
    getDashboard = asyncHandler(async (req, res) => {
        const result = await service.getDashboard(req.user.id);

        return ApiResponse.success(
            res,
            result,
            "Tableau de bord propriétaire récupéré"
        );
    });

    updateBookingStatus = asyncHandler(async (req, res) => {
        const updated = await service.updateBookingStatus(
            req.user.id,
            req.params.id,
            req.body
        );

        return ApiResponse.success(
            res,
            updated,
            updated.status === "CONFIRMED"
                ? "Réservation confirmée"
                : "Réservation refusée"
        );
    });

    updateStudioPlanning = asyncHandler(async (req, res) => {
        const studio = await service.updateStudioPlanning(
            req.user.id,
            req.params.id,
            req.body
        );

        return ApiResponse.success(
            res,
            studio,
            "Planning du studio mis à jour"
        );
    });

    updateStudioSettings = asyncHandler(async (req, res) => {
        const studio = await service.updateStudioSettings(
            req.user.id,
            req.params.id,
            req.body
        );

        return ApiResponse.success(
            res,
            studio,
            "Paramètres du studio mis à jour"
        );
    });

    updateStudioImage = asyncHandler(async (req, res) => {
        if (!req.file) {
            throw new ApiError(400, "IMAGE_REQUIRED", "Veuillez sélectionner une image");
        }

        const baseUrl = `${req.protocol}://${req.get("host")}`;
        const imageUrl = `${baseUrl}/uploads/studios/${req.file.filename}`;

        const updated = await service.updateStudioImage(
            req.user.id,
            req.params.id,
            imageUrl
        );

        return ApiResponse.success(
            res,
            updated,
            "Photo du studio mise à jour"
        );
    });

    updateStudioInfo = asyncHandler(async (req, res) => {
        const updated = await service.updateStudioInfo(
            req.user.id,
            req.params.id,
            req.body
        );

        return ApiResponse.success(
            res, 
            updated, 
            "Informations du studio mises à jour"
        );
    });
};

module.exports = new OwnerController();