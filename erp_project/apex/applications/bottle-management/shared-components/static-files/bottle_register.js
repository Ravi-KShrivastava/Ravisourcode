/* Bottle Register — empty-bottle side of the same Bottle Type + Product
   structure Beverage Stock Entry tracks the filled side of (empty and
   filled are two states of one product, not two different
   classifications). Same bulk-grid pattern: pick a Bottle Type, every
   active product under it appears as a card with Purchase/Transfer/
   Damage fields, always starting blank ("ready for entry") — each save
   ADDS to the day's existing figures (FCB_PKG_BOTTLE.SAVE_ENTRY is
   additive), so each visit is a new delta, not a resend of the day's
   total. The Closing badge shows the true current closing (opening +
   already-saved figures) and recomputes live as a preview. */
function FCB_init_bottle_register() {
  "use strict";

  var msgEl = document.getElementById("fcb-br-msg");
  var sizeMount = document.getElementById("fcb-br-size");
  var dateEl = document.getElementById("fcb-br-date");
  var listEl = document.getElementById("fcb-br-list");
  var remarksEl = document.getElementById("fcb-br-remarks");
  var saveBtn = document.getElementById("fcb-br-save");

  var branchId = FCB.getCurrentBranchId();
  var sizeDropdown = null;

  dateEl.value = FCB.todayIso();

  function savedBadge(qty) {
    return qty > 0 ? '<span class="fcb-badge fcb-badge-warning">Recorded: ' + FCB.formatQty(qty) + "</span>" : "";
  }

  function recomputeCard(card) {
    var baseline = Number(card.getAttribute("data-baseline")) || 0;
    var purchase = Number(card.querySelector(".fcb-br-purchase").value) || 0;
    var transfer = Number(card.querySelector(".fcb-br-transfer").value) || 0;
    var damage = Number(card.querySelector(".fcb-br-damage").value) || 0;
    var closing = baseline + purchase - transfer - damage;

    var badge = card.querySelector(".fcb-br-closing");
    badge.className = "fcb-badge fcb-br-closing " + (closing < 0 ? "fcb-badge-danger" : "fcb-badge-success");
    badge.textContent = "Closing " + FCB.formatQty(closing);

    var warnEl = card.querySelector(".fcb-pc-warn");
    if (closing < 0) {
      warnEl.textContent = "Transfer + Damage exceeds stock on hand.";
      warnEl.style.display = "block";
    } else {
      warnEl.style.display = "none";
    }
    card.classList.toggle("fcb-has-qty", purchase > 0 || transfer > 0 || damage > 0);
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

    FCB.ajax("GET_BOTTLE_ENTRY_GRID", { branch_id: branchId, package_size_id: sizeId, ledger_date: dateEl.value })
      .then(function (rows) {
        if (!rows.length) {
          listEl.innerHTML = '<div class="fcb-card"><div class="fcb-loading">No products under this bottle type yet — add some in Product Master.</div></div>';
          return;
        }
        listEl.innerHTML = "";
        rows.forEach(function (r) {
          var opening = Number(r.opening_qty) || 0;
          var savedPurchase = Number(r.purchase_qty) || 0;
          var savedTransfer = Number(r.transfer_qty) || 0;
          var savedDamage = Number(r.damage_qty) || 0;
          var baseline = opening + savedPurchase - savedTransfer - savedDamage;

          var card = document.createElement("div");
          card.className = "fcb-product-card";
          card.setAttribute("data-product-id", r.product_id);
          card.setAttribute("data-baseline", baseline);
          card.innerHTML =
            '<div class="fcb-pc-top">' +
              '<div>' +
                '<div class="fcb-pc-name">' + r.product_name + "</div>" +
                '<div class="fcb-pc-meta">' +
                  '<span class="fcb-badge fcb-badge-muted">' + r.product_code + "</span>" +
                  '<span class="fcb-badge fcb-badge-muted">Opening ' + FCB.formatQty(opening) + "</span>" +
                  '<span class="fcb-badge ' + (baseline < 0 ? "fcb-badge-danger" : "fcb-badge-success") + ' fcb-br-closing">Closing ' + FCB.formatQty(baseline) + "</span>" +
                "</div>" +
              "</div>" +
            "</div>" +
            '<div class="fcb-pc-row">' +
              '<span class="fcb-pc-label">Purchase</span>' +
              '<div class="fcb-stepper">' +
                '<button type="button" class="fcb-stepper-btn fcb-br-purchase-minus">&minus;</button>' +
                '<input type="number" min="0" step="1" class="fcb-br-purchase" value="0" />' +
                '<button type="button" class="fcb-stepper-btn fcb-br-purchase-plus">+</button>' +
              "</div>" +
              savedBadge(savedPurchase) +
            "</div>" +
            '<div class="fcb-pc-row">' +
              '<span class="fcb-pc-label">Transfer</span>' +
              '<div class="fcb-stepper">' +
                '<button type="button" class="fcb-stepper-btn fcb-br-transfer-minus">&minus;</button>' +
                '<input type="number" min="0" step="1" class="fcb-br-transfer" value="0" />' +
                '<button type="button" class="fcb-stepper-btn fcb-br-transfer-plus">+</button>' +
              "</div>" +
              savedBadge(savedTransfer) +
            "</div>" +
            '<div class="fcb-pc-row">' +
              '<span class="fcb-pc-label">Damage</span>' +
              '<div class="fcb-stepper">' +
                '<button type="button" class="fcb-stepper-btn fcb-br-damage-minus">&minus;</button>' +
                '<input type="number" min="0" step="1" class="fcb-br-damage" value="0" />' +
                '<button type="button" class="fcb-stepper-btn fcb-br-damage-plus">+</button>' +
              "</div>" +
              savedBadge(savedDamage) +
            "</div>" +
            '<div class="fcb-pc-warn" style="display:none;color:var(--fcb-danger);font-size:12px;font-weight:600;margin-top:6px;text-align:right"></div>';
          listEl.appendChild(card);

          var purchaseInput = card.querySelector(".fcb-br-purchase");
          var transferInput = card.querySelector(".fcb-br-transfer");
          var damageInput = card.querySelector(".fcb-br-damage");
          card.querySelector(".fcb-br-purchase-minus").addEventListener("click", function () { stepQty(purchaseInput, -1, card); });
          card.querySelector(".fcb-br-purchase-plus").addEventListener("click", function () { stepQty(purchaseInput, 1, card); });
          card.querySelector(".fcb-br-transfer-minus").addEventListener("click", function () { stepQty(transferInput, -1, card); });
          card.querySelector(".fcb-br-transfer-plus").addEventListener("click", function () { stepQty(transferInput, 1, card); });
          card.querySelector(".fcb-br-damage-minus").addEventListener("click", function () { stepQty(damageInput, -1, card); });
          card.querySelector(".fcb-br-damage-plus").addEventListener("click", function () { stepQty(damageInput, 1, card); });
          [purchaseInput, transferInput, damageInput].forEach(function (el) {
            el.addEventListener("input", function () { recomputeCard(card); });
          });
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
    listEl.querySelectorAll(".fcb-product-card[data-product-id]").forEach(function (card) {
      lines.push({
        product_id: Number(card.getAttribute("data-product-id")),
        purchase_qty: Number(card.querySelector(".fcb-br-purchase").value) || 0,
        transfer_qty: Number(card.querySelector(".fcb-br-transfer").value) || 0,
        damage_qty: Number(card.querySelector(".fcb-br-damage").value) || 0,
      });
    });

    if (!lines.length) {
      FCB.showError(msgEl, "Select a bottle type first.");
      return;
    }

    saveBtn.disabled = true;
    FCB.ajax("SAVE_BOTTLE_ENTRY_GRID", { branch_id: branchId, ledger_date: dateEl.value, lines: lines, remarks: remarksEl.value })
      .then(function () {
        FCB.showSuccess(msgEl, "Saved.");
        remarksEl.value = "";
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
