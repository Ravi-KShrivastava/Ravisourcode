/* Beverage Stock Ledger — day-by-day running ledger (Opening/Inward/
   Outward/Closing) for one branch+product's FILLED/beverage stock over a
   date range, from FCB_PKG_AJAX.HANDLE_GET_STOCK_LEDGER. Replaces the old
   Stock Matrix (which pivoted every product for a single day). The
   empty-side counterpart is Bottle Ledger (report_bottle_ledger.js) —
   kept as two separate reports since empty and filled stock are tracked
   completely independently. Outward combines Sold + Damaged by design
   (see the handler's comment). */
function FCB_init_report_stock_ledger() {
  "use strict";

  var msgEl = document.getElementById("fcb-rsl-msg");
  var sizeMount = document.getElementById("fcb-rsl-size");
  var productMount = document.getElementById("fcb-rsl-product");
  var fromEl = document.getElementById("fcb-rsl-from");
  var toEl = document.getElementById("fcb-rsl-to");
  var bodyEl = document.getElementById("fcb-rsl-body");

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

    FCB.ajax("GET_STOCK_LEDGER", {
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
