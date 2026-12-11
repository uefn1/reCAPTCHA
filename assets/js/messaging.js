const PREFIX = "bg:";
const MAX_MESSAGE_LENGTH = 2048;
const ALLOWED_FROM_PARENT = new Set(["bg:init", "bg:reset"]);

export function createMessenger() {
  let trustedOrigin = null;
  try {
    if (document.referrer) trustedOrigin = new URL(document.referrer).origin;
  } catch { /* messaging remains disabled without a trustworthy parent origin */ }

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
      if (typeof data.type !== "string" || !ALLOWED_FROM_PARENT.has(data.type)) return;
      try {
        if (JSON.stringify(data).length > MAX_MESSAGE_LENGTH) return;
      } catch { return; }

      if (data.type === "bg:init") {
        handler({
          type: data.type,
          theme: data.theme,
          lang: data.lang,
          size: data.size
        });
      } else if (data.type === "bg:reset") {
        handler({ type: data.type });
      }
    });
  }

  return { send, listen };
}
