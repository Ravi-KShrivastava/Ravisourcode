/* ============================================================
   FCB.ajax — thin wrapper around apex.server.process.
   Every screen calls through this, one consistent success/error path.
   Requires the Home page's AJAX Callback process to be named "DISPATCH"
   and to call FCB_PKG_AJAX.DISPATCH.
   ============================================================ */
window.FCB = window.FCB || {};

(function (FCB) {
  "use strict";

  /**
   * Calls FCB_PKG_AJAX.DISPATCH with the given action + JSON payload.
   * @param {string} action - action code, must match a WHEN branch in
   *        FCB_PKG_AJAX.DISPATCH's CASE statement.
   * @param {object} [payload] - plain object, JSON-stringified and sent as x02.
   * @returns {Promise<any>} resolves with the response's "data" field,
   *        rejects with a human-readable message string.
   */
  FCB.ajax = function (action, payload) {
    return new Promise(function (resolve, reject) {
      apex.server.process(
        "DISPATCH",
        { x01: action, x02: JSON.stringify(payload || {}) },
        {
          dataType: "json",
          success: function (pData) {
            if (pData && pData.success) {
              resolve(pData.data);
            } else {
              reject((pData && pData.message) || "Unknown error.");
            }
          },
          error: function (jqXHR, status, error) {
            reject("Request failed: " + (error || status));
          },
        }
      );
    });
  };

  // ── Message banner helpers (see .fcb-msg in app.css) ──────────────────
  FCB.showError = function (el, message) {
    if (!el) return;
    el.textContent = message;
    el.className = "fcb-msg fcb-msg-error";
  };

  FCB.showSuccess = function (el, message) {
    if (!el) return;
    el.textContent = message;
    el.className = "fcb-msg fcb-msg-success";
  };

  FCB.clearMessage = function (el) {
    if (!el) return;
    el.textContent = "";
    el.className = "fcb-msg";
  };

  // ── Small formatting helpers reused across screens ─────────────────────
  FCB.todayIso = function () {
    var d = new Date();
    var mm = String(d.getMonth() + 1).padStart(2, "0");
    var dd = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + mm + "-" + dd;
  };

  FCB.formatNumber = function (n) {
    if (n === null || n === undefined || n === "") return "";
    return Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  FCB.formatQty = function (n) {
    if (n === null || n === undefined || n === "") return "0";
    return Number(n).toLocaleString();
  };

  // ── Current-branch state ────────────────────────────────────────────
  // The mockup shows a Branch picker on the Login screen; here it's picked
  // on the Dashboard instead (see dashboard.js) and kept in sessionStorage,
  // since the standard APEX Login page process only handles username/
  // password — wiring a branch choice into it would mean a non-standard
  // login flow. Every branch-scoped screen reads FCB.getCurrentBranchId().
  FCB.getCurrentBranchId = function () {
    var v = sessionStorage.getItem("fcb_branch_id");
    return v ? Number(v) : null;
  };

  FCB.getCurrentBranchName = function () {
    return sessionStorage.getItem("fcb_branch_name") || "";
  };

  FCB.setCurrentBranch = function (id, name) {
    sessionStorage.setItem("fcb_branch_id", id);
    sessionStorage.setItem("fcb_branch_name", name || "");
  };
})(window.FCB);
