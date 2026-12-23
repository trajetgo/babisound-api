const USER_PUBLIC_SELECT = {
    id: true,
    fullName: true,
    artistName: true,
    phone: true,
    email: true,
    password: true,
    isVerified: true,
    avatar: true,
    role: true,
    district: true,
}

const STUDIO_PUBLIC_SELECT = {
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
    schedules: true,
};

const BOOKING_PUBLIC_SELECT = {
    id: true,
    studioName: true,
    district: true,
    neighborhood: true,

    userId: true,
    studioId: true,

    day: true,
    slotSummary: true,
    durationHours: true,

    // Amounts (FCFA)
    totalAmount: true,
    depositAmount: true,
    remainingAmount: true,
    depositPercent: true,

    // Manual Mobile Money payment
    paymentMethod: true,
    transactionRef: true,
    status: true,
    rejectionReason: true,

    // Customer contact details
    customerName: true,
    customerPhone: true,
    paidDate: true,
    slots: true,
    review: true,
}

const SCHEDULE_PUBLIC_SELECT = {
    // id: true,
    studioId: true,
    date: true, // Date exacte (ex: 2026-12-21)
    day: true,             // Jour de la semaine (MON, TUE...) calculé depuis la date
    timeSlot: true,                // Bloc de 4h (ex: "08:00 - 12:00", "13:00 - 17:00", "18:00 - 22:00")
    status: true,
    note: true,
    // strudio: true,
}

const MAGIC_TOKEN_PUBLIC_SELECT = {
    id: true,
    tokenHash: true,
    userId: true,
    bookingId: true,
    booking: true,
    user: true,
    expiresAt: true,
    usedAt: true
};

module.exports = {
    BOOKING_PUBLIC_SELECT,
    MAGIC_TOKEN_PUBLIC_SELECT,
    SCHEDULE_PUBLIC_SELECT,
    STUDIO_PUBLIC_SELECT,
    USER_PUBLIC_SELECT
}