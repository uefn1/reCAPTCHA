(() => {
  "use strict";

  const WIDGET_ORIGIN = "https://uefn1.github.io";
  const WIDGET_URL = WIDGET_ORIGIN + "/reCAPTCHA/widget/";
  const DEFAULTS = { theme: "auto", lang: "ja", size: "normal", mode: "checkbox" };
  const ALLOWED = {
    theme: ["light", "dark", "auto"],
    lang: ["ja", "en"],
    size: ["compact", "normal"],
    mode: ["checkbox", "challenge"]
  };

  function mount(container) {
    if (container.dataset.botguardMounted === "true") return;
    container.dataset.botguardMounted = "true";

    const settings = {};
    for (const [key, values] of Object.entries(ALLOWED)) {
      const value = container.dataset[key] || DEFAULTS[key];
      settings[key] = values.includes(value) ? value : DEFAULTS[key];
    }

    const url = new URL(WIDGET_URL);
    for (const [key, value] of Object.entries(settings)) {
      url.searchParams.set(key, value);
    }

    const frame = document.createElement("iframe");
    frame.title = "BotGuard human verification";
    frame.src = url.href;
    frame.loading = "lazy";
    frame.referrerPolicy = "strict-origin";
    frame.sandbox = "allow-scripts allow-same-origin";
    frame.style.cssText = "display:block;width:100%;height:104px;border:0;overflow:hidden";
    frame.setAttribute(" scrolling", "no");
    container.append(frame);

    function emit(type, detail) {
      container.dispatchEvent(new CustomEvent("botguard:" + type, {
        bubbles: true,
        detail: detail || {}
      }));
    }

    window.addEventListener("message", event => {
      if (event.source !== frame.contentWindow || event.origin !== WIDGET_ORIGIN) return;
      const data = event.data;
      if (!data || typeof data !== "object" || typeof data.type !== "string") return;
      if (data.type === "bg:resize") {
        const height = Number(data.height);
        if (Number.isInteger(height) && height >= 80 && height <= 640) {
          frame.style.height = height + "px";
        }
        return;
      }
      if (["bg:ready", "bg:verified", "bg:failed", "bg:expired", "bg:error"].includes(data.type)) {
        emit(data.type.slice(3), data);
      }
    });

    container.botguard = {
      reset() {
        frame.contentWindow?.postMessage({ type: "bg:reset" }, WIDGET_ORIGIN);
      },
      setOptions(options = {}) {
        const next = {};
        for (const [key, values] of Object.entries(ALLOWED)) {
          if (values.includes(options[key])) next[key] = options[key];
        }
        frame.contentWindow?.postMessage({ type: "bg:init", ...next }, WIDGET_ORIGIN);
      },
      get iframe() { return frame; }
    };
  }

  function start() {
    document.querySelectorAll("[data-botguard]").forEach(mount);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
