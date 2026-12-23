
const normalizeIvorianPhone = (rawPhone) => {
    const digits = String(rawPhone || "").replace(/\D/g, "");
    // Si numéro à 10 chiffres (ex: 0708123456), ajoute l'indicatif 225
    if (digits.length === 10 && digits.startsWith("0")) {
        return `225${digits}`;
    }
    return digits;
};

class WhatsappService {
    sendWhatsAppText = async ({ to, message }) => {
        const recipient = normalizeIvorianPhone(to);
        if (!recipient) return { sent: false, reason: "MISSING_PHONE" };

        const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
        const accessToken = process.env.WHATSAPP_TOKEN;

        // Mode développement local si les clés Meta ne sont pas encore configurées
        if (!phoneNumberId || !accessToken) {
            console.log("\n📲 [SIMULATION WHATSAPP GÉRANT]");
            console.log(`À : +${recipient}`);
            console.log(message);
            console.log("--------------------------------------------------\n");
            return { sent: true, simulated: true };
        }

        const url = `https://graph.facebook.com/v25.0/${phoneNumberId}/messages `;

        const response = await fetch(url, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                messaging_product: "whatsapp",
                recipient_type: "individual",
                to: recipient,
                type: "template",
                template: {
                    name: "hello_world",
                    language: {
                        code: "fr_FR"
                    },
                },
                text: {
                    preview_url: true,
                    body: message,
                },
            }),
        });

        const data = await response.json();

        if (!response.ok) {
            console.error("❌ Erreur WhatsApp API :", data);
            return { sent: false, error: data };
        }

        return { sent: true, messageId: data?.messages?.[0]?.id };
    };

    sendOtpWhatsApp = async ({ phone, code }) => {
        const message = [
            `🔐 *Code de vérification Babi Sound*`,
            ``,
            `Votre code d'activation est : *${code}*`,
            `Il est valable pendant 10 minutes. Ne le partagez avec personne.`,
        ].join("\n");

        return await this.sendWhatsAppText({
            to: phone,
            message,
        });
    };

    notifyOwnerNewBooking = async ({ studio, booking, magicLinkUrl }) => {
        const targetPhone = studio.whatsapp || studio.phone;
        if (!targetPhone) return;

        const message = [
            `🎙️ *Nouvelle réservation — ${studio.name}*`,
            ``,
            `👤 *Artiste / Groupe :* ${booking.customerName} (${booking.customerPhone})`,
            `🗓️ *Créneau(x) :* ${booking.slotSummary}`,
            `💳 *Avance déclarée (${booking.paymentMethod}) :* ${booking.depositAmount.toLocaleString("fr-FR")} FCFA`,
            `🧾 *Réf. SMS :* ${booking.transactionRef}`,
            `💰 *Reste à encaisser sur place :* ${booking.remainingAmount.toLocaleString("fr-FR")} FCFA`,
            ``,
            `👉 *Vérifier et confirmer en 1 clic (sans reconnexion) :*`,
            `${magicLinkUrl}`,
        ].join("\n");

        return await this.sendWhatsAppText({ to: targetPhone, message });
    };
};

module.exports = new WhatsappService();