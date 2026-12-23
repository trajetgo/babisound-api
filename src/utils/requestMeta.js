const parseDeviceName = (userAgent = "", customDeviceHeader = "") => {
    if (customDeviceHeader) return String(customDeviceHeader).slice(0, 100);
    const ua = String(userAgent);

    if (/Expo|okhttp|Dalvik/i.test(ua)) return "Application Mobile (Android)";
    if (/CFNetwork|Darwin/i.test(ua)) return "Application Mobile (iOS)";
    if (/Android/i.test(ua)) return "Navigateur Mobile (Android)";
    if (/iPhone|iPad/i.test(ua)) return "Navigateur Mobile (iOS)";
    if (/Windows/i.test(ua)) return "Navigateur Desktop (Windows)";
    if (/Mac OS X/i.test(ua)) return "Navigateur Desktop (macOS)";
    if (/Linux/i.test(ua)) return "Navigateur Desktop (Linux)";
    return "Appareil inconnu";
};

const extractSessionMetadata = (req, defaultSource = "MOBILE_APP") => {
    const forwarded = req.headers["x-forwarded-for"];
    const ipAddress = forwarded
        ? String(forwarded).split(",")[0].trim()
        : req.ip || req.socket?.remoteAddress || null;

    const userAgent = req.headers["user-agent"] || null;
    const isNativeApp = Boolean(req.headers.authorization?.startsWith("Bearer "));

    const source =
        defaultSource === "WHATSAPP_MAGIC_LINK"
            ? "WHATSAPP_MAGIC_LINK"
            : isNativeApp
                ? "MOBILE_APP"
                : "WEB_APP";

    const deviceName = parseDeviceName(userAgent, req.headers["x-device-name"]);

    return {
        source,
        ipAddress,
        userAgent,
        deviceName,
    };
};

module.exports = { extractSessionMetadata };