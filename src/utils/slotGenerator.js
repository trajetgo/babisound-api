const timeToMinutes = (timeStr) => {
    const [h, m] = timeStr.split(":").map(Number);
    return h * 60 + (m || 0);
};

const minutesToTime = (totalMinutes) => {
    const normalized = ((totalMinutes % 1440) + 1440) % 1440;
    const h = String(Math.floor(normalized / 60)).padStart(2, "0");
    const m = String(normalized % 60).padStart(2, "0");
    return `${h}:${m}`;
};

/**
 * Découpe la journée d'ouverture du studio en blocs de `slotDurationHours`.
 * Gère le passage après minuit (ex: 09:00 -> 00:00 ou 14:00 -> 02:00) et le 24h/24.
 */
const buildDailyTimeSlots = ({
    openTime = "09:00",
    closeTime = "00:00",
    is24Hours = false,
    slotDurationHours = 4,
}) => {
    const stepMinutes = Number(slotDurationHours) * 60;
    if (!stepMinutes || stepMinutes <= 0) return [];

    let startMin = is24Hours ? 0 : timeToMinutes(openTime);
    let endMin = is24Hours ? 1440 : timeToMinutes(closeTime);

    // Si l'heure de fermeture est minuit ("00:00") ou le lendemain matin ("02:00"), on ajoute 24h
    if (!is24Hours && endMin <= startMin) {
        endMin += 1440;
    }

    const slots = [];
    for (let current = startMin; current + stepMinutes <= endMin; current += stepMinutes) {
        const from = minutesToTime(current);
        const to = minutesToTime(current + stepMinutes);
        slots.push(`${from} - ${to}`);
    }

    return slots;
};

module.exports = {
    buildDailyTimeSlots
};