const repository = require("../repositories/booking.repository");
const magicTokenRepository = require("../repositories/magicToken.repository");
const scheduleRepository = require("../repositories/schedule.repository");
const ApiError = require("../utils/ApiError");
const { generateToken } = require("../utils/tokens");
const studioService = require("./studio.service");
const userService = require("./user.service");
const whatsappService = require("./whatsapp.service");

class BookingService {
    list = async (userId) => {
        const user = await userService.getUserById(userId);

        if (!user) {
            throw new ApiError(
                401,
                "NOT_FOUND",
                "Utilisateur non trouvé"
            )
        }

        const bookings = await repository.getBookingsByUserId({
            userId: user.id
        });

        if (bookings.length === 0) {
            throw new ApiError(
                404,
                "NOT_FOUND",
                "Aucun studio trouvé"
            );
        }

        return bookings;
    };

    getBookingsByUserId = async (userId) => {
        const user = await userService.getUserById(userId);

        if (!user) {
            throw new ApiError(
                401,
                "NOT_FOUND",
                "Utilisateur non trouvé"
            )
        }

        const bookings = await repository.getBookingsByUserId({
            userId: user.id
        });

        if (bookings.length === 0) {
            throw new ApiError(
                404,
                "NOT_FOUND",
                "Aucun studio trouvé"
            );
        }

        return bookings;
    };

    getById = async (userId, id) => {
        const user = await userService.getUserById(userId);

        if (!user) {
            throw new ApiError(
                401,
                "NOT_FOUND",
                "Utilisateur non trouvé"
            )
        }

        const booking = await repository.getBookingById(id);

        if (!booking) {
            throw new ApiError(
                401,
                "NOT_FOUND",
                "Studio non trouvé"
            );
        }

        return booking;
    };

    create = async (userId, data) => {
        const user = await userService.getUserById(userId);

        if (!user) {
            throw new ApiError(401, "NOT_FOUND", "Utilisateur non trouvé");
        }

        const studio = await studioService.getById(data.studioId);
        if (!studio) {
            throw new ApiError(404, "STUDIO_NOT_FOUND", "Aucun studio trouvé");
        }

        if (!data.transactionRef || data.transactionRef.trim().length < 5) {
            throw new ApiError(400, "INVALID_TRANSACTION_REF", "Référence de transaction invalide");
        }

        // 1. Empêcher la réutilisation d'une même référence SMS
        const existingRef = await repository.getBookingByTransactionRef(data.transactionRef);
        if (existingRef) {
            throw new ApiError(
                409,
                "DUPLICATE_TRANSACTION_REF",
                "Cette référence de transaction a déjà été utilisée"
            );
        }

        // 2. Vérifier chaque créneau daté (date + timeSlot)
        const requestedSlots = Array.isArray(data.slots) ? data.slots : [];
        if (requestedSlots.length === 0) {
            throw new ApiError(400, "NO_SLOTS_SELECTED", "Aucun créneau sélectionné");
        }

        for (const slot of requestedSlots) {
            if (!slot.date || !slot.timeSlot) {
                throw new ApiError(400, "INVALID_SLOT", "Chaque créneau doit contenir une date et une plage horaire");
            }

            const datePart = String(slot.date).split("T")[0];
            const targetDate = new Date(`${datePart}T00:00:00.000Z`);

            // A. Vérifie que le gérant a bien ouvert ce créneau et ne l'a pas bloqué (StudioSchedule)
            const scheduleEntry = await scheduleRepository.findSchedule({
                studioId: studio.id,
                date: targetDate,
                timeSlot: slot.timeSlot,
            });

            if (!scheduleEntry || scheduleEntry.status !== "AVAILABLE") {
                throw new ApiError(
                    409,
                    "SLOT_UNAVAILABLE",
                    `Le créneau du ${datePart} (${slot.timeSlot}) n'est pas ouvert ou est bloqué`
                );
            }

            // B. Vérifie qu'aucune réservation active (PENDING_VALIDATION ou CONFIRMED) n'occupe déjà cette date
            const existingSlotBooking = await scheduleRepository.findExistSlotBooking({
                date: targetDate,
                timeSlot: slot.timeSlot,
                studioId: studio.id,
            });

            if (existingSlotBooking) {
                throw new ApiError(
                    409,
                    "SLOT_ALREADY_BOOKED",
                    `Le créneau du ${datePart} (${slot.timeSlot}) est déjà réservé`
                );
            }
        }

        // 3. Enregistrer la réservation liée à l'utilisateur connecté
        const booking = await repository.create({
            ...data,
            userId: user.id,
            transactionRef: data.transactionRef.trim().toUpperCase(),
        });

        // 4. Génère un lien magique (valable 24h) et notifie le gérant sur WhatsApp
        const rawMagicToken = generateToken();

        await magicTokenRepository.create({
            userId: studio.ownerId,
            bookingId: booking.id,
            rawToken: rawMagicToken,
            ttlMs: 24 * 60 * 60 * 1000,
        });

        const apiBaseUrl = process.env.API_URL || `http://${process.env.API_IP || "localhost"}:${process.env.PORT || 5000}`;
        const magicLinkUrl = `${apiBaseUrl}/v1/auth/magic-link/${rawMagicToken}`;

        // Envoi asynchrone pour ne pas ralentir la réponse du client
        await whatsappService.notifyOwnerNewBooking({
            studio,
            booking,
            magicLinkUrl,
        }).catch((err) => console.error("Erreur notification WhatsApp:", err));

        return booking;
    };
};

module.exports = new BookingService();