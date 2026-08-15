/* Credit Collection — records a payment against a customer's outstanding
   balance; grid below shows every debtor's Outstanding/Received/Balance
   (from FCB_VW_DEBTORS), refreshed after each save. Customer balances and
   this grid are always ZMW (FCB_PKG_COLLECTION.SAVE_COLLECTION converts
   any USD payment to ZMW before posting to the customer's ledger), but
   the customer can pay in either currency — the currency selector below
   just controls what FCB_CREDIT_COLLECTION records as the actual payment. */
function FCB_init_credit_collection() {
  "use strict";

  var msgEl = document.getElementById("fcb-cc-msg");
  var convertMsgEl = document.getElementById("fcb-cc-convert-msg");
  var dateEl = document.getElementById("fcb-cc-date");
  var customerMount = document.getElementById("fcb-cc-customer");
  var currencyEl = document.getElementById("fcb-cc-currency");
  var amountEl = document.getElementById("fcb-cc-amount");
  var remarksEl = document.getElementById("fcb-cc-remarks");
  var addBtn = document.getElementById("fcb-cc-add");
  var gridBody = document.getElementById("fcb-cc-grid");
  var totalRow = document.getElementById("fcb-cc-total-row");

  var branchId = FCB.getCurrentBranchId();
  var customerDropdown = null;
  var exchangeRate = null;

  dateEl.value = FCB.todayIso();

  function refreshRate() {
    FCB.ajax("GET_EXCHANGE_RATE", { date: dateEl.value })
      .then(function (data) {
        exchangeRate = data.rate;
        updateConvertPreview();
      })
      .catch(function () {
        exchangeRate = null;
      });
  }

  function updateConvertPreview() {
    var amount = Number(amountEl.value) || 0;
    if (!exchangeRate || amount <= 0) {
      FCB.clearMessage(convertMsgEl);
      return;
    }
    if (currencyEl.value === "USD") {
      convertMsgEl.textContent = "= ZMW " + FCB.formatNumber(amount * exchangeRate);
    } else {
      convertMsgEl.textContent = "= USD " + FCB.formatNumber(amount / exchangeRate);
    }
    convertMsgEl.className = "fcb-msg fcb-msg-info";
  }

  refreshRate();
  dateEl.addEventListener("change", refreshRate);
  currencyEl.addEventListener("change", updateConvertPreview);
  amountEl.addEventListener("input", updateConvertPreview);

  function refreshGrid() {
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

  customerDropdown = FCB.dropdown.create(customerMount, {
    search: function (term) {
      return FCB.ajax("SEARCH_CUSTOMERS", { search_term: term }).then(function (rows) {
        return rows.map(function (c) {
          return { id: c.id, label: c.name };
        });
      });
    },
    placeholder: "Search customer",
  });

  refreshGrid();

  addBtn.addEventListener("click", function () {
    FCB.clearMessage(msgEl);
    var customerId = customerDropdown ? customerDropdown.getValue() : null;
    var amount = Number(amountEl.value) || 0;

    if (!branchId) {
      FCB.showError(msgEl, "No branch selected — go back to the dashboard.");
      return;
    }
    if (!customerId) {
      FCB.showError(msgEl, "Please select a customer.");
      return;
    }
    if (amount <= 0) {
      FCB.showError(msgEl, "Amount must be greater than zero.");
      return;
    }

    addBtn.disabled = true;
    FCB.ajax("SAVE_COLLECTION", {
      branch_id: branchId,
      customer_id: customerId,
      collection_date: dateEl.value,
      amount: amount,
      currency_code: currencyEl.value,
      remarks: remarksEl.value,
    })
      .then(function (data) {
        FCB.showSuccess(msgEl, "Saved as " + data.collection_no + ".");
        customerDropdown.clear();
        amountEl.value = 0;
        remarksEl.value = "";
        FCB.clearMessage(convertMsgEl);
        refreshGrid();
      })
      .catch(function (err) {
        FCB.showError(msgEl, err);
      })
      .finally(function () {
        addBtn.disabled = false;
      });
  });
}
