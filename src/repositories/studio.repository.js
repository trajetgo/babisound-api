const prisma = require("../config/database");
const { STUDIO_PUBLIC_SELECT } = require("../utils/dbPublicSelect");

const COMMUNES = [
    'Cocody',
    'Yopougon',
    'Marcory',
    'Treichville',
    'Plateau',
    'Abobo',
    'Adjamé',
    'Koumassi',
]

class StudioRepository {
    getAll = async () => {
        return await prisma.studio.findMany({
            orderBy: { createdAt: "desc" },
            select: STUDIO_PUBLIC_SELECT,
        })
    }
    list = async () => {
        const today = new Date();
        today.setUTCHours(0, 0, 0, 0);

        return await prisma.studio.findMany({
            orderBy: { createdAt: "desc" },
            select: {
                id: true,
                name: true,
                ownerId: true,
                district: true,
                neighborhood: true,
                address: true,
                description: true,
                openTime: true,
                closeTime: true,
                is24Hours: true,
                slotDurationHours: true,
                slotPrice: true,
                depositPercent: true,
                capacity: true,
                areaSqm: true,
                equipment: true,
                rating: true,
                reviewCount: true,
                phone: true,
                whatsapp: true,
                image: true,
                bookings: true,
                schedules: {
                    where: {
                        date: { gte: today },
                    },
                    orderBy: [
                        { date: "asc" },
                        { timeSlot: "asc" },
                    ],
                },
            },
        });
    };

    getById = async (id) => {
        return await prisma.studio.findUnique({
            where: { id },
            select: STUDIO_PUBLIC_SELECT,
        });
    };

    getScheduleByStudioId = async (studioId) => {
        const today = new Date();
        today.setUTCHours(0, 0, 0, 0);

        return await prisma.studioSchedule.findMany({
            where: {
                studioId,
                date: { gte: today },
            },
            orderBy: [
                { date: "asc" },
                { timeSlot: "asc" },
            ],
        });
    };

    getReviewByStudioId = async (studioId) => {
        return await prisma.review.findMany({
            where: { studioId },
            include: {
                user: {
                    select: {
                        id: true,
                        fullName: true,
                        artistName: true,
                        avatar: true,
                    },
                },
            },
            orderBy: { createdAt: "desc" },
        });
    };

    getActiveBookingsSlotsByStudioId = async (studioId) => {
        const today = new Date();
        today.setUTCHours(0, 0, 0, 0);

        return await prisma.booking.findMany({
            where: {
                studioId,
                status: { in: ["PENDING_VALIDATION", "CONFIRMED"] },
                slots: {
                    some: { date: { gte: today } },
                },
            },
            select: {
                id: true,
                status: true,
                slots: {
                    select: {
                        date: true,
                        day: true,
                        timeSlot: true,
                    },
                },
            },
        });
    };

    getByCommune = async (commune) => {
        const exist = COMMUNES.find((c) => c.toLowerCase().includes(commune?.toLowerCase()));
        if (!exist) return;

        return await prisma.studio.findMany({
            where: {
                district: commune
            },
            select: STUDIO_PUBLIC_SELECT
        });
    };

    getStudiosByOwnerId = async (ownerId) => {
        return await prisma.studio.findMany({
            where: { ownerId },
            select: STUDIO_PUBLIC_SELECT
        });
    }

    updateStudioSettings = async ({ id, data }) => {
        return await prisma.studio.update({
            where: { id },
            data,
            select: STUDIO_PUBLIC_SELECT
        })
    }

    updateStudio = async ({ id, data }) => {
        return await prisma.studio.update({
            where: { id },
            data,
            select: STUDIO_PUBLIC_SELECT
        })
    }

    updateSettingsWithScheduleReset = async (
        studioId,
        data,
        { resetFutureAvailableSlots = false, fromDate = new Date() } = {}
    ) => {
        return await prisma.$transaction(async (tx) => {
            if (resetFutureAvailableSlots) {
                await tx.studioSchedule.deleteMany({
                    where: {
                        studioId,
                        date: { gte: fromDate },
                        status: "AVAILABLE",
                    },
                });
            }

            return await tx.studio.update({
                where: { id: studioId },
                data,
            });
        });
    };

};

module.exports = new StudioRepository();