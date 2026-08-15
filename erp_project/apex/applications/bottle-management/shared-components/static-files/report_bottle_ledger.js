/* Bottle Ledger — day-by-day running ledger (Opening/Inward/Outward/
   Closing) for one branch+product's EMPTY-bottle stock over a date
   range, from FCB_PKG_AJAX.HANDLE_GET_BOTTLE_LEDGER. The empty-side
   counterpart to Stock Ledger (report_stock_ledger.js), which covers the
   filled/beverage side of the same product — kept as two separate
   reports, same as Bottle Register and Beverage Stock Entry are two
   separate entry screens, since empty and filled stock are tracked
   completely independently. Inward = Purchase, Outward = Transfer +
   Damage combined. */
function FCB_init_report_bottle_ledger() {
  "use strict";

  var msgEl = document.getElementById("fcb-rbl-msg");
  var sizeMount = document.getElementById("fcb-rbl-size");
  var productMount = document.getElementById("fcb-rbl-product");
  var fromEl = document.getElementById("fcb-rbl-from");
  var toEl = document.getElementById("fcb-rbl-to");
  var bodyEl = document.getElementById("fcb-rbl-body");

  var branchId = FCB.getCurrentBranchId();
  var sizeDropdown = null;
  var productDropdown = null;

  var today = new Date();
  var weekAgo = new Date();
  weekAgo.setDate(today.getDate() - 6);
  toEl.value = FCB.todayIso();
  fromEl.value = weekAgo.toISOString().slice(0, 10);

  function loadLedger() {
    var productId = productDropdown ? productDropdown.getValue() : null;
    if (!branchId || !productId || !fromEl.value || !toEl.value) return;

    bodyEl.innerHTML = '<tr><td colspan="5" class="fcb-loading">Loading…</td></tr>';

    FCB.ajax("GET_BOTTLE_LEDGER", {
      branch_id: branchId,
      product_id: productId,
      from_date: fromEl.value,
      to_date: toEl.value,
    })
      .then(function (rows) {
        if (!rows.length) {
          bodyEl.innerHTML = '<tr><td colspan="5" class="fcb-loading">No data for this range.</td></tr>';
          return;
        }
        bodyEl.innerHTML = "";
        rows.forEach(function (r, idx) {
          var tr = document.createElement("tr");
          if (idx === rows.length - 1) tr.className = "fcb-row-closing";
          tr.innerHTML =
            "<td>" + r.ledger_date + "</td>" +
            "<td>" + FCB.formatQty(r.opening) + "</td>" +
            "<td>" + FCB.formatQty(r.inward) + "</td>" +
            "<td>" + FCB.formatQty(r.outward) + "</td>" +
            "<td>" + FCB.formatQty(r.closing) + "</td>";
          bodyEl.appendChild(tr);
        });
      })
      .catch(function (err) {
        FCB.showError(msgEl, err);
      });
  }

  function loadProducts(sizeId) {
    productMount.innerHTML = "";
    productDropdown = null;
    bodyEl.innerHTML = '<tr><td colspan="5" class="fcb-loading">Select a product.</td></tr>';
    if (!sizeId) return;

    FCB.ajax("GET_PRODUCTS", { package_size_id: sizeId })
      .then(function (products) {
        productDropdown = FCB.dropdown.create(productMount, {
          options: products.map(function (p) {
            return { id: p.id, label: p.name };
          }),
          placeholder: "Select product",
          onChange: loadLedger,
        });
      })
      .catch(function (err) {
        FCB.showError(msgEl, err);
      });
  }

  FCB.ajax("GET_PACKAGE_SIZES")
    .then(function (sizes) {
      sizeDropdown = FCB.dropdown.create(sizeMount, {
        options: sizes.map(function (s) {
          return { id: s.id, label: s.name };
        }),
        placeholder: "Select bottle type",
        onChange: loadProducts,
      });
    })
    .catch(function (err) {
      FCB.showError(msgEl, err);
    });

  fromEl.addEventListener("change", loadLedger);
  toEl.addEventListener("change", loadLedger);
}
