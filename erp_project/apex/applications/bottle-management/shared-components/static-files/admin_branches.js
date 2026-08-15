/* Location Master (FCB_BRANCH) — generic admin CRUD. */
function FCB_init_admin_branches() {
  "use strict";

  FCB.renderAdminList({
    container: document.getElementById("fcb-admin-branches-list"),
    idField: "branch_id",
    fields: [
      { key: "branch_code", label: "Code", type: "text" },
      { key: "branch_name", label: "Name", type: "text" },
      { key: "is_plant", label: "Is Plant", type: "select", options: [
          { id: "Y", label: "Yes" },
          { id: "N", label: "No" },
        ],
      },
    ],
    listAction: "ADMIN_LIST_BRANCHES",
    saveAction: "ADMIN_SAVE_BRANCH",
    toggleAction: "ADMIN_TOGGLE_BRANCH_ACTIVE",
  });
}
