/* Beverage Sales Entry — bulk grid: pick a Bottle Type, every active
   product under it appears as a mobile "shopping cart" style card with
   its current price and available stock, quantities entered for whichever
   products sold, one save (SAVE_SALE_BULK). Replaces the old
   pick-one-product/Add/repeat flow.

   Multi-currency: prices/values are entered and stored in ZMW (the sale
   itself always posts in ZMW — see FCB_PKG_AJAX's HANDLE_SAVE_SALE_BULK,
   unchanged), but every ZMW figure is shown with a live USD-equivalent
   using the day's exchange rate (fetched once via GET_EXCHANGE_RATE).
   If no rate exists yet, the USD figures are simply omitted rather than
   showing a wrong number.

   Unit selector: when a product's units_per_case > 1, a Pcs/Case toggle
   appears (same "Packing" concept as Beverage Stock Entry) — switching to
   Case scales the displayed per-unit price by units_per_case, per the
   requirement doc ("Sales Price is defined for Product standard Unit...
   if User changes Unit, then Price should change accordingly"). qty is
   always entered in whichever unit is selected; unit_code travels with
   each line so the server (HANDLE_SAVE_SALE_BULK) converts back to a Pcs
   basis before touching stock. */
function FCB_init_beverage_sales_entry() {
  "use strict";

  var msgEl = document.getElementById("fcb-bs-msg");
  var sizeMount = document.getElementById("fcb-bs-size");
  var dateEl = document.getElementById("fcb-bs-date");
  var saleTypeEl = document.getElementById("fcb-bs-saletype");
  var customerField = document.getElementById("fcb-bs-customer-field");
  var customerMount = document.getElementById("fcb-bs-customer");
  var listEl = document.getElementById("fcb-bs-list");
  var totalEl = document.getElementById("fcb-bs-total");
  var totalUsdEl = document.getElementById("fcb-bs-total-usd");
  var remarksEl = document.getElementById("fcb-bs-remarks");
  var saveBtn = document.getElementById("fcb-bs-save");

  var branchId = FCB.getCurrentBranchId();
  var sizeDropdown = null;
  var customerDropdown = null;
  var exchangeRate = null;

  dateEl.value = FCB.todayIso();

  function stockBadge(available) {
    if (available <= 0) return '<span class="fcb-badge fcb-badge-danger">Out of stock</span>';
    if (available <= 10) return '<span class="fcb-badge fcb-badge-warning">' + FCB.formatQty(available) + ' left</span>';
    return '<span class="fcb-badge fcb-badge-success">' + FCB.formatQty(available) + ' available</span>';
  }

  function cardUnitCode(card) {
    var sel = card.querySelector(".fcb-bs-unit");
    return sel ? sel.value : "PCS";
  }

  function cardPerCase(card) {
    return Number(card.getAttribute("data-per-case")) || 1;
  }

  function usdSuffix(zmwAmount) {
    if (exchangeRate == null || !zmwAmount) return "";
    return " (USD " + FCB.formatNumber(zmwAmount / exchangeRate) + ")";
  }

  function recomputeCard(card) {
    var qty = Number(card.querySelector(".fcb-bs-qty").value) || 0;
    var price = Number(card.querySelector(".fcb-bs-price").value) || 0;
    var perCase = cardUnitCode(card) === "CASE" ? cardPerCase(card) : 1;
    var available = Number(card.getAttribute("data-available")) || 0;
    var amount = qty * price;
    card.querySelector(".fcb-pc-amount").innerHTML = FCB.formatNumber(amount) + '<span class="fcb-pc-amount-usd">' + usdSuffix(amount) + "</span>";
    card.classList.toggle("fcb-has-qty", qty > 0);

    var warnEl = card.querySelector(".fcb-pc-warn");
    if (qty * perCase > available) {
      warnEl.textContent = "Only " + FCB.formatQty(available) + " in stock.";
      warnEl.style.display = "block";
    } else {
      warnEl.style.display = "none";
    }
  }

  function recomputeTotal() {
    var total = 0;
    listEl.querySelectorAll(".fcb-product-card[data-product-id]").forEach(function (card) {
      var qty = Number(card.querySelector(".fcb-bs-qty").value) || 0;
      var price = Number(card.querySelector(".fcb-bs-price").value) || 0;
      total += qty * price;
    });
    totalEl.textContent = FCB.formatNumber(total);
    totalUsdEl.textContent = exchangeRate ? "USD " + FCB.formatNumber(total / exchangeRate) : "";
  }

  function stepQty(input, delta) {
    var v = (Number(input.value) || 0) + delta;
    input.value = Math.max(0, v);
    input.dispatchEvent(new Event("input"));
  }

  function loadGrid() {
    var sizeId = sizeDropdown ? sizeDropdown.getValue() : null;
    if (!sizeId) return;

    listEl.innerHTML = '<div class="fcb-card"><div class="fcb-loading">Loading products…</div></div>';

    FCB.ajax("GET_SALES_ENTRY_GRID", { branch_id: branchId, package_size_id: sizeId, as_of_date: dateEl.value })
      .then(function (rows) {
        if (!rows.length) {
          listEl.innerHTML = '<div class="fcb-card"><div class="fcb-loading">No products under this bottle type yet — add some in Product Master.</div></div>';
          return;
        }
        listEl.innerHTML = "";
        rows.forEach(function (r) {
          var perCase = Number(r.units_per_case) || 1;
          var basePrice = Number(r.price_zmw != null ? r.price_zmw : r.price) || 0;
          var card = document.createElement("div");
          card.className = "fcb-product-card";
          card.setAttribute("data-product-id", r.product_id);
          card.setAttribute("data-available", r.available_qty);
          card.setAttribute("data-per-case", perCase);
          card.setAttribute("data-base-price", basePrice);
          var packingBadge = perCase > 1 ? '<span class="fcb-badge fcb-badge-muted">Packing: ' + FCB.formatQty(perCase) + "</span>" : "";
          var unitHtml =
            perCase > 1
              ? '<div class="fcb-pc-row">' +
                  '<span class="fcb-pc-label">Unit</span>' +
                  '<select class="fcb-bs-unit"><option value="PCS">' + (r.standard_unit || "Pcs") + '</option>' +
                  '<option value="CASE">Case (1 = ' + FCB.formatQty(perCase) + " " + (r.standard_unit || "Pcs") + ")</option></select>" +
                "</div>"
              : "";
          card.innerHTML =
            '<div class="fcb-pc-top">' +
              '<div>' +
                '<div class="fcb-pc-name">' + r.product_name + "</div>" +
                '<div class="fcb-pc-meta">' +
                  '<span class="fcb-badge fcb-badge-muted">' + r.product_code + "</span>" +
                  packingBadge +
                  stockBadge(Number(r.available_qty)) +
                "</div>" +
              "</div>" +
              '<div class="fcb-pc-amount">0.00</div>' +
            "</div>" +
            unitHtml +
            '<div class="fcb-pc-row">' +
              '<span class="fcb-pc-label">Price</span>' +
              '<input type="number" min="0" step="0.01" class="fcb-pc-price-input fcb-bs-price" value="' + basePrice + '" />' +
            "</div>" +
            '<div class="fcb-pc-row">' +
              '<span class="fcb-pc-label">Qty</span>' +
              '<div class="fcb-stepper">' +
                '<button type="button" class="fcb-stepper-btn fcb-bs-minus">&minus;</button>' +
                '<input type="number" min="0" step="1" class="fcb-bs-qty" value="0" />' +
                '<button type="button" class="fcb-stepper-btn fcb-bs-plus">+</button>' +
              "</div>" +
            "</div>" +
            '<div class="fcb-pc-warn" style="display:none;color:var(--fcb-danger);font-size:12px;font-weight:600;margin-top:6px;text-align:right"></div>';
          listEl.appendChild(card);

          var qtyInput = card.querySelector(".fcb-bs-qty");
          var priceInput = card.querySelector(".fcb-bs-price");
          var unitSelect = card.querySelector(".fcb-bs-unit");
          card.querySelector(".fcb-bs-minus").addEventListener("click", function () {
            stepQty(qtyInput, -1);
          });
          card.querySelector(".fcb-bs-plus").addEventListener("click", function () {
            stepQty(qtyInput, 1);
          });
          qtyInput.addEventListener("input", function () {
            recomputeCard(card);
            recomputeTotal();
          });
          priceInput.addEventListener("input", function () {
            recomputeCard(card);
            recomputeTotal();
          });
          if (unitSelect) {
            unitSelect.addEventListener("change", function () {
              // Rescale the displayed price so it always reflects the
              // currently selected unit, per the requirement doc: "Sales
              // Price is defined for Product standard Unit... if User
              // changes Unit, then Price should change accordingly."
              var base = Number(card.getAttribute("data-base-price")) || 0;
              priceInput.value = unitSelect.value === "CASE" ? (base * perCase).toFixed(2) : base.toFixed(2);
              recomputeCard(card);
              recomputeTotal();
            });
          }
        });
        recomputeTotal();
      })
      .catch(function (err) {
        FCB.showError(msgEl, err);
      });
  }

  function toggleCustomerField() {
    var isCredit = saleTypeEl.value === "CREDIT";
    customerField.style.display = isCredit ? "" : "none";
    if (isCredit && !customerDropdown) {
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
    }
  }

  FCB.ajax("GET_EXCHANGE_RATE", { date: dateEl.value })
    .then(function (data) {
      exchangeRate = data.rate;
      recomputeTotal();
    })
    .catch(function () {
      /* no rate yet — USD figures just stay hidden, see usdSuffix() */
    });

  FCB.ajax("GET_PACKAGE_SIZES")
    .then(function (sizes) {
      sizeDropdown = FCB.dropdown.create(sizeMount, {
        options: sizes.map(function (s) {
          return { id: s.id, label: s.name };
        }),
        placeholder: "Select bottle type",
        onChange: loadGrid,
      });
    })
    .catch(function (err) {
      FCB.showError(msgEl, err);
    });

  saleTypeEl.addEventListener("change", toggleCustomerField);
  dateEl.addEventListener("change", loadGrid);

  saveBtn.addEventListener("click", function () {
    FCB.clearMessage(msgEl);
    var sizeId = sizeDropdown ? sizeDropdown.getValue() : null;
    var customerId = customerDropdown ? customerDropdown.getValue() : null;
    var isCredit = saleTypeEl.value === "CREDIT";

    if (!branchId) {
      FCB.showError(msgEl, "No branch selected — go back to the dashboard.");
      return;
    }
    if (!sizeId) {
      FCB.showError(msgEl, "Please select a bottle type.");
      return;
    }
    if (isCredit && !customerId) {
      FCB.showError(msgEl, "Please select a customer for a credit sale.");
      return;
    }

    var lines = [];
    var overStock = null;
    listEl.querySelectorAll(".fcb-product-card[data-product-id]").forEach(function (card) {
      var qty = Number(card.querySelector(".fcb-bs-qty").value) || 0;
      if (qty > 0) {
        var unitCode = cardUnitCode(card);
        var perCase = unitCode === "CASE" ? cardPerCase(card) : 1;
        var available = Number(card.getAttribute("data-available")) || 0;
        if (qty * perCase > available && !overStock) {
          overStock = card.querySelector(".fcb-pc-name").textContent;
        }
        lines.push({
          product_id: Number(card.getAttribute("data-product-id")),
          qty: qty,
          price: Number(card.querySelector(".fcb-bs-price").value) || 0,
          unit_code: unitCode,
        });
      }
    });

    if (!lines.length) {
      FCB.showError(msgEl, "Enter a quantity for at least one product.");
      return;
    }
    if (overStock) {
      FCB.showError(msgEl, "Not enough stock for " + overStock + ". Reduce the quantity or receive more stock first.");
      return;
    }

    saveBtn.disabled = true;
    FCB.ajax("SAVE_SALE_BULK", {
      branch_id: branchId,
      package_size_id: sizeId,
      sale_type: saleTypeEl.value,
      customer_id: isCredit ? customerId : null,
      sales_date: dateEl.value,
      remarks: remarksEl.value,
      lines: lines,
    })
      .then(function (data) {
        FCB.showSuccess(msgEl, "Saved as " + data.sales_no + ".");
        remarksEl.value = "";
        if (customerDropdown) customerDropdown.clear();
        loadGrid();
      })
      .catch(function (err) {
        FCB.showError(msgEl, err);
      })
      .finally(function () {
        saveBtn.disabled = false;
      });
  });
}
