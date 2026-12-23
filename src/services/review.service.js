const bookingRepository = require("../repositories/booking.repository");
const repository = require("../repositories/review.repository");
const ApiError = require("../utils/ApiError");

/**
 * Calcule le timestamp exact de fin d'un créneau daté (ex: date="2026-12-18", timeSlot="13:00 - 17:00").
 * Gère le passage après minuit (ex: "21:00 - 00:00" ou "22:00 - 02:00").
 */
const getSlotEndDateTime = (dateValue, timeSlot) => {
    const datePart = String(dateValue).split("T")[0];
    const [startStr, endStr] = String(timeSlot).split("-").map((s) => s.trim());

    const [startH, startM] = (startStr || "00:00").split(":").map(Number);
    const [endH, endM] = (endStr || "23:59").split(":").map(Number);

    const endDate = new Date(`${datePart}T00:00:00.000Z`);
    endDate.setUTCHours(endH, endM, 0, 0);

    // Si l'heure de fin est <= heure de début (ex: 00:00 ou 02:00), la séance finit le lendemain
    if (endH * 60 + endM <= startH * 60 + startM) {
        endDate.setUTCDate(endDate.getUTCDate() + 1);
    }

    return endDate;
};

class ReviewService {
    createReview = async (userId, bookingId, { rating, comment }) => {
        const numericRating = Number(rating);

        if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
            throw new ApiError(400, "INVALID_RATING", "La note doit être un entier entre 1 et 5");
        }

        const booking = await bookingRepository.getBookingById(bookingId);
        if (!booking) {
            throw new ApiError(404, "BOOKING_NOT_FOUND", "Réservation introuvable");
        }

        if (booking.userId !== userId) {
            throw new ApiError(403, "FORBIDDEN", "Vous ne pouvez noter que vos propres réservations");
        }

        if (booking.status !== "CONFIRMED") {
            throw new ApiError(
                400,
                "BOOKING_NOT_CONFIRMED",
                "Seule une réservation confirmée peut être notée"
            );
        }

        // Vérifie qu'un avis n'existe pas déjà pour cette réservation
        const existingReview = await repository.findByBookingId(bookingId);
        if (existingReview) {
            throw new ApiError(409, "ALREADY_REVIEWED", "Vous avez déjà noté cette séance");
        }

        // Vérifie que la séance est terminée (basé sur le dernier créneau de la réservation)
        if (Array.isArray(booking.slots) && booking.slots.length > 0) {
            const latestEnd = booking.slots.reduce((maxDate, slot) => {
                const slotEnd = getSlotEndDateTime(slot.date, slot.timeSlot);
                return slotEnd > maxDate ? slotEnd : maxDate;
            }, new Date(0));

            if (new Date() < latestEnd) {
                throw new ApiError(
                    400,
                    "SESSION_NOT_FINISHED",
                    "Vous pourrez noter le studio une fois votre séance terminée"
                );
            }
        }

        return await repository.createAndUpdateStudioRating({
            bookingId,
            userId,
            studioId: booking.studioId,
            rating: numericRating,
            comment,
        });
    };
};

module.exports = new ReviewService();