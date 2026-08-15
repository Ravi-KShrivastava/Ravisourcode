/* ============================================================
   FCB.router — hash-based client-side router for the single-page
   shell. #bottle-register etc. so back/forward and refresh behave
   sensibly, even though there is only one real APEX page (Home).

   Set window.FCB_SCREENS_BASE_PATH on the Home page BEFORE this
   script runs if the static files aren't served from a plain
   "screens/" relative path (e.g. set it to the #APP_IMAGES# /
   Static Application Files URL prefix APEX gives you).
   ============================================================ */
window.FCB = window.FCB || {};

(function (FCB) {
  "use strict";

  // Safety net: this shell content is injected inside APEX's own page
  // <form>, so anything that would normally trigger a native form submit
  // (a <button> missing type="button", pressing Enter in a text field)
  // would otherwise cause a full APEX page postback and wipe out our SPA
  // state. Every button in every screen is also explicitly marked
  // type="button" as the primary fix — this is a belt-and-suspenders
  // catch-all so a missed button or an Enter keypress can never submit
  // the page. Capture phase + document-level so it works regardless of
  // the form's id (which varies slightly across APEX versions).
  document.addEventListener(
    "submit",
    function (e) {
      e.preventDefault();
    },
    true
  );

  // Every number input across every screen starts at "0" (qty steppers,
  // price fields, amounts). Without this, tapping in to type a real value
  // places the cursor after the existing "0" instead of replacing it, so
  // typing "1" produces "01" — selecting the field's content on focus
  // means the first keystroke overwrites it, like every native app does.
  // "focusin" (not "focus") is used because it bubbles, so one listener
  // here covers every screen's inputs without each screen wiring its own.
  document.addEventListener("focusin", function (e) {
    if (e.target && e.target.tagName === "INPUT" && e.target.type === "number") {
      e.target.select();
    }
  });

  window.FCB_SCREENS_BASE_PATH = window.FCB_SCREENS_BASE_PATH || "screens/";

  FCB.routes = {
    "dashboard": { file: "dashboard", title: "Dashboard" },
    "bottle-register": { file: "bottle_register", title: "Empty Bottle Register" },
    "beverage-stock": { file: "beverage_stock_entry", title: "Beverage Stock Entry" },
    "beverage-sales": { file: "beverage_sales_entry", title: "Beverage Sales Entry" },
    "day-expense": { file: "day_expense", title: "Day Expense" },
    "credit-collection": { file: "credit_collection", title: "Credit Collection" },
    "report-debtors": { file: "report_debtors", title: "Debtors" },
    "report-customer-ledger": { file: "report_customer_ledger", title: "Customer Ledger" },
    "report-bottle-ledger": { file: "report_bottle_ledger", title: "Bottle Ledger" },
    "report-stock-ledger": { file: "report_stock_ledger", title: "Beverage Stock Ledger" },
    "report-cashbook": { file: "report_cash_book", title: "Cash Book" },
    "admin-users": { file: "admin_users", title: "User Master" },
    "admin-branches": { file: "admin_branches", title: "Location Master" },
    "admin-user-branch": { file: "admin_user_branch", title: "User-Location Linking" },
    "admin-bottle-types": { file: "admin_bottle_types", title: "Bottle Type Master" },
    "admin-products": { file: "admin_products", title: "Product Master" },
    "admin-customers": { file: "admin_customers", title: "Customer Master" },
    "admin-expense-types": { file: "admin_expense_types", title: "Expense Type Master" },
    "admin-unit-conversion": { file: "admin_unit_conversion", title: "Unit Conversion Master" },
    "admin-exchange-rate": { file: "admin_exchange_rate", title: "Exchange Rate Master" },
  };

  FCB.currentScreen = null;

  FCB.navigate = function (route) {
    if (location.hash.replace(/^#/, "") === route) {
      loadRoute(route);
    } else {
      location.hash = route;
    }
  };

  // Loads a screen's JS fresh every time (cache-busted query string, and
  // any previously injected screen <script> tag is removed first) since
  // the same script URL is reused across every screen switch within one
  // long-lived Home page session.
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var existing = document.querySelector("script[data-fcb-screen-script]");
      if (existing) existing.remove();
      var s = document.createElement("script");
      s.src = src + "?_=" + Date.now();
      s.setAttribute("data-fcb-screen-script", "1");
      s.onload = resolve;
      s.onerror = function () {
        reject(new Error("Could not load script: " + src));
      };
      document.body.appendChild(s);
    });
  }

  function loadRoute(route) {
    var def = FCB.routes[route] || FCB.routes["dashboard"];
    var container = document.getElementById("fcb-app-content");
    if (!container) return;

    if (FCB.currentScreen && typeof FCB.currentScreen.destroy === "function") {
      try {
        FCB.currentScreen.destroy();
      } catch (e) {
        /* ignore cleanup errors from the previous screen */
      }
    }
    FCB.currentScreen = null;

    container.innerHTML = '<div class="fcb-loading">Loading…</div>';

    fetch(window.FCB_SCREENS_BASE_PATH + def.file + ".html", { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("Could not load screen: " + def.file);
        return r.text();
      })
      .then(function (html) {
        container.innerHTML = html;
        return loadScript(window.FCB_SCREENS_BASE_PATH + def.file + ".js");
      })
      .then(function () {
        // Any element with data-nav="<route>" (e.g. a back button) navigates
        // there on click — wired centrally so screens don't repeat this.
        container.querySelectorAll("[data-nav]").forEach(function (el) {
          el.addEventListener("click", function (e) {
            e.preventDefault();
            FCB.navigate(el.getAttribute("data-nav"));
          });
        });

        var initFnName = "FCB_init_" + def.file;
        if (typeof window[initFnName] === "function") {
          FCB.currentScreen = window[initFnName]() || null;
        }
      })
      .catch(function (err) {
        container.innerHTML =
          '<div class="fcb-msg fcb-msg-error" style="display:block">' +
          (err && err.message ? err.message : err) +
          "</div>";
      });
  }

  function handleHashChange() {
    var route = location.hash.replace(/^#/, "") || "dashboard";
    loadRoute(route);
  }

  window.addEventListener("hashchange", handleHashChange);
  document.addEventListener("DOMContentLoaded", handleHashChange);
})(window.FCB);
