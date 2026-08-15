/* Debtors report — straight feed off FCB_VW_DEBTORS. */
function FCB_init_report_debtors() {
  "use strict";

  var msgEl = document.getElementById("fcb-rd-msg");
  var gridBody = document.getElementById("fcb-rd-grid");
  var totalRow = document.getElementById("fcb-rd-total-row");

  FCB.ajax("GET_DEBTORS")
    .then(function (rows) {
      gridBody.innerHTML = "";
      var totOutstanding = 0,
        totReceived = 0,
        totBalance = 0;
      rows.forEach(function (r) {
        totOutstanding += Number(r.outstanding) || 0;
        totReceived += Number(r.received) || 0;
        totBalance += Number(r.balance) || 0;
        var tr = document.createElement("tr");
        tr.innerHTML =
          "<td>" + r.customer_name + "</td>" +
          '<td class="fcb-num">' + FCB.formatNumber(r.outstanding) + "</td>" +
          '<td class="fcb-num">' + FCB.formatNumber(r.received) + "</td>" +
          '<td class="fcb-num">' + FCB.formatNumber(r.balance) + "</td>";
        gridBody.appendChild(tr);
      });
      totalRow.innerHTML =
        "<td>Total</td>" +
        '<td class="fcb-num">' + FCB.formatNumber(totOutstanding) + "</td>" +
        '<td class="fcb-num">' + FCB.formatNumber(totReceived) + "</td>" +
        '<td class="fcb-num">' + FCB.formatNumber(totBalance) + "</td>";
    })
    .catch(function (err) {
      FCB.showError(msgEl, err);
    });
}
