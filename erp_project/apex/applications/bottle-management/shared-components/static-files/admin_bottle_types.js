/* Bottle Type Master (FCB_PACKAGE_SIZE) — the size grouping (250ML/
   750ML/...) products belong to. One shared master for both the empty
   side (Bottle Register) and the filled side (Beverage Stock/Sales
   Entry) — empty and filled are two states of the same product, not two
   different classifications (there used to be a separate FCB_BOTTLE_TYPE
   master for the empty side; that was a modeling mistake and has been
   removed). Table/columns stay named "package size" in the DB (an
   invisible rename would touch ~15 files for no user-facing benefit) but
   every screen-facing label calls it "Bottle Type". */
function FCB_init_admin_bottle_types() {
  "use strict";

  FCB.renderAdminList({
    container: document.getElementById("fcb-admin-package-sizes-list"),
    idField: "package_size_id",
    fields: [
      { key: "size_code", label: "Code", type: "text" },
      { key: "size_name", label: "Name", type: "text" },
      { key: "volume_ml", label: "Volume (ml)", type: "number" },
    ],
    listAction: "ADMIN_LIST_PACKAGE_SIZES",
    saveAction: "ADMIN_SAVE_PACKAGE_SIZE",
    toggleAction: "ADMIN_TOGGLE_PACKAGE_SIZE_ACTIVE",
  });
}
