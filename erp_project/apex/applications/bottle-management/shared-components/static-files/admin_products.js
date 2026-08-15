/* Product Master (FCB_PRODUCT) — products are scoped to exactly one
   Bottle Type (mandatory PACKAGE_SIZE_ID FK), so this screen picks the
   Bottle Type first, then manages the products under it via the generic
   admin-list widget (list/save/toggle all scoped by package_size_id).
   Price is part of the same save (ADMIN_SAVE_PRODUCT upserts product +
   today's price in one call — a product only ever has one price).

   Cost/Sales Price are entered in ZMW; a read-only USD-equivalent is
   shown next to each (via the admin-list widget's 'readonly' field type),
   recomputed live as the ZMW figure is typed, using the day's exchange
   rate fetched once below. */
function FCB_init_admin_products() {
  "use strict";

  var sizeMount = document.getElementById("fcb-ap-size");
  var listWrap = document.getElementById("fcb-ap-list-wrap");

  var currentSizeId = null;
  var listInstance = null;
  var exchangeRate = null;

  function usdDisplay(zmwValue) {
    var zmw = Number(zmwValue) || 0;
    return exchangeRate ? "USD " + (zmw / exchangeRate).toFixed(2) : "—";
  }

  FCB.ajax("GET_EXCHANGE_RATE", { date: FCB.todayIso() })
    .then(function (data) {
      exchangeRate = data.rate;
    })
    .catch(function () {
      /* no rate yet — usdDisplay() just shows "—" until one exists */
    });

  function ensureList() {
    if (listInstance) {
      listInstance.refresh();
      return;
    }
    listWrap.innerHTML = '<div id="fcb-ap-list"></div>';
    listInstance = FCB.renderAdminList({
      container: document.getElementById("fcb-ap-list"),
      idField: "product_id",
      fields: [
        { key: "product_code", label: "Code", type: "text" },
        { key: "product_name", label: "Name", type: "text" },
        {
          key: "product_kind",
          label: "Kind",
          type: "select",
          options: [
            { id: "F", label: "Finished Product" },
            { id: "E", label: "Empty Bottle" },
          ],
        },
        { key: "standard_unit", label: "Standard Unit", type: "text" },
        { key: "cost_price", label: "Cost Price (ZMW)", type: "number" },
        { key: "cost_price_usd", label: "Cost Price (USD)", type: "readonly", compute: function (vals) { return usdDisplay(vals.cost_price); } },
        { key: "sales_price", label: "Sales Price (ZMW)", type: "number" },
        { key: "sales_price_usd", label: "Sales Price (USD)", type: "readonly", compute: function (vals) { return usdDisplay(vals.sales_price); } },
      ],
      listAction: "ADMIN_LIST_PRODUCTS",
      saveAction: "ADMIN_SAVE_PRODUCT",
      toggleAction: "ADMIN_TOGGLE_PRODUCT_ACTIVE",
      listPayload: function () {
        return { package_size_id: currentSizeId };
      },
      payloadExtra: function () {
        return { package_size_id: currentSizeId };
      },
    });
  }

  FCB.ajax("GET_PACKAGE_SIZES")
    .then(function (sizes) {
      FCB.dropdown.create(sizeMount, {
        options: sizes.map(function (s) {
          return { id: s.id, label: s.name };
        }),
        placeholder: "Select bottle type",
        onChange: function (id) {
          currentSizeId = id;
          if (id) ensureList();
        },
      });
    })
    .catch(function () {
      /* dropdown just stays empty on failure — no separate message area on this screen */
    });
}
