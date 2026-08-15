/* Exchange Rate Master (FCB_EXCHANGE_RATE) — daily USD-to-ZMW rate, one
   row per date. Uses the shared FCB.renderAdminList widget with idField
   set to the natural key "rate_date" (not a surrogate ID) — saving an
   existing date's row updates that day's rate in place
   (FCB_PKG_AJAX_ADMIN.HANDLE_ADMIN_SAVE_EXCHANGE_RATE does a MERGE keyed
   on the date, not an insert/update-by-ID branch). Since "rate_date" is
   also listed in `fields` so the user can see/type it, the Add New form
   defaults it to today for convenience — the widget itself always starts
   an Add New form blank, so that default is reapplied here after every
   reset (initial load and after each successful save). */
function FCB_init_admin_exchange_rate() {
  "use strict";

  var container = document.getElementById("fcb-admin-exchange-rate-list");

  function defaultDate() {
    var el = container.querySelector('[data-field="rate_date"]');
    if (el && !el.value) el.value = FCB.todayIso();
  }

  FCB.renderAdminList({
    container: container,
    idField: "rate_date",
    fields: [
      { key: "rate_date", label: "Date (YYYY-MM-DD)", type: "text" },
      { key: "rate", label: "Rate (ZMW per 1 USD)", type: "number" },
    ],
    listAction: "ADMIN_LIST_EXCHANGE_RATES",
    saveAction: "ADMIN_SAVE_EXCHANGE_RATE",
    // No toggleAction — FCB_EXCHANGE_RATE has no is_active concept, every
    // date's rate is simply the rate on record for that date.
    toggleAction: null,
    onSaved: defaultDate,
  });

  defaultDate();
}
