import type { Plugin } from "@opencode-ai/plugin";

let lastMessageText: string | undefined;

export const NotificationPlugin: Plugin = async ({ $ }) => {
    return {
        event: async ({ event }) => {
            const platform = process.platform;
            const title = "opencode";

            if (event.type === "message.part.updated") {
                if (event.properties.part.type === "text") {
                    lastMessageText = event.properties.part.text;
                }
            }

            if (event.type === "session.idle") {
                const message = getIdleSummary(lastMessageText) ?? "Idle";

                if (platform === "darwin") {
                    await $`osascript -e 'on run argv' -e 'display notification (item 1 of argv) with title (item 2 of argv)' -e 'end run' -- ${message} ${title}`;
                    // await $`afplay /System/Library/Sounds/Blow.aiff 2>/dev/null || true`;
                } else if (platform === "linux") {
                    await $`notify-send -- ${title} ${message}`;
                    // await $`paplay /usr/share/sounds/freedesktop/stereo/complete.oga 2>/dev/null || true`;
                }
            }
        },
    };
};

function getIdleSummary(text: string | undefined): string | undefined {
    if (!text) return;
    const idleMatch = text.match(/\[_\*\]Summary:\[_\*\]? (.*)\[_\*\]?$/m);
    if (idleMatch && idleMatch[1]) {
        return idleMatch[1].trim();
    }
    if (text.length > 80) {
        return `${text.slice(0, 80)}...`;
    }
    return text;
}