const bookingRepository = require("../repositories/booking.repository");
const studioRepository = require("../repositories/studio.repository");
const ApiError = require("../utils/ApiError");
const { buildDailyTimeSlots } = require("../utils/slotGenerator");

const VALID_DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

class OwnerService {
    getDashboard = async (ownerId) => {
        const myStudios = await studioRepository.getStudiosByOwnerId(ownerId);

        if (myStudios.length === 0) {
            throw new ApiError(
                404,
                "NO_STUDIO_FOUND",
                "Aucun studio associé à ce compte propriétaire"
            );
        }

        const studioIds = myStudios.map((s) => s.id);
        const allBookings = await bookingRepository.getBookingsByStudioIds(studioIds);

        // 2. Séparation par statut
        const pendingBookings = allBookings.filter(
            (b) => b.status === "PENDING_VALIDATION"
        );
        const confirmedBookings = allBookings.filter(
            (b) => b.status === "CONFIRMED"
        );

        // 3. Calcul des KPIs financiers
        const acomptesValides = confirmedBookings.reduce(
            (sum, b) => sum + (Number(b.depositAmount) || 0),
            0
        );
        const resteSurPlace = confirmedBookings.reduce(
            (sum, b) => sum + (Number(b.remainingAmount) || 0),
            0
        );

        return {
            studios: myStudios,
            activeStudio: myStudios[0],
            stats: {
                acomptesSemaine: acomptesValides,
                resteSurPlace,
                pendingCount: pendingBookings.length,
                confirmedCount: confirmedBookings.length,
            },
            pendingBookings,
            recentBookings: allBookings.slice(0, 10),
        };
    }

    updateBookingStatus = async (ownerId, bookingId, { status, motifRefus, rejectionReason }) => {
        const ALLOWED_STATUSES = ["CONFIRMED", "CANCELLED"];
        const STATUS_MAP = {
            EN_ATTENTE_VALIDATION: "PENDING_VALIDATION",
            CONFIRMEE: "CONFIRMED",
            ANNULEE: "CANCELLED",
        };
        const rawStatus = status;
        const normalizedStatus = STATUS_MAP[rawStatus] || rawStatus;

        if (!ALLOWED_STATUSES.includes(normalizedStatus)) {
            throw new ApiError(
                400,
                "INVALID_STATUS",
                "Le statut doit être CONFIRMED (CONFIRMEE) ou CANCELLED (ANNULEE)"
            );
        }

        const booking = await bookingRepository.getBookingById(bookingId);
        if (!booking) {
            throw new ApiError(404, "BOOKING_NOT_FOUND", "Réservation introuvable");
        }

        const studio = await studioRepository.getById(booking.studioId);
        if (!studio || studio.ownerId !== ownerId) {
            throw new ApiError(
                403,
                "FORBIDDEN",
                "Vous ne pouvez pas gérer les réservations d'un autre studio"
            );
        }

        if (booking.status !== "PENDING_VALIDATION") {
            throw new ApiError(
                400,
                "ALREADY_PROCESSED",
                `Cette réservation a déjà été traitée (${booking.status})`
            );
        }

        const reason = rejectionReason || motifRefus || "Référence SMS non reçue";

        return await bookingRepository.updateStatus(
            bookingId,
            normalizedStatus,
            normalizedStatus === "CANCELLED" ? reason : null
        );
    };

    updateStudioPlanning = async (ownerId, studioId, payload) => {
        const studio = studioRepository.getById(studioId);

        if (!studio) {
            throw new ApiError(
                404,
                "STUDIO_NOT_FOUND",
                "Studio introuvable"
            );
        }

        // Sécurité : seul le propriétaire du studio peut modifier son planning
        if (studio.ownerId !== ownerId) {
            throw new ApiError(
                403,
                "FORBIDDEN",
                "Vous ne pouvez modifier que le planning de vos propres studios"
            );
        }

        if (!studio.schedules) {
            studio.schedules = {
                Lun: [],
                Mar: [],
                Mer: [],
                Jeu: [],
                Ven: [],
                Sam: [],
                Dim: [],
            };
        }

        // CAS A : Mise à jour complète du planning { planning: { Lun: [...], ... } }
        if (payload.planning && typeof payload.planning === "object") {
            for (const day of VALID_DAYS) {
                if (Array.isArray(payload.planning[day])) {
                    studio.schedules[day] = Array.from(new Set(payload.planning[day]));
                }
            }
            return studio;
        }

        // CAS B : Bascule ou action ciblée sur un créneau { jour, creneau, action? }
        const { jour, creneau, action = "toggle" } = payload;

        if (!VALID_DAYS.includes(jour)) {
            throw new ApiError(
                400,
                "INVALID_DAY",
                "Jour invalide (attendu : Lun, Mar, Mer, Jeu, Ven, Sam, Dim)"
            );
        }

        if (!creneau || typeof creneau !== "string") {
            throw new ApiError(
                400,
                "INVALID_SLOT",
                "Créneau horaire manquant"
            );
        }

        // Empêche de libérer un créneau déjà réservé et confirmé via l'application
        const activeBookings = await bookingRepository.getBookingsByStudioIds([studioId]);
        const hasAppBooking = activeBookings.some(
            (b) =>
                b.status !== "CANCELLED" &&
                ((b.day === jour && b.slotSummary === creneau) ||
                    b.slots?.some(
                        (c) =>
                            c.day === jour &&
                            c.timeSlot === creneau
                    )
                )
        );

        const currentSlots = studio.schedules[jour] || [];
        const isCurrentlyBlocked = currentSlots.includes(creneau);

        if ((action === "free" || (action === "toggle" && isCurrentlyBlocked)) && hasAppBooking) {
            throw new ApiError(
                409,
                "SLOT_HAS_ACTIVE_BOOKING",
                "Impossible de libérer ce créneau : une réservation client est active sur cette plage"
            );
        }

        if (action === "block" || (action === "toggle" && !isCurrentlyBlocked)) {
            if (!isCurrentlyBlocked) {
                studio.schedules[jour] = [...currentSlots, creneau];
            }
        } else if (action === "free" || (action === "toggle" && isCurrentlyBlocked)) {
            studio.schedules[jour] = currentSlots.filter((s) => s !== creneau);
        } else {
            throw new ApiError(
                400,
                "INVALID_ACTION",
                "Action invalide (attendu : toggle, block ou free)"
            );
        }

        return studio;
    };

    updateStudioSettings = async (ownerId, studioId, payload) => {
        const studio = await studioRepository.getById(studioId);

        if (!studio) {
            throw new ApiError(404, "STUDIO_NOT_FOUND", "Studio introuvable");
        }
        if (studio.ownerId !== ownerId) {
            throw new ApiError(403, "FORBIDDEN", "Accès non autorisé à ce studio");
        }

        const {
            openTime,
            closeTime,
            is24Hours,
            slotDurationHours,
            slotPrice,
            depositPercent,
        } = payload;

        const nextIs24Hours =
            is24Hours !== undefined ? Boolean(is24Hours) : studio.is24Hours;
        const nextOpenTime = openTime !== undefined ? openTime : studio.openTime;
        const nextCloseTime = closeTime !== undefined ? closeTime : studio.closeTime;
        const nextDuration =
            slotDurationHours !== undefined
                ? Number(slotDurationHours)
                : studio.slotDurationHours;

        // 1. Validations métier
        const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
        if (!nextIs24Hours && (!timeRegex.test(nextOpenTime) || !timeRegex.test(nextCloseTime))) {
            throw new ApiError(400, "INVALID_TIME_FORMAT", "Format horaire invalide (HH:MM attendu)");
        }

        if (!nextDuration || nextDuration < 1 || nextDuration > 12) {
            throw new ApiError(400, "INVALID_DURATION", "La durée d'un créneau doit être entre 1 h et 12 h");
        }

        const simulatedSlots = buildDailyTimeSlots({
            openTime: nextOpenTime,
            closeTime: nextCloseTime,
            is24Hours: nextIs24Hours,
            slotDurationHours: nextDuration,
        });

        if (simulatedSlots.length === 0) {
            throw new ApiError(
                400,
                "INCOMPATIBLE_SCHEDULE",
                "Aucun créneau ne tient dans cette plage horaire avec cette durée"
            );
        }

        if (slotPrice !== undefined && Number(slotPrice) < 1000) {
            throw new ApiError(400, "INVALID_PRICE", "Le tarif minimum est de 1 000 FCFA");
        }

        if (depositPercent !== undefined && (Number(depositPercent) < 10 || Number(depositPercent) > 100)) {
            throw new ApiError(400, "INVALID_DEPOSIT", "L'acompte doit être compris entre 10 % et 100 %");
        }

        // 2. Détecter si le découpage horaire change
        const scheduleStructureChanged =
            nextIs24Hours !== studio.is24Hours ||
            nextOpenTime !== studio.openTime ||
            nextCloseTime !== studio.closeTime ||
            nextDuration !== studio.slotDurationHours;

        const today = new Date();
        today.setUTCHours(0, 0, 0, 0);

        if (scheduleStructureChanged) {
            const activeFutureBookingsCount = await bookingRepository.countActiveFutureByStudio(
                studioId,
                today
            );

            if (activeFutureBookingsCount > 0) {
                throw new ApiError(
                    409,
                    "ACTIVE_BOOKINGS_CONFLICT",
                    `Impossible de modifier la durée ou les horaires : ${activeFutureBookingsCount} réservation(s) active(s) sont en cours sur les prochains jours.`
                );
            }
        }

        // 3. Délègue la mise à jour transactionnelle au repository
        return await studioRepository.updateSettingsWithScheduleReset(
            studioId,
            {
                openTime: nextOpenTime,
                closeTime: nextCloseTime,
                is24Hours: nextIs24Hours,
                slotDurationHours: nextDuration,
                ...(slotPrice !== undefined ? { slotPrice: Number(slotPrice) } : {}),
                ...(depositPercent !== undefined ? { depositPercent: Number(depositPercent) } : {}),
            },
            {
                resetFutureAvailableSlots: scheduleStructureChanged,
                fromDate: today,
            }
        );
    };

    updateStudioImage = async (ownerId, studioId, imageUrl) => {
        const studio = await studioRepository.getById(studioId);

        if (!studio) throw new ApiError(404, "STUDIO_NOT_FOUND", "Studio introuvable");
        if (studio.ownerId !== ownerId) throw new ApiError(403, "FORBIDDEN", "Accès non autorisé");

        return await studioRepository.updateStudio({
            id: studioId,
            data: {
                image: imageUrl,
                updatedAt: new Date()
            },
        });
    };

    updateStudioInfo = async (ownerId, studioId, payload) => {
        const studio = await studioRepository.getById(studioId);

        if (!studio) {
            throw new ApiError(404, "STUDIO_NOT_FOUND", "Studio introuvable");
        }
        if (studio.ownerId !== ownerId) {
            throw new ApiError(403, "FORBIDDEN", "Accès non autorisé à ce studio");
        }

        const {
            name,
            district,
            neighborhood,
            address,
            description,
            capacity,
            areaSqm,
            equipment,
        } = payload;

        if (name !== undefined && !String(name).trim()) {
            throw new ApiError(400, "INVALID_NAME", "Le nom du studio est obligatoire");
        }

        return await studioRepository.updateStudio({
            id: studioId,
            data: {
                ...(name !== undefined ? { name: String(name).trim() } : {}),
                ...(district !== undefined ? { district: String(district).trim() } : {}),
                ...(neighborhood !== undefined ? { neighborhood: String(neighborhood).trim() } : {}),
                ...(address !== undefined ? { address: String(address).trim() } : {}),
                ...(description !== undefined ? { description: String(description).trim() } : {}),
                ...(capacity !== undefined ? { capacity: Number(capacity) } : {}),
                ...(areaSqm !== undefined ? { areaSqm: Number(areaSqm) } : {}),
                ...(Array.isArray(equipment)
                    ? { equipment: equipment.map((e) => String(e).trim()).filter(Boolean) }
                    : {}),
            },
        });
    };
};

module.exports = new OwnerService();