const PREFIX = "bg:";
const MAX_MESSAGE_LENGTH = 2048;

export function createMessenger() {
  let trustedOrigin = null;
  try {
    if (document.referrer) trustedOrigin = new URL(document.referrer).origin;
  } catch { /* no trustworthy referrer; messaging stays disabled */ }

  function send(type, payload = {}) {
    if (!trustedOrigin || window.parent === window) return false;
    const message = { type: PREFIX + type, ...payload };
    const serialized = JSON.stringify(message);
    if (serialized.length > MAX_MESSAGE_LENGTH) return false;
    window.parent.postMessage(message, trustedOrigin);
    return true;
  }

  function listen(handler) {
    window.addEventListener("message", event => {
      if (event.source !== window.parent || !trustedOrigin || event.origin !== trustedOrigin) return;
      const data = event.data;
      if (!data || typeof data !== "object" || Array.isArray(data)) return;
      if (typeof data.type !== "string" || !data.type.startsWith(PREFIX)) return;
      if (JSON.stringify(data).length > MAX_MESSAGE_LENGTH) return;
      if (data.type === "bg:init") {
        const { theme, lang, size } = data;
        handler({ type: data.type, theme, lang, size });
      } else if (data.type === "bg:reset" || data.type === "bg:resize") {
        handler({ type: data.type });
      }
    });
  }

  return { send, listen };
}
