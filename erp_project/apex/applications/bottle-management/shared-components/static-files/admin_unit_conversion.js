/* Unit Conversion Master — Case-to-Pcs factor, product-wise
   (FCB_PRODUCT.UNITS_PER_CASE). A dedicated admin screen per the
   requirement doc, even though it edits the same table Product Master
   does — kept separate because the business manages it as its own
   workflow. Same "pick Bottle Type, then manage its rows" shape as
   admin_products.js. Only finished products carry a case factor (empty
   bottles are received loose), so the list is pre-filtered server-side
   to PRODUCT_KIND='F' (see HANDLE_ADMIN_LIST_UNIT_CONVERSION). */
function FCB_init_admin_unit_conversion() {
  "use strict";

  var sizeMount = document.getElementById("fcb-auc-size");
  var listWrap = document.getElementById("fcb-auc-list-wrap");

  var currentSizeId = null;
  var listInstance = null;

  function ensureList() {
    if (listInstance) {
      listInstance.refresh();
      return;
    }
    listWrap.innerHTML = '<div id="fcb-auc-list"></div>';
    listInstance = FCB.renderAdminList({
      container: document.getElementById("fcb-auc-list"),
      idField: "product_id",
      fields: [
        { key: "product_code", label: "Code", type: "text" },
        { key: "product_name", label: "Name", type: "text" },
        { key: "units_per_case", label: "Units per Case", type: "number" },
      ],
      listAction: "ADMIN_LIST_UNIT_CONVERSION",
      saveAction: "ADMIN_SAVE_UNIT_CONVERSION",
      toggleAction: null,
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
      /* dropdown just stays empty on failure — matches admin_products.js */
    });
}
