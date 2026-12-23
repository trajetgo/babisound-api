const prisma = require("../config/database");

class ReviewRepository {
    findByBookingId = async (bookingId) => {
        return await prisma.review.findUnique({
            where: { bookingId },
        });
    };

    findByStudioId = async (studioId) => {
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

    createAndUpdateStudioRating = async ({ bookingId, userId, studioId, rating, comment }) => {
        return await prisma.$transaction(async (tx) => {
            // 1. Créer l'avis
            const review = await tx.review.create({
                data: {
                    bookingId,
                    userId,
                    studioId,
                    rating,
                    comment: comment ? String(comment).trim() : null,
                },
            });

            // 2. Calculer la nouvelle moyenne réelle depuis tous les avis du studio
            const aggregate = await tx.review.aggregate({
                where: { studioId },
                _avg: { rating: true },
                _count: { rating: true },
            });

            const avgRating = Number((aggregate._avg.rating || rating).toFixed(1));
            const totalReviews = aggregate._count.rating || 1;

            // 3. Mettre à jour le studio
            await tx.studio.update({
                where: { id: studioId },
                data: {
                    rating: avgRating,
                    reviewCount: totalReviews,
                },
            });

            return review;
        });
    };
}

module.exports = new ReviewRepository();
