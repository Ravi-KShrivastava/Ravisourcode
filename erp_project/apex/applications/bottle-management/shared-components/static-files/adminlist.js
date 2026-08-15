/* ============================================================
   FCB.renderAdminList — reusable master-data admin CRUD widget.
   Renders a list table (with a per-row Activate/Deactivate toggle and
   Edit button) plus an Add/Edit form, wired to a consistent 3-action
   contract: listAction (payload = listPayload(), returns array) /
   saveAction (payload = { [idField]: id_or_null, ...field values,
   ...payloadExtra() }) / toggleAction (payload = { [idField]: id,
   is_active }). Reused by every simple single-table master (Users,
   Branches, Products, Bottle Types, Empty Bottle Types, Customers,
   Expense Types) so each admin screen only supplies its field config
   instead of rebuilding this UI from scratch.

   opts:
     container   - DOM element to render into
     idField     - e.g. 'branch_id'
     fields      - [{ key, label, type: 'text'|'number'|'select'|'readonly', options?, compute? }]
                   options (for type 'select'): [{id, label}]
                   compute (for type 'readonly'): fn(values) -> displayString,
                   called with the current form's live values (or the row
                   itself in the list table) every time any editable field
                   changes — e.g. a USD-equivalent shown next to a ZMW
                   price input, recomputed as the user types. 'readonly'
                   fields are never part of the save payload.
     listAction, saveAction, toggleAction - AJAX action names
     payloadExtra - optional fn() returning extra fixed payload fields
                    merged into every save call
     listPayload  - optional fn() returning the payload for listAction
                    (e.g. { package_size_id: currentId } to scope a list
                    to a parent picked elsewhere on the screen)
     onSaved     - optional fn() called after a successful save/toggle
                   (e.g. so a screen can refresh a related sub-section)
   ============================================================ */
window.FCB = window.FCB || {};

(function (FCB) {
  "use strict";

  FCB.renderAdminList = function (opts) {
    var container = opts.container;
    var idField = opts.idField;
    var fields = opts.fields;
    var listAction = opts.listAction;
    var saveAction = opts.saveAction;
    var toggleAction = opts.toggleAction;
    var payloadExtra = opts.payloadExtra || function () {
      return {};
    };
    var listPayload = opts.listPayload || function () {
      return {};
    };
    var onSaved = opts.onSaved || function () {};

    container.innerHTML =
      '<div class="fcb-card"><div class="fcb-matrix-wrap"><table class="fcb-grid">' +
      '<thead><tr id="fcb-al-head"></tr></thead><tbody id="fcb-al-body"></tbody>' +
      "</table></div></div>" +
      '<div class="fcb-card">' +
      '<div class="fcb-card-title" id="fcb-al-form-title">Add New</div>' +
      '<div class="fcb-msg" id="fcb-al-msg"></div>' +
      '<div id="fcb-al-form-fields"></div>' +
      '<div class="fcb-row">' +
      '<button type="button" class="fcb-btn fcb-btn-primary" id="fcb-al-save">SAVE</button>' +
      '<button type="button" class="fcb-btn fcb-btn-secondary" id="fcb-al-cancel">CANCEL</button>' +
      "</div></div>";

    var headEl = container.querySelector("#fcb-al-head");
    var bodyEl = container.querySelector("#fcb-al-body");
    var msgEl = container.querySelector("#fcb-al-msg");
    var formTitleEl = container.querySelector("#fcb-al-form-title");
    var formFieldsEl = container.querySelector("#fcb-al-form-fields");
    var saveBtn = container.querySelector("#fcb-al-save");
    var cancelBtn = container.querySelector("#fcb-al-cancel");

    var editingId = null;
    var rowsById = {};

    var headHtml = "";
    fields.forEach(function (f) {
      headHtml += "<th>" + f.label + "</th>";
    });
    if (toggleAction) headHtml += "<th>Status</th>";
    headHtml += "<th></th>";
    headEl.innerHTML = headHtml;

    function buildFormFields(rec) {
      rec = rec || {};
      var html = "";
      fields.forEach(function (f) {
        var val = rec[f.key] != null ? rec[f.key] : "";
        html += '<div class="fcb-field"><label>' + f.label + "</label>";
        if (f.type === "readonly") {
          html += '<div class="fcb-field-readonly-value" data-field="' + f.key + '" data-readonly="1"></div>';
        } else if (f.type === "select") {
          html += '<select data-field="' + f.key + '"><option value="">-- select --</option>';
          (f.options || []).forEach(function (o) {
            html += '<option value="' + o.id + '"' + (String(o.id) === String(val) ? " selected" : "") + ">" + o.label + "</option>";
          });
          html += "</select>";
        } else {
          html +=
            '<input type="' + (f.type === "number" ? "number" : "text") + '" data-field="' + f.key + '" value="' +
            (val != null ? String(val).replace(/"/g, "&quot;") : "") + '" />';
        }
        html += "</div>";
      });
      formFieldsEl.innerHTML = html;

      // Wire every editable field to recompute any 'readonly' fields live
      // (e.g. a USD-equivalent next to a ZMW price), and compute their
      // initial values once right away.
      formFieldsEl.querySelectorAll("[data-field]:not([data-readonly])").forEach(function (el) {
        el.addEventListener("input", refreshReadonlyFields);
        el.addEventListener("change", refreshReadonlyFields);
      });
      refreshReadonlyFields();
    }

    function currentFormValues() {
      var vals = {};
      formFieldsEl.querySelectorAll("[data-field]:not([data-readonly])").forEach(function (el) {
        vals[el.getAttribute("data-field")] = el.value;
      });
      return vals;
    }

    function refreshReadonlyFields() {
      var vals = currentFormValues();
      fields.forEach(function (f) {
        if (f.type !== "readonly" || !f.compute) return;
        var el = formFieldsEl.querySelector('[data-field="' + f.key + '"]');
        if (el) el.textContent = f.compute(vals);
      });
    }

    function readForm() {
      var rec = {};
      formFieldsEl.querySelectorAll("[data-field]:not([data-readonly])").forEach(function (el) {
        rec[el.getAttribute("data-field")] = el.value;
      });
      return rec;
    }

    function resetForm() {
      editingId = null;
      formTitleEl.textContent = "Add New";
      buildFormFields({});
    }

    function refreshList() {
      FCB.ajax(listAction, listPayload())
        .then(function (rows) {
          bodyEl.innerHTML = "";
          rowsById = {};
          rows.forEach(function (r) {
            rowsById[r[idField]] = r;
            var tr = document.createElement("tr");
            var cells = "";
            fields.forEach(function (f) {
              var v = r[f.key];
              if (f.type === "readonly" && f.compute) {
                v = f.compute(r);
              } else if (f.type === "select" && f.options) {
                var match = f.options.find(function (o) {
                  return String(o.id) === String(v);
                });
                v = match ? match.label : v;
              }
              cells += "<td>" + (v != null ? v : "") + "</td>";
            });
            if (toggleAction) {
              cells +=
                '<td><button type="button" class="fcb-btn fcb-btn-small fcb-toggle-active" data-id="' + r[idField] + '">' +
                (r.is_active === "Y" ? "Deactivate" : "Activate") +
                "</button></td>";
            }
            cells += '<td><button type="button" class="fcb-btn fcb-btn-small fcb-edit-row" data-id="' + r[idField] + '">Edit</button></td>';
            tr.innerHTML = cells;
            bodyEl.appendChild(tr);
          });

          bodyEl.querySelectorAll(".fcb-edit-row").forEach(function (btn) {
            btn.addEventListener("click", function () {
              var rec = rowsById[btn.getAttribute("data-id")];
              editingId = rec[idField];
              formTitleEl.textContent = "Edit";
              buildFormFields(rec);
              FCB.clearMessage(msgEl);
            });
          });

          bodyEl.querySelectorAll(".fcb-toggle-active").forEach(function (btn) {
            btn.addEventListener("click", function () {
              var id = btn.getAttribute("data-id");
              var rec = rowsById[id];
              var payload = { is_active: rec.is_active === "Y" ? "N" : "Y" };
              payload[idField] = id;
              FCB.ajax(toggleAction, payload)
                .then(function () {
                  refreshList();
                  onSaved();
                })
                .catch(function (err) {
                  FCB.showError(msgEl, err);
                });
            });
          });
        })
        .catch(function (err) {
          FCB.showError(msgEl, err);
        });
    }

    saveBtn.addEventListener("click", function () {
      FCB.clearMessage(msgEl);
      var payload = readForm();
      // Only fall back to editingId when the id field isn't already part
      // of the form itself. Every surrogate-ID master (product_id,
      // branch_id, ...) omits its idField from `fields`, so this is
      // identical to the old unconditional assignment for them. A
      // natural-key master (e.g. Exchange Rate's idField "rate_date",
      // which IS one of its fields so the user can type/see it) needs its
      // own typed value preserved on Add New, when editingId is null.
      if (payload[idField] === undefined) {
        payload[idField] = editingId;
      }
      var extra = payloadExtra();
      for (var k in extra) {
        payload[k] = extra[k];
      }
      FCB.ajax(saveAction, payload)
        .then(function () {
          FCB.showSuccess(msgEl, "Saved.");
          resetForm();
          refreshList();
          onSaved();
        })
        .catch(function (err) {
          FCB.showError(msgEl, err);
        });
    });

    cancelBtn.addEventListener("click", function () {
      resetForm();
      FCB.clearMessage(msgEl);
    });

    resetForm();
    refreshList();

    return { refresh: refreshList };
  };
})(window.FCB);
