const repository = require("../repositories/studio.repository.js");
const ApiError = require("../utils/ApiError")

class StudioService {
    list = async () => {
        const studios = await repository.getAll();

        if (studios.length === 0) {
            throw new ApiError(
                404,
                "NOT_FOUND",
                "Aucun studio trouvé"
            );
        }

        return studios;
    };

    getById = async (id) => {
        const studio = await repository.getById(id);

        if (!studio) {
            throw new ApiError(
                401,
                "NOT_FOUND",
                "Studio non trouvé"
            );
        }

        const [schedules, reviews, bookings] = await Promise.all([
            repository.getScheduleByStudioId(studio.id),
            repository.getReviewByStudioId(studio.id),
            repository.getActiveBookingsSlotsByStudioId(studio.id),
        ]);


        return { 
            studio, 
            schedules, 
            reviews, 
            bookings 
        };
    };

    getByCommune = async (commune) => {
        const studio = await repository.getByCommune(commune);

        if (!studio) {
            throw new ApiError(
                404,
                "NOT_FOUND",
                "Aucun studio trouvé"
            );
        }

        return studio;
    };

    getStudiosByOwnerId = async (userId) => {
        const studios = await repository.getStudiosByOwnerId(userId);
        if (studios.length === 0) {
            throw new ApiError(
                404,
                "NO_STUDIO_FOUND",
                "Aucun studio trouvé"
            )
        }

        return studios;
    };

    getScheduleByStudioId = async (studioId) => {
        const schedule = await repository.getScheduleByStudioId(studioId);
        if (!schedule.length) {
            throw new ApiError(
                404,
                "NO_SCHEDULE_FOUND",
                "Aucun emploi du temps trouvé"
            )
        }

        return schedule;
    };

    getReviewByStudioId = async (studioId) => {
        const reviews = await repository.getReviewByStudioId(studioId);
        if (!reviews.length) {
            throw new ApiError(
                404,
                "NO_REVIEW_FOUND",
                "Aucune note trouvée"
            )
        }

        return reviews;
    };

    getActiveBookingsSlotsByStudioId = async (studioId) => {
        const bookings = await repository.getActiveBookingsSlotsByStudioId(studioId);
        if (!bookings.length) {
            throw new ApiError(
                404,
                "NO_BOOKING_FOUND",
                "Aucune réservation trouvée"
            )
        }

        return bookings;
    };
};

module.exports = new StudioService();