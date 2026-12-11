(function (window, document) {
  "use strict";

  var ORIGIN = "https://uefn1.github.io";
  var WIDGET_URL = ORIGIN + "/reCAPTCHA/widget/";
  var INITIAL_HEIGHT = 64;
  var MIN_HEIGHT = 64;
  var MAX_HEIGHT = 1000;
  var widgets = [];
  var readyCallbacks = [];
  var initialized = false;

  function callback(name, args) {
    if (!name) return;
    var fn = typeof name === "function" ? name : window[name];
    if (typeof fn !== "function") return;
    try { fn.apply(window, args || []); }
    catch (error) { window.setTimeout(function () { throw error; }, 0); }
  }

  function elementOf(target) {
    if (typeof target === "string") {
      return document.getElementById(target) || document.querySelector(target);
    }
    return target;
  }

  function option(parameters, data, key, fallback) {
    var dataKey = key.replace(/-([a-z])/g, function (_, letter) { return letter.toUpperCase(); });
    var value = parameters[key] !== undefined ? parameters[key] : data[dataKey];
    return value === undefined || value === null || value === "" ? fallback : value;
  }

  function valid(value, allowed, fallback) {
    return allowed.indexOf(value) >= 0 ? value : fallback;
  }

  function render(target, parameters) {
    var container = elementOf(target);
    if (!container || !container.appendChild) throw new Error("BotGuard: container not found.");
    if (container.__botguardWidgetId !== undefined) return String(container.__botguardWidgetId);

    var p = parameters || {};
    var data = container.dataset || {};
    var theme = valid(option(p, data, "theme", "auto"), ["light", "dark", "auto"], "auto");
    var lang = valid(option(p, data, "lang", "ja"), ["ja", "en"], "ja");
    var size = valid(option(p, data, "size", "compact"), ["normal", "compact"], "normal");
    var mode = valid(option(p, data, "mode", "checkbox"), ["checkbox", "challenge"], "checkbox");
    var widget = {
      id: widgets.length,
      container: container,
      callback: option(p, data, "callback", null),
      expiredCallback: option(p, data, "expired-callback", null),
      errorCallback: option(p, data, "error-callback", null),
      response: "",
      frame: null,
      loaded: false,
      pendingReset: false
    };

    var url = new URL(WIDGET_URL);
    url.searchParams.set("theme", theme);
    url.searchParams.set("lang", lang);
    url.searchParams.set("size", size);
    url.searchParams.set("mode", mode);
    var sitekey = option(p, data, "sitekey", "");
    if (sitekey) url.searchParams.set("sitekey", String(sitekey).slice(0, 256));

    var frame = document.createElement("iframe");
    frame.title = "BotGuard human verification";
    frame.src = url.href;
    frame.loading = "lazy";
    frame.referrerPolicy = "strict-origin";
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin");
    frame.setAttribute("scrolling", "no");
    frame.style.display = "block";
    frame.style.width = "302px";
    frame.style.maxWidth = "100%";
    frame.style.height = INITIAL_HEIGHT + "px";
    frame.style.border = "0";
    frame.style.background = "transparent";
    frame.style.outline = "none";
    frame.style.overflow = "hidden";
    frame.style.transition = "height 120ms ease";
    if (p.tabindex !== undefined || data.tabindex !== undefined) {
      var tabIndex = Number(option(p, data, "tabindex", 0));
      frame.tabIndex = Number.isInteger(tabIndex) ? tabIndex : 0;
    }

    container.classList.add("botguard-container");
    container.appendChild(frame);
    widget.frame = frame;
    widgets.push(widget);
    container.__botguardWidgetId = widget.id;

    frame.addEventListener("load", function () {
      if (!frame.contentWindow) return;
      widget.loaded = true;
      frame.contentWindow.postMessage({
        type: "bg:init",
        theme: theme,
        lang: lang,
        size: size
      }, ORIGIN);
      if (widget.pendingReset) {
        widget.pendingReset = false;
        frame.contentWindow.postMessage({ type: "bg:reset" }, ORIGIN);
      }
    }, { once: true });

    return String(widget.id);
  }

  function getWidget(id) {
    if (id === undefined || id === null || id === "") {
      return widgets.find(function (item) { return item && item.frame; });
    }
    return widgets[Number(id)] || null;
  }

  function reset(id) {
    var widget = getWidget(id);
    if (!widget) return;
    widget.response = "";
    if (!widget.loaded || !widget.frame.contentWindow) {
      widget.pendingReset = true;
      return;
    }
    widget.frame.contentWindow.postMessage({ type: "bg:reset" }, ORIGIN);
  }

  function getResponse(id) {
    var widget = getWidget(id);
    return widget ? widget.response : "";
  }

  function ready(fn) {
    if (typeof fn !== "function") return;
    if (initialized) fn();
    else readyCallbacks.push(fn);
  }

  window.grecaptcha = {
    render: render,
    reset: reset,
    getResponse: getResponse,
    ready: ready,
    get widgetCount() { return widgets.length; }
  };

  window.addEventListener("message", function (event) {
    if (event.origin !== ORIGIN) return;
    var widget = widgets.find(function (item) {
      return item && item.frame && item.frame.contentWindow === event.source;
    });
    if (!widget) return;

    var message = event.data;
    if (!message || typeof message !== "object" || Array.isArray(message)) return;
    if (typeof message.type !== "string" || message.type.slice(0, 3) !== "bg:") return;

    if (message.type === "bg:resize") {
      var height = Number(message.height);
      if (Number.isInteger(height) && height >= MIN_HEIGHT && height <= MAX_HEIGHT) {
        widget.frame.style.height = height + "px";
      }
    } else if (message.type === "bg:verified") {
      if (typeof message.verificationId !== "string" || message.verificationId.length > 128) return;
      widget.response = message.verificationId;
      callback(widget.callback, [widget.response]);
    } else if (message.type === "bg:expired") {
      widget.response = "";
      callback(widget.expiredCallback, []);
    } else if (message.type === "bg:failed") {
      widget.response = "";
    } else if (message.type === "bg:error") {
      widget.response = "";
      callback(widget.errorCallback, [message.code || "widget_error"]);
    } else if (message.type === "bg:ready") {
      // Ready is per-frame; the public API ready() means the loader is initialized.
    }
  });

  function autoRender() {
    var nodes = document.querySelectorAll(".g-recaptcha");
    Array.prototype.forEach.call(nodes, function (node) {
      try { render(node); }
      catch (error) { callback(node.dataset && node.dataset.errorCallback, [error]); }
    });
    initialized = true;
    readyCallbacks.splice(0).forEach(function (fn) { fn(); });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", autoRender, { once: true });
  } else {
    autoRender();
  }
})(window, document);
