const repository = require("../repositories/schedule.repository");
const ApiError = require("../utils/ApiError");
const { buildDailyTimeSlots } = require("../utils/slotGenerator");

const JS_DAY_TO_ENUM = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const VALID_DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

class ScheduleService {
    generateSchedule = async (ownerId, studioId, payload) => {
        const studio = await repository.findStudioById(studioId);

        if (!studio) {
            throw new ApiError(404, "STUDIO_NOT_FOUND", "Studio introuvable");
        }

        if (studio.ownerId !== ownerId) {
            throw new ApiError(
                403,
                "FORBIDDEN",
                "Vous ne pouvez gérer que l'emploi du temps de vos propres studios"
            );
        }

        const {
            startDate,
            endDate,
            activeDays = VALID_DAYS,
        } = payload;

        const computedSlots =
            Array.isArray(payload.timeSlots) && payload.timeSlots.length > 0
                ? payload.timeSlots
                : buildDailyTimeSlots(studio);

        if (!startDate || !endDate) {
            throw new ApiError(
                400,
                "MISSING_DATES",
                "Les dates de début (startDate) et de fin (endDate) sont obligatoires"
            );
        }

        const start = new Date(`${startDate}T00:00:00.000Z`);
        const end = new Date(`${endDate}T00:00:00.000Z`);

        if (isNaN(start.getTime()) || isNaN(end.getTime()) || start > end) {
            throw new ApiError(
                400,
                "INVALID_DATE_RANGE",
                "La période sélectionnée est invalide"
            );
        }

        const diffDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
        if (diffDays > 90) {
            throw new ApiError(
                400,
                "RANGE_TOO_LARGE",
                "Vous pouvez générer au maximum 90 jours à la fois"
            );
        }

        const filteredDays = activeDays.filter((d) => VALID_DAYS.includes(d));
        if (filteredDays.length === 0 || computedSlots.length === 0) {
            throw new ApiError(
                400,
                "INVALID_SCHEDULE_OPTIONS",
                "Sélectionnez au moins un jour ouvré et un créneau horaire valide"
            );
        }

        const entries = [];
        const cursor = new Date(start);

        while (cursor <= end) {
            const dayEnum = JS_DAY_TO_ENUM[cursor.getUTCDay()];

            if (filteredDays.includes(dayEnum)) {
                for (const slot of computedSlots) {
                    entries.push({
                        studioId,
                        date: new Date(cursor),
                        day: dayEnum,
                        timeSlot: slot,
                        status: "AVAILABLE",
                    });
                }
            }

            cursor.setUTCDate(cursor.getUTCDate() + 1);
        }

        const created = await repository.createManySlots(entries);
        const schedules = await repository.findByStudioAndRange(
            studioId,
            startDate,
            endDate
        );

        return {
            createdCount: created.count,
            totalSlotsInRange: schedules.length,
            schedules,
        };
    };


    toggleScheduleSlot = async (ownerId, slotId, payload = {}) => {
        const slot = await repository.findScheduleById(slotId);

        if (!slot) {
            throw new ApiError(404, "SLOT_NOT_FOUND", "Créneau introuvable");
        }

        if (slot.studio.ownerId !== ownerId) {
            throw new ApiError(
                403,
                "FORBIDDEN",
                "Vous ne pouvez pas modifier le créneau d'un autre studio"
            );
        }

        // Détermine le prochain statut (soit explicite via payload.status, soit bascule automatique)
        const nextStatus =
            payload.status === "AVAILABLE" || payload.status === "BLOCKED"
                ? payload.status
                : slot.status === "AVAILABLE"
                    ? "BLOCKED"
                    : "AVAILABLE";

        // Empêche de libérer un créneau déjà occupé par une réservation client active
        if (nextStatus === "AVAILABLE") {
            const hasBooking = await repository.hasActiveBookingOnSlot(
                slot.studioId,
                slot.date,
                slot.timeSlot
            );

            if (hasBooking) {
                throw new ApiError(
                    409,
                    "SLOT_HAS_ACTIVE_BOOKING",
                    "Impossible de libérer ce créneau : une réservation client est active"
                );
            }
        }

        return await repository.updateSlotStatus(
            slotId,
            nextStatus,
            payload.note || null
        );
    };

    getStudioSchedule = async (ownerId, studioId, { startDate, endDate }) => {
        const studio = await repository.findStudioById(studioId);

        if (!studio) {
            throw new ApiError(404, "STUDIO_NOT_FOUND", "Studio introuvable");
        }

        if (studio.ownerId !== ownerId) {
            throw new ApiError(403, "FORBIDDEN", "Accès non autorisé");
        }

        return await repository.findByStudioAndRange(
            studioId,
            startDate,
            endDate
        );
    };
};

module.exports = new ScheduleService();