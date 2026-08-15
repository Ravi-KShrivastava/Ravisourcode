/* Beverage Stock Entry — bulk grid: pick a Bottle Type (package size),
   every active product under it appears as a card with Received In /
   Damaged fields, always starting blank ("ready for entry") rather than
   pre-loaded with today's running total — SAVE_STOCK_ENTRY_GRID now ADDS
   whatever's entered to the day's existing figures instead of replacing
   them, so each visit is a new delta (e.g. this delivery, this damage
   found), not a resend of the day's total. The "available" badge shows
   true current stock (Opening + already-saved Received − Damaged) and
   recomputes live as a preview of what it'll become once this visit's
   numbers are also saved.

   Unit selector: when a product's units_per_case > 1, Received and
   Damaged EACH get their own independent Pcs/Case toggle — a delivery
   might arrive by the case while a damage found during a spot-check is
   counted in loose Pcs, so the two fields can't share one unit. The live
   preview multiplies each field's entered qty by units_per_case only
   when that field's own selector is set to Case; the authoritative
   conversion happens server-side (HANDLE_SAVE_STOCK_ENTRY_GRID), this is
   just for the on-screen number. Products with a factor of 1 never show
   either selector. */
function FCB_init_beverage_stock_entry() {
  "use strict";

  var msgEl = document.getElementById("fcb-bse-msg");
  var sizeMount = document.getElementById("fcb-bse-size");
  var dateEl = document.getElementById("fcb-bse-date");
  var listEl = document.getElementById("fcb-bse-list");
  var saveBtn = document.getElementById("fcb-bse-save");

  var branchId = FCB.getCurrentBranchId();
  var sizeDropdown = null;

  dateEl.value = FCB.todayIso();

  function availableBadgeHtml(available) {
    var cls = available < 0 ? "fcb-badge-danger" : available === 0 ? "fcb-badge-warning" : "fcb-badge-success";
    return '<span class="fcb-badge ' + cls + ' fcb-bse-avail">' + FCB.formatQty(available) + " available</span>";
  }

  function fieldUnitCode(card, selector) {
    var sel = card.querySelector(selector);
    return sel ? sel.value : "PCS";
  }

  function cardPerCase(card) {
    return Number(card.getAttribute("data-per-case")) || 1;
  }

  function unitSelectHtml(cssClass, perCase, standardUnit) {
    return (
      '<select class="' + cssClass + '">' +
        '<option value="PCS">' + (standardUnit || "Pcs") + "</option>" +
        '<option value="CASE">Case (1 = ' + FCB.formatQty(perCase) + " " + (standardUnit || "Pcs") + ")</option>" +
      "</select>"
    );
  }

  function recomputeCard(card) {
    var baseline = Number(card.getAttribute("data-baseline")) || 0;
    var perCase = cardPerCase(card);
    var recvPerCase = fieldUnitCode(card, ".fcb-bse-recv-unit") === "CASE" ? perCase : 1;
    var damgPerCase = fieldUnitCode(card, ".fcb-bse-damg-unit") === "CASE" ? perCase : 1;
    var recv = (Number(card.querySelector(".fcb-bse-recv").value) || 0) * recvPerCase;
    var damg = (Number(card.querySelector(".fcb-bse-damg").value) || 0) * damgPerCase;
    var available = baseline + recv - damg;

    var badge = card.querySelector(".fcb-bse-avail");
    badge.className = "fcb-badge fcb-bse-avail " + (available < 0 ? "fcb-badge-danger" : available === 0 ? "fcb-badge-warning" : "fcb-badge-success");
    badge.textContent = FCB.formatQty(available) + " available";

    var warnEl = card.querySelector(".fcb-pc-warn");
    if (available < 0) {
      warnEl.textContent = "Damaged qty exceeds stock on hand.";
      warnEl.style.display = "block";
    } else {
      warnEl.style.display = "none";
    }
    card.classList.toggle("fcb-has-qty", recv > 0 || damg > 0);
  }

  function stepQty(input, delta, card) {
    var v = (Number(input.value) || 0) + delta;
    input.value = Math.max(0, v);
    recomputeCard(card);
  }

  function loadGrid() {
    var sizeId = sizeDropdown ? sizeDropdown.getValue() : null;
    if (!sizeId || !dateEl.value) return;

    listEl.innerHTML = '<div class="fcb-card"><div class="fcb-loading">Loading…</div></div>';

    FCB.ajax("GET_STOCK_ENTRY_GRID", { branch_id: branchId, package_size_id: sizeId, ledger_date: dateEl.value })
      .then(function (rows) {
        if (!rows.length) {
          listEl.innerHTML = '<div class="fcb-card"><div class="fcb-loading">No products under this bottle type yet — add some in Product Master.</div></div>';
          return;
        }
        listEl.innerHTML = "";
        rows.forEach(function (r) {
          var opening = Number(r.opening_qty) || 0;
          var savedRecv = Number(r.received_qty) || 0;
          var savedDamg = Number(r.damaged_qty) || 0;
          var baseline = opening + savedRecv - savedDamg;
          var perCase = Number(r.units_per_case) || 1;
          var showUnit = perCase > 1;
          var card = document.createElement("div");
          card.className = "fcb-product-card";
          card.setAttribute("data-product-id", r.product_id);
          card.setAttribute("data-baseline", baseline);
          card.setAttribute("data-per-case", perCase);
          card.innerHTML =
            '<div class="fcb-pc-top">' +
              '<div>' +
                '<div class="fcb-pc-name">' + r.product_name + "</div>" +
                '<div class="fcb-pc-meta">' +
                  '<span class="fcb-badge fcb-badge-muted">' + r.product_code + "</span>" +
                  '<span class="fcb-badge fcb-badge-muted">Opening ' + FCB.formatQty(opening) + "</span>" +
                  availableBadgeHtml(baseline) +
                "</div>" +
              "</div>" +
            "</div>" +
            '<div class="fcb-pc-field">' +
              '<div class="fcb-pc-field-head">' +
                '<span class="fcb-pc-label">Received</span>' +
                (showUnit ? unitSelectHtml("fcb-bse-recv-unit", perCase, r.standard_unit) : "") +
                (savedRecv > 0 ? '<span class="fcb-badge fcb-badge-warning">Recorded: ' + FCB.formatQty(savedRecv) + "</span>" : "") +
              "</div>" +
              '<div class="fcb-stepper">' +
                '<button type="button" class="fcb-stepper-btn fcb-bse-recv-minus">&minus;</button>' +
                '<input type="number" min="0" step="1" class="fcb-bse-recv" value="0" />' +
                '<button type="button" class="fcb-stepper-btn fcb-bse-recv-plus">+</button>' +
              "</div>" +
            "</div>" +
            '<div class="fcb-pc-field">' +
              '<div class="fcb-pc-field-head">' +
                '<span class="fcb-pc-label">Damaged</span>' +
                (showUnit ? unitSelectHtml("fcb-bse-damg-unit", perCase, r.standard_unit) : "") +
                (savedDamg > 0 ? '<span class="fcb-badge fcb-badge-warning">Recorded: ' + FCB.formatQty(savedDamg) + "</span>" : "") +
              "</div>" +
              '<div class="fcb-stepper">' +
                '<button type="button" class="fcb-stepper-btn fcb-bse-damg-minus">&minus;</button>' +
                '<input type="number" min="0" step="1" class="fcb-bse-damg" value="0" />' +
                '<button type="button" class="fcb-stepper-btn fcb-bse-damg-plus">+</button>' +
              "</div>" +
            "</div>" +
            '<div class="fcb-pc-warn" style="display:none;color:var(--fcb-danger);font-size:12px;font-weight:600;margin-top:6px;text-align:right"></div>';
          listEl.appendChild(card);

          var recvInput = card.querySelector(".fcb-bse-recv");
          var damgInput = card.querySelector(".fcb-bse-damg");
          var recvUnitSelect = card.querySelector(".fcb-bse-recv-unit");
          var damgUnitSelect = card.querySelector(".fcb-bse-damg-unit");
          card.querySelector(".fcb-bse-recv-minus").addEventListener("click", function () { stepQty(recvInput, -1, card); });
          card.querySelector(".fcb-bse-recv-plus").addEventListener("click", function () { stepQty(recvInput, 1, card); });
          card.querySelector(".fcb-bse-damg-minus").addEventListener("click", function () { stepQty(damgInput, -1, card); });
          card.querySelector(".fcb-bse-damg-plus").addEventListener("click", function () { stepQty(damgInput, 1, card); });
          recvInput.addEventListener("input", function () { recomputeCard(card); });
          damgInput.addEventListener("input", function () { recomputeCard(card); });
          if (recvUnitSelect) recvUnitSelect.addEventListener("change", function () { recomputeCard(card); });
          if (damgUnitSelect) damgUnitSelect.addEventListener("change", function () { recomputeCard(card); });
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
        onChange: loadGrid,
      });
    })
    .catch(function (err) {
      FCB.showError(msgEl, err);
    });

  dateEl.addEventListener("change", loadGrid);

  saveBtn.addEventListener("click", function () {
    FCB.clearMessage(msgEl);

    if (!branchId) {
      FCB.showError(msgEl, "No branch selected — go back to the dashboard.");
      return;
    }

    var lines = [];
    var negative = null;
    listEl.querySelectorAll(".fcb-product-card[data-product-id]").forEach(function (card) {
      var baseline = Number(card.getAttribute("data-baseline")) || 0;
      var perCase = cardPerCase(card);
      var recvUnitCode = fieldUnitCode(card, ".fcb-bse-recv-unit");
      var damgUnitCode = fieldUnitCode(card, ".fcb-bse-damg-unit");
      var recvPerCase = recvUnitCode === "CASE" ? perCase : 1;
      var damgPerCase = damgUnitCode === "CASE" ? perCase : 1;
      var recv = Number(card.querySelector(".fcb-bse-recv").value) || 0;
      var damg = Number(card.querySelector(".fcb-bse-damg").value) || 0;
      if (baseline + recv * recvPerCase - damg * damgPerCase < 0 && !negative) {
        negative = card.querySelector(".fcb-pc-name").textContent;
      }
      lines.push({
        product_id: Number(card.getAttribute("data-product-id")),
        received_qty: recv,
        received_unit_code: recvUnitCode,
        damaged_qty: damg,
        damaged_unit_code: damgUnitCode,
      });
    });

    if (!lines.length) {
      FCB.showError(msgEl, "Select a bottle type first.");
      return;
    }
    if (negative) {
      FCB.showError(msgEl, "Damaged quantity for " + negative + " exceeds stock on hand.");
      return;
    }

    saveBtn.disabled = true;
    FCB.ajax("SAVE_STOCK_ENTRY_GRID", { branch_id: branchId, ledger_date: dateEl.value, lines: lines })
      .then(function () {
        FCB.showSuccess(msgEl, "Saved.");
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
