(function (window, document) {
  "use strict";

  var ORIGIN = "https://uefn1.github.io";
  var WIDGET_URL = ORIGIN + "/reCAPTCHA/widget/";
  var widgets = [];
  var readyCallbacks = [];
  var initialized = false;

  function callback(name, args) {
    if (!name) return;
    var fn = typeof name === "function" ? name : window[name];
    if (typeof fn === "function") {
      try { fn.apply(window, args || []); } catch (error) {
        window.setTimeout(function () { throw error; }, 0);
      }
    }
  }

  function elementOf(target) {
    if (typeof target === "string") return document.getElementById(target) || document.querySelector(target);
    return target;
  }

  function render(target, parameters) {
    var container = elementOf(target);
    if (!container) throw new Error("BotGuard: widget container was not found.");
    if (container.__botguardWidgetId !== undefined) return String(container.__botguardWidgetId);

    var p = parameters || {};
    var data = container.dataset || {};
    function option(key, fallback) {
      return p[key] !== undefined ? p[key] : (data[key] !== undefined ? data[key] : fallback);
    }

    var widget = {
      id: widgets.length,
      container: container,
      callback: p.callback || data.callback,
      expiredCallback: p["expired-callback"] || data.expiredCallback,
      errorCallback: p["error-callback"] || data.errorCallback,
      response: "",
      frame: null
    };

    var url = new URL(WIDGET_URL);
    url.searchParams.set("theme", option("theme", "auto"));
    url.searchParams.set("lang", option("lang", "ja"));
    url.searchParams.set("size", option("size", "normal"));
    url.searchParams.set("mode", option("mode", "checkbox"));
    if (p.sitekey || data.sitekey) url.searchParams.set("sitekey", p.sitekey || data.sitekey);

    var frame = document.createElement("iframe");
    frame.title = "reCAPTCHA verification";
    frame.src = url.href;
    frame.loading = "lazy";
    frame.referrerPolicy = "strict-origin";
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin");
    frame.setAttribute("scrolling", "no");
    frame.style.cssText = "display:block;width:302px;max-width:100%;height:74px;border:0;overflow:hidden;transition:height .12s ease,width .12s ease";
    if (p.tabindex !== undefined || data.tabindex !== undefined) {
      frame.tabIndex = Number(p.tabindex !== undefined ? p.tabindex : data.tabindex) || 0;
    }
    container.appendChild(frame);
    widget.frame = frame;
    widgets.push(widget);
    container.__botguardWidgetId = widget.id;

    container.classList.add("botguard-container");

    return String(widget.id);
  }

  function getWidget(id) {
    if (id === undefined || id === null || id === "") {
      return widgets.find(function (item) { return item && item.frame; });
    }
    return widgets[Number(id)];
  }

  function reset(id) {
    var widget = getWidget(id);
    if (!widget) return;
    widget.response = "";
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
    if (!message || typeof message.type !== "string") return;

    if (message.type === "bg:resize") {
      var height = Number(message.height);
      if (Number.isInteger(height) && height >= 60 && height <= 1200) {
        widget.frame.style.height = height + "px";
      }
      var width = Number(message.width);
      if (Number.isInteger(width) && width >= 240 && width <= 640) {
        widget.frame.style.width = width + "px";
      }
    } else if (message.type === "bg:verified") {
      widget.response = String(message.verificationId || "");
      callback(widget.callback, [widget.response]);
    } else if (message.type === "bg:expired" || message.type === "bg:failed") {
      widget.response = "";
      if (message.type === "bg:expired") callback(widget.expiredCallback, []);
    } else if (message.type === "bg:error") {
      widget.response = "";
      callback(widget.errorCallback, []);
    }
  });

  function autoRender() {
    var nodes = document.querySelectorAll(".g-recaptcha");
    Array.prototype.forEach.call(nodes, function (node) {
      try { render(node); } catch (error) {
        callback(node.dataset && node.dataset["error-callback"], []);
      }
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
