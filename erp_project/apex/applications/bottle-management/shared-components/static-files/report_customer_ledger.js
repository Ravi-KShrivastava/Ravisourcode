/* Customer Ledger — transaction-level statement (every Sale/Collection as
   its own row with a running balance) for one customer over a date range,
   from FCB_PKG_AJAX.HANDLE_GET_CUSTOMER_LEDGER. Complements the Debtors
   report (an all-time outstanding summary across every customer, no line
   items) — this is the drill-down. */
function FCB_init_report_customer_ledger() {
  "use strict";

  var msgEl = document.getElementById("fcb-rcl-msg");
  var customerMount = document.getElementById("fcb-rcl-customer");
  var fromEl = document.getElementById("fcb-rcl-from");
  var toEl = document.getElementById("fcb-rcl-to");
  var bodyEl = document.getElementById("fcb-rcl-body");
  var openingEl = document.getElementById("fcb-rcl-opening");
  var closingEl = document.getElementById("fcb-rcl-closing");

  var customerDropdown = null;

  var today = new Date();
  var monthAgo = new Date();
  monthAgo.setDate(today.getDate() - 29);
  toEl.value = FCB.todayIso();
  fromEl.value = monthAgo.toISOString().slice(0, 10);

  function loadLedger() {
    var customerId = customerDropdown ? customerDropdown.getValue() : null;
    if (!customerId || !fromEl.value || !toEl.value) return;

    bodyEl.innerHTML = '<tr><td colspan="5" class="fcb-loading">Loading…</td></tr>';

    FCB.ajax("GET_CUSTOMER_LEDGER", { customer_id: customerId, from_date: fromEl.value, to_date: toEl.value })
      .then(function (data) {
        openingEl.textContent = FCB.formatNumber(data.opening);
        closingEl.textContent = FCB.formatNumber(data.closing);

        if (!data.lines.length) {
          bodyEl.innerHTML = '<tr><td colspan="5" class="fcb-loading">No transactions in this range.</td></tr>';
          return;
        }
        bodyEl.innerHTML = "";
        data.lines.forEach(function (r) {
          var tr = document.createElement("tr");
          tr.innerHTML =
            "<td>" + r.txn_date + "</td>" +
            "<td>" + (r.ref_no || "") + "</td>" +
            "<td>" + (r.debit ? FCB.formatNumber(r.debit) : "") + "</td>" +
            "<td>" + (r.credit ? FCB.formatNumber(r.credit) : "") + "</td>" +
            "<td>" + FCB.formatNumber(r.balance) + "</td>";
          bodyEl.appendChild(tr);
        });
      })
      .catch(function (err) {
        FCB.showError(msgEl, err);
      });
  }

  customerDropdown = FCB.dropdown.create(customerMount, {
    search: function (term) {
      return FCB.ajax("SEARCH_CUSTOMERS", { search_term: term }).then(function (rows) {
        return rows.map(function (c) {
          return { id: c.id, label: c.name };
        });
      });
    },
    placeholder: "Search customer",
    onChange: loadLedger,
  });

  fromEl.addEventListener("change", loadLedger);
  toEl.addEventListener("change", loadLedger);
}
