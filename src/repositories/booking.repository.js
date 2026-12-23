const prisma = require("../config/database");
const { BOOKING_PUBLIC_SELECT } = require("../utils/dbPublicSelect");



const DAY_MAP = {
    Lun: "MON",
    Mar: "TUE",
    Mer: "WED",
    Jeu: "THU",
    Ven: "FRI",
    Sam: "SAT",
    Dim: "SUN",
};

const JS_DAY_TO_ENUM = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];



class BookingRepository {
    getBookingsByUserId = async ({ userId }) => {
        return await prisma.booking.findMany({
            where: { userId },
            select: BOOKING_PUBLIC_SELECT
        });
    };

    getBookingById = async (id) => {
        return await prisma.booking.findUnique({
            where: { id },
            select: BOOKING_PUBLIC_SELECT
        });
    };

    getBookingByTransactionRef = async (transactionRef) => {
        const normalized = transactionRef.trim().toUpperCase();
        return await prisma.booking.findUnique({
            where: { transactionRef: normalized },
            select: BOOKING_PUBLIC_SELECT
        });
    };

    getBookingsByStudioId = async (studioId) => {
        return await prisma.booking.findFirst({
            where: { studioId },
            select: BOOKING_PUBLIC_SELECT
        });
    };

    getBookingsByStudioIds = async (studioIds) => {
        return await prisma.booking.findMany({
            where: {
                studioId: { in: studioIds },
            },
            select: BOOKING_PUBLIC_SELECT,
            orderBy: {
                createdAt: "desc",
            },
        });
    };


    updateStatus = async (id, status, rejectionReason = null) => {
        try {
            return await prisma.booking.update({
                where: { id },
                data: {
                    status,
                    rejectionReason:
                        status === "CANCELLED" ? rejectionReason : null,
                },
                select: BOOKING_PUBLIC_SELECT
            });
        } catch (error) {
            // Code P2025 = enregistrement introuvable dans Prisma
            if (error.code === "P2025") return null;
            throw error;
        }
    };

    create = async (data) => {
        const rawSlots = Array.isArray(data.slots)
            ? data.slots
            : Array.isArray(data.creneaux)
                ? data.creneaux
                : [];

        const formattedSlots = rawSlots.map((s) => {
            const datePart = String(s.date).split("T")[0];
            const dateObj = new Date(`${datePart}T00:00:00.000Z`);
            const computedDay = JS_DAY_TO_ENUM[dateObj.getUTCDay()];

            return {
                date: dateObj,
                day: DAY_MAP[s.day || s.jour] || s.day || s.jour || computedDay,
                timeSlot: s.timeSlot || s.creneau,
            };
        });

        const firstDay =
            formattedSlots[0]?.day ||
            DAY_MAP[data.day] ||
            data.day ||
            "MON";

        return await prisma.booking.create({
            data: {
                userId: data.userId,
                studioId: data.studioId,
                studioName: data.studioName,
                district: data.district,
                neighborhood: data.neighborhood,
                day: firstDay,
                slotSummary: data.slotSummary,
                durationHours: Number(data.durationHours || 4),
                totalAmount: Number(data.totalAmount),
                depositAmount: Number(data.depositAmount),
                remainingAmount: Number(data.remainingAmount),
                depositPercent: Number(data.depositPercent),
                paymentMethod: data.paymentMethod,
                transactionRef: data.transactionRef.trim().toUpperCase(),
                status: STATUS_MAP[data.status] || "PENDING_VALIDATION",
                customerName: data.customerName,
                customerPhone: data.customerPhone,
                paidDate: data.paidDate || null,
                slots: {
                    create: formattedSlots,
                },
            },
            select: BOOKING_PUBLIC_SELECT
        });
    };

        countActiveFutureByStudio = async (studioId, fromDate) => {
        return await prisma.booking.count({
            where: {
                studioId,
                status: { in: ["PENDING_VALIDATION", "CONFIRMED"] },
                slots: {
                    some: {
                        date: { gte: fromDate },
                    },
                },
            },
            select: BOOKING_PUBLIC_SELECT
        });
    };

};

module.exports = new BookingRepository();