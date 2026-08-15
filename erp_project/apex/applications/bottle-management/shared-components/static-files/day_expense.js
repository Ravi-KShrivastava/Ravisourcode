/* Day Expense — ADD grid building up multiple lines for one date+branch.
   Currency defaults ZMW; amount can also be entered in USD, converted to
   ZMW server-side (FCB_PKG_EXPENSE.GET_DAY_TOTAL) using that day's rate,
   falling back to the most recent prior day's rate if today has none. */
function FCB_init_day_expense() {
  "use strict";

  var msgEl = document.getElementById("fcb-de-msg");
  var convertMsgEl = document.getElementById("fcb-de-convert-msg");
  var dateEl = document.getElementById("fcb-de-date");
  var typeMount = document.getElementById("fcb-de-type");
  var currencyEl = document.getElementById("fcb-de-currency");
  var amountEl = document.getElementById("fcb-de-amount");
  var vehicleEl = document.getElementById("fcb-de-vehicle");
  var odometerEl = document.getElementById("fcb-de-odometer");
  var remarksEl = document.getElementById("fcb-de-remarks");
  var addBtn = document.getElementById("fcb-de-add");
  var linesBody = document.getElementById("fcb-de-lines");
  var totalEl = document.getElementById("fcb-de-total");
  var totalUsdEl = document.getElementById("fcb-de-total-usd");

  var branchId = FCB.getCurrentBranchId();
  var typeDropdown = null;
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

  function refreshLines() {
    if (!dateEl.value) return;
    FCB.ajax("GET_EXPENSE_LINES", { branch_id: branchId, expense_date: dateEl.value })
      .then(function (data) {
        linesBody.innerHTML = "";
        data.lines.forEach(function (line) {
          var tr = document.createElement("tr");
          tr.innerHTML =
            "<td>" + line.expense_type_name + "</td>" +
            "<td>" + (line.vehicle_no || "") + "</td>" +
            '<td class="fcb-num">' + (line.odometer_reading != null ? FCB.formatQty(line.odometer_reading) : "") + "</td>" +
            '<td class="fcb-num">' + line.currency_code + " " + FCB.formatNumber(line.amount) + "</td>" +
            '<td class="fcb-num">' + FCB.formatNumber(line.amount_zmw) + "</td>";
          linesBody.appendChild(tr);
        });
        totalEl.textContent = FCB.formatNumber(data.total_zmw != null ? data.total_zmw : data.total);
        totalUsdEl.textContent = data.total_usd != null ? FCB.formatNumber(data.total_usd) : "—";
      })
      .catch(function (err) {
        FCB.showError(msgEl, err);
      });
  }

  FCB.ajax("GET_EXPENSE_TYPES")
    .then(function (types) {
      typeDropdown = FCB.dropdown.create(typeMount, {
        options: types.map(function (t) {
          return { id: t.id, label: t.name };
        }),
        placeholder: "Select expense type",
      });
      refreshLines();
    })
    .catch(function (err) {
      FCB.showError(msgEl, err);
    });

  refreshRate();
  dateEl.addEventListener("change", function () {
    refreshLines();
    refreshRate();
  });
  currencyEl.addEventListener("change", updateConvertPreview);
  amountEl.addEventListener("input", updateConvertPreview);

  addBtn.addEventListener("click", function () {
    FCB.clearMessage(msgEl);
    var typeId = typeDropdown ? typeDropdown.getValue() : null;
    var amount = Number(amountEl.value) || 0;

    if (!branchId) {
      FCB.showError(msgEl, "No branch selected — go back to the dashboard.");
      return;
    }
    if (!typeId) {
      FCB.showError(msgEl, "Please select an expense type.");
      return;
    }
    if (amount <= 0) {
      FCB.showError(msgEl, "Amount must be greater than zero.");
      return;
    }

    addBtn.disabled = true;
    FCB.ajax("SAVE_EXPENSE_LINE", {
      branch_id: branchId,
      expense_date: dateEl.value,
      expense_type_id: typeId,
      amount: amount,
      currency_code: currencyEl.value,
      vehicle_no: vehicleEl.value,
      odometer_reading: odometerEl.value ? Number(odometerEl.value) : null,
      remarks: remarksEl.value,
    })
      .then(function () {
        typeDropdown.clear();
        amountEl.value = 0;
        vehicleEl.value = "";
        odometerEl.value = "";
        remarksEl.value = "";
        FCB.clearMessage(convertMsgEl);
        refreshLines();
      })
      .catch(function (err) {
        FCB.showError(msgEl, err);
      })
      .finally(function () {
        addBtn.disabled = false;
      });
  });
}
