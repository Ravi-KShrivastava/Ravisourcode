/* Customer Master (FCB_CUSTOMER) — generic admin CRUD, with a Home Branch
   dropdown populated from GET_BRANCHES first (admins see every branch). */
function FCB_init_admin_customers() {
  "use strict";

  var container = document.getElementById("fcb-admin-customers-list");

  FCB.ajax("GET_BRANCHES")
    .then(function (branches) {
      FCB.renderAdminList({
        container: container,
        idField: "customer_id",
        fields: [
          { key: "customer_code", label: "Code", type: "text" },
          { key: "customer_name", label: "Name", type: "text" },
          { key: "phone", label: "Phone", type: "text" },
          { key: "address", label: "Address", type: "text" },
          {
            key: "home_branch_id",
            label: "Home Branch",
            type: "select",
            options: branches.map(function (b) {
              return { id: b.id, label: b.name };
            }),
          },
          { key: "credit_limit", label: "Credit Limit", type: "number" },
        ],
        listAction: "ADMIN_LIST_CUSTOMERS",
        saveAction: "ADMIN_SAVE_CUSTOMER",
        toggleAction: "ADMIN_TOGGLE_CUSTOMER_ACTIVE",
      });
    })
    .catch(function (err) {
      container.innerHTML = '<div class="fcb-msg fcb-msg-error" style="display:block">' + err + "</div>";
    });
}
