const asyncHandler = require("../utils/asyncHandler");

const service = require("../services/booking.service.js");
const ApiResponse = require("../utils/ApiResponse");
const reviewService = require("../services/review.service.js");

class BookingController {
    list = asyncHandler(async (req, res) => {
        const bookings = await service.list(
            req.user
        );

        return ApiResponse.success(
            res,
            bookings,
            "Bookings retrieved successfully"
        )
    });

    getByUser = asyncHandler(async (req, res) => {
        const bookings = await service.getBookingsByUserId(
            req.user.id
        );

        return ApiResponse.success(
            res,
            bookings,
            "Bookings retrieved successfully"
        )
    });

    getById = asyncHandler(async (req, res) => {
        const booking = await service.getById(
            req.user,
            req.params.id
        );

        return ApiResponse.success(
            res,
            booking,
            "Booking retrieved successfully"
        )
    });

    create = asyncHandler(async (req, res) => {
        const booking = await service.create(
            req.user.id,
            req.body
        );

        return ApiResponse.created(
            res,
            booking,
            "Booking created successfully"
        );
    });

    addReview = asyncHandler(async (req, res) => {
        const review = await reviewService.createReview(
            req.user.id,
            req.params.id,
            req.body
        );

        return ApiResponse.created(
            res,
            review,
            "Merci pour votre avis ! La note du studio a été mise à jour."
        );
    });
};

module.exports = new BookingController();