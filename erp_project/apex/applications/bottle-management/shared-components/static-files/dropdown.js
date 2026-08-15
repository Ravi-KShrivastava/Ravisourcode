/* ============================================================
   FCB.dropdown — reusable searchable-dropdown widget.
   Built once, used by every screen for branch/customer/product/
   bottle-type/expense-type pickers.

   Usage:
     var dd = FCB.dropdown.create(mountEl, {
       options: [{id, label}, ...],   // static list (branch, bottle type, ...)
       // OR
       search: function(term) { return Promise resolving [{id,label}] },  // e.g. customers
       placeholder: 'Select...',
       onChange: function(id, item) { ... },
       value: existingId, initialLabel: existingLabel   // to preselect
     });
     dd.getValue() -> id or null
     dd.setValue(id, label)
     dd.clear()
     dd.setOptions(newOptions)   // static lists only
   ============================================================ */
window.FCB = window.FCB || {};
window.FCB.dropdown = window.FCB.dropdown || {};

(function (dropdown) {
  "use strict";

  dropdown.create = function (mountEl, opts) {
    opts = opts || {};
    var options = (opts.options || []).slice();
    var searchFn = opts.search || null;
    var placeholder = opts.placeholder || "Select...";
    var onChange = opts.onChange || function () {};

    mountEl.classList.add("fcb-dropdown");
    mountEl.innerHTML =
      '<input type="text" class="fcb-dropdown-input" placeholder="' +
      placeholder +
      '" autocomplete="off" />' +
      '<input type="hidden" class="fcb-dropdown-value" />' +
      '<div class="fcb-dropdown-list"></div>';

    var textInput = mountEl.querySelector(".fcb-dropdown-input");
    var valueInput = mountEl.querySelector(".fcb-dropdown-value");
    var listEl = mountEl.querySelector(".fcb-dropdown-list");
    var currentOptions = options.slice();
    var activeIndex = -1;
    var debounceTimer = null;

    function renderList(items) {
      listEl.innerHTML = "";
      if (!items.length) {
        var empty = document.createElement("div");
        empty.className = "fcb-dropdown-empty";
        empty.textContent = "No matches";
        listEl.appendChild(empty);
        return;
      }
      items.forEach(function (item, idx) {
        var row = document.createElement("div");
        row.className = "fcb-dropdown-option" + (idx === activeIndex ? " fcb-active" : "");
        row.textContent = item.label;
        row.dataset.id = item.id;
        // mousedown (not click) fires before the input's blur, so the
        // selection registers before closeList() runs on blur.
        row.addEventListener("mousedown", function (e) {
          e.preventDefault();
          selectItem(item);
        });
        listEl.appendChild(row);
      });
    }

    function selectItem(item) {
      textInput.value = item.label;
      valueInput.value = item.id;
      closeList();
      onChange(item.id, item);
    }

    function openList() {
      mountEl.classList.add("fcb-open");
    }

    function closeList() {
      mountEl.classList.remove("fcb-open");
      activeIndex = -1;
    }

    function filterStatic(term) {
      term = (term || "").toLowerCase();
      return options.filter(function (o) {
        return o.label.toLowerCase().indexOf(term) !== -1;
      });
    }

    textInput.addEventListener("focus", function () {
      openList();
      if (searchFn) {
        renderList([]);
      } else {
        currentOptions = options.slice();
        activeIndex = -1;
        renderList(currentOptions);
      }
    });

    textInput.addEventListener("input", function () {
      valueInput.value = ""; // typing invalidates the previous selection
      openList();
      var term = textInput.value;
      if (searchFn) {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(function () {
          searchFn(term)
            .then(function (items) {
              currentOptions = items || [];
              activeIndex = -1;
              renderList(currentOptions);
            })
            .catch(function () {
              renderList([]);
            });
        }, 250);
      } else {
        currentOptions = filterStatic(term);
        activeIndex = -1;
        renderList(currentOptions);
      }
    });

    textInput.addEventListener("keydown", function (e) {
      if (!mountEl.classList.contains("fcb-open")) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        activeIndex = Math.min(activeIndex + 1, currentOptions.length - 1);
        renderList(currentOptions);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        activeIndex = Math.max(activeIndex - 1, 0);
        renderList(currentOptions);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (activeIndex >= 0 && currentOptions[activeIndex]) {
          selectItem(currentOptions[activeIndex]);
        }
      } else if (e.key === "Escape") {
        closeList();
      }
    });

    textInput.addEventListener("blur", function () {
      // slight delay so a mousedown-selected option's handler runs first
      setTimeout(closeList, 150);
    });

    var api = {
      getValue: function () {
        return valueInput.value || null;
      },
      setOptions: function (newOptions) {
        options = (newOptions || []).slice();
        currentOptions = options.slice();
      },
      setValue: function (id, label) {
        valueInput.value = id != null ? id : "";
        textInput.value = label || "";
      },
      clear: function () {
        valueInput.value = "";
        textInput.value = "";
      },
      el: mountEl,
    };

    if (opts.value != null && opts.initialLabel) {
      api.setValue(opts.value, opts.initialLabel);
    }

    return api;
  };
})(window.FCB.dropdown);
