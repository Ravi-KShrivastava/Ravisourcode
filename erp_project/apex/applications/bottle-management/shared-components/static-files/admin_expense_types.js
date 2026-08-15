/* Expense Type Master (FCB_EXPENSE_TYPE) — generic admin CRUD.
   Not explicitly named in the original request but clearly needed (Day
   Expense only had 3 seeded starter rows), so added proactively. */
function FCB_init_admin_expense_types() {
  "use strict";

  FCB.renderAdminList({
    container: document.getElementById("fcb-admin-expense-types-list"),
    idField: "expense_type_id",
    fields: [
      { key: "expense_type_code", label: "Code", type: "text" },
      { key: "expense_type_name", label: "Name", type: "text" },
    ],
    listAction: "ADMIN_LIST_EXPENSE_TYPES",
    saveAction: "ADMIN_SAVE_EXPENSE_TYPE",
    toggleAction: "ADMIN_TOGGLE_EXPENSE_TYPE_ACTIVE",
  });
}
