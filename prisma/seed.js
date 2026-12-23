const prisma = require("../src/config/database");
const BOOKINGS = require("../src/data/BOOKINGS");
const STUDIOS = require("../src/data/STUDIOS");
const USERS = require("../src/data/USERS");
const { generatePassword, hashPassword } = require("../src/utils/password");
const { buildDailyTimeSlots } = require("../src/utils/slotGenerator");

const JS_DAY_TO_ENUM = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

async function main() {
    console.log("🌱 Début du peuplement de la base de données...");

    // 1. Nettoyage dans l'ordre inverse des relations (idempotence)
    await prisma.review.deleteMany();
    await prisma.magicActionToken.deleteMany();
    await prisma.bookingSlot.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.studioSchedule.deleteMany();
    await prisma.session.deleteMany();
    await prisma.otpCode.deleteMany();
    await prisma.studio.deleteMany();
    await prisma.user.deleteMany();

    // 2. Création des utilisateurs (conserve u1, u2, etc. pour la relation ownerId)
    for (const user of USERS) {
        const cleanPhone = String(user.phone).replace(/\s+/g, "");
        const password = generatePassword();
        const hashedPassword = await hashPassword(password);

        const newUser = await prisma.user.upsert({
            where: { id: user.id },
            create: {
                ...user,
                phone: cleanPhone,
                password: hashedPassword,
                isVerified: true,
            },
            update: {
                ...user,
                phone: cleanPhone,
                password: hashedPassword,
                isVerified: true,
            },
        });

        console.log(
            `✅ Utilisateur [${newUser.id}] ${newUser.fullName} (${newUser.phone}) — Mot de passe : ${password}`
        );
    }
    console.log(`✅ ${USERS.length} utilisateurs créés`);

    // 3. Création des studios (conserve s1, s2, etc.)
    await prisma.studio.createMany({
        data: STUDIOS,
    });
    console.log(`✅ ${STUDIOS.length} studios créés`);

    // 4. Génération d'un emploi du temps sur 14 jours à partir d'aujourd'hui
    const startDate = new Date();
    startDate.setUTCHours(0, 0, 0, 0);
    const scheduleEntries = [];

    for (const studio of STUDIOS) {
        const dailySlots = buildDailyTimeSlots({
            openTime: studio.openTime || "09:00",
            closeTime: studio.closeTime || "00:00",
            is24Hours: Boolean(studio.is24Hours),
            slotDurationHours: studio.slotDurationHours || 4,
        });

        const slotsToUse =
            dailySlots.length > 0
                ? dailySlots
                : ["08:00 - 12:00", "13:00 - 17:00", "18:00 - 22:00"];

        for (let offset = 0; offset < 14; offset++) {
            const currentDate = new Date(startDate);
            currentDate.setUTCDate(startDate.getUTCDate() + offset);
            const dayEnum = JS_DAY_TO_ENUM[currentDate.getUTCDay()];

            for (const slot of slotsToUse) {
                const isBlockedDemo =
                    (studio.id === "s1" && offset === 1 && slot === slotsToUse[slotsToUse.length - 1]) ||
                    (studio.id === "s2" && offset === 2 && slot === slotsToUse[0]);

                scheduleEntries.push({
                    studioId: studio.id,
                    date: currentDate,
                    day: dayEnum,
                    timeSlot: slot,
                    status: isBlockedDemo ? "BLOCKED" : "AVAILABLE",
                    note: isBlockedDemo ? "Réservation téléphonique (hors app)" : null,
                });
            }
        }
    }

    await prisma.studioSchedule.createMany({
        data: scheduleEntries,
        skipDuplicates: true,
    });
    console.log(`✅ ${scheduleEntries.length} créneaux de planning générés`);

    // 5. Création des réservations initiales avec leurs créneaux datés
    for (const b of BOOKINGS) {
        const { slots, ...bookingFields } = b;
        await prisma.booking.create({
            data: {
                ...bookingFields,
                slots: {
                    create: slots.map((s) => ({
                        ...s,
                        date: new Date(`${String(s.date).split("T")[0]}T00:00:00.000Z`),
                    })),
                },
            },
        });
    }
    console.log(`✅ ${BOOKINGS.length} réservations créées`);

    console.log("🎉 Peuplement terminé avec succès !");
}

main()
    .catch((e) => {
        console.error("❌ Erreur lors du seed :", e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
