const prisma = require("../config/database");
const { SCHEDULE_PUBLIC_SELECT, STUDIO_PUBLIC_SELECT } = require("../utils/dbPublicSelect");


class ScheduleRepository {
    findStudioById = async (studioId) => {
        return await prisma.studio.findUnique({
            where: { id: studioId },
            select: STUDIO_PUBLIC_SELECT
        });
    };

    findScheduleById = async (slotId) => {
        return await prisma.studioSchedule.findUnique({
            where: { id: slotId },
            select: SCHEDULE_PUBLIC_SELECT
        });
    };

    findSchedule = async ({ studioId, date, timeSlot }) => {
        const normalizedDate =
            date instanceof Date
                ? date
                : new Date(`${String(date).split("T")[0]}T00:00:00.000Z`);

        return await prisma.studioSchedule.findUnique({
            where: {
                studioId_date_timeSlot: {
                    studioId,
                    date: normalizedDate,
                    timeSlot,
                },
            },
        });
    };


    findByStudioAndRange = async (studioId, startDate, endDate) => {
        return await prisma.studioSchedule.findMany({
            where: {
                studioId,
                date: {
                    gte: new Date(`${startDate}T00:00:00.000Z`),
                    lte: new Date(`${endDate}T00:00:00.000Z`),
                },
            },
            select: SCHEDULE_PUBLIC_SELECT,
            orderBy: [
                { date: "asc" },
                { timeSlot: "asc" },
            ],
        });
    };

    createManySlots = async (entries) => {
        return await prisma.studioSchedule.createMany({
            data: entries,
            skipDuplicates: true,
            select: SCHEDULE_PUBLIC_SELECT,
        });
    };

    hasActiveBookingOnSlot = async (studioId, date, timeSlot) => {
        const existing = await prisma.bookingSlot.findFirst({
            where: {
                date,
                timeSlot,
                booking: {
                    studioId,
                    status: {
                        in: ["PENDING_VALIDATION", "CONFIRMED"],
                    },
                },
            },
            select: SCHEDULE_PUBLIC_SELECT,
        });

        return Boolean(existing);
    };

    updateSlotStatus = async (slotId, status, note = null) => {
        return await prisma.studioSchedule.update({
            where: { id: slotId },
            data: {
                status,
                note: status === "BLOCKED" ? note : null,
            },
            select: SCHEDULE_PUBLIC_SELECT,
        });
    };

    findExistSlotBooking = async ({ date, timeSlot, studioId }) => {
        return await prisma.bookingSlot.findFirst({
            where: {
                date,
                timeSlot,
                booking: {
                    studioId,
                    status: {
                        in: ["PENDING_VALIDATION", "CONFIRMED"],
                    },
                },
            },
        });
    }
};

module.exports = new ScheduleRepository();