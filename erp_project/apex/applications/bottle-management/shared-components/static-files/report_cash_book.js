/* Cash Book — live computed FCB_VW_CASH_BOOK for a date range, per branch. */
function FCB_init_report_cash_book() {
  "use strict";

  var msgEl = document.getElementById("fcb-rcb-msg");
  var fromEl = document.getElementById("fcb-rcb-from");
  var toEl = document.getElementById("fcb-rcb-to");
  var body = document.getElementById("fcb-rcb-body");

  var branchId = FCB.getCurrentBranchId();

  var today = new Date();
  var weekAgo = new Date();
  weekAgo.setDate(today.getDate() - 6);
  toEl.value = FCB.todayIso();
  fromEl.value = weekAgo.toISOString().slice(0, 10);

  function loadCashBook() {
    if (!branchId || !fromEl.value || !toEl.value) return;

    FCB.ajax("GET_CASH_BOOK", { branch_id: branchId, from_date: fromEl.value, to_date: toEl.value })
      .then(function (rows) {
        body.innerHTML = "";
        rows.forEach(function (r) {
          var tr = document.createElement("tr");
          if (r === rows[rows.length - 1]) tr.className = "fcb-row-closing";
          tr.innerHTML =
            "<td>" + r.book_date + "</td>" +
            "<td>" + FCB.formatNumber(r.opening_balance) + "</td>" +
            "<td>" + FCB.formatNumber(r.cash_sales) + "</td>" +
            "<td>" + FCB.formatNumber(r.collections) + "</td>" +
            "<td>" + FCB.formatNumber(r.transfer_in) + "</td>" +
            "<td>" + FCB.formatNumber(r.total_received) + "</td>" +
            "<td>" + FCB.formatNumber(r.expenses) + "</td>" +
            "<td>" + FCB.formatNumber(r.bank_deposit) + "</td>" +
            "<td>" + FCB.formatNumber(r.transfer_out) + "</td>" +
            "<td>" + FCB.formatNumber(r.closing_balance) + "</td>";
          body.appendChild(tr);
        });
      })
      .catch(function (err) {
        FCB.showError(msgEl, err);
      });
  }

  fromEl.addEventListener("change", loadCashBook);
  toEl.addEventListener("change", loadCashBook);
  loadCashBook();
}
