/* Dashboard screen — navigation tiles. Branch is chosen once at login
   (Pkg_APEXSecurity.PROCESS_LOGIN) and persisted on FCB_USER.CURRENT_BRANCH_ID
   (not just relayed through Application Item session state, which isn't
   reliably visible on the session POST_LOGIN produces). GET_CURRENT_USER
   is the authoritative source: it's re-seeded into sessionStorage here on
   every dashboard load. There's no in-app branch switcher — a multi-branch
   user logs out/in again to switch branches. */
function FCB_init_dashboard() {
  "use strict";

  var welcomeEl = document.getElementById("fcb-dash-welcome");
  var branchLabelEl = document.getElementById("fcb-dash-branch-label");
  var msgEl = document.getElementById("fcb-dash-msg");
  var logoutEl = document.getElementById("fcb-dash-logout");
  var adminSectionEl = document.getElementById("fcb-dash-admin-section");

  function blockTiles() {
    document.querySelectorAll(".fcb-tile[data-route]").forEach(function (tile) {
      tile.addEventListener("click", function (e) {
        e.preventDefault();
      });
    });
  }

  FCB.ajax("GET_CURRENT_USER")
    .then(function (user) {
      welcomeEl.textContent = "Welcome " + (user.full_name || user.username);
      if (user.is_admin === "Y") {
        adminSectionEl.style.display = "";
      }

      if (user.branch_id && user.branch_name) {
        FCB.setCurrentBranch(user.branch_id, user.branch_name);
        branchLabelEl.textContent = "Branch: " + user.branch_name;
      } else {
        // Shouldn't happen — PROCESS_LOGIN requires a valid branch before
        // it completes login — but if it does, entry screens would
        // silently have no branch context, so surface it clearly instead.
        FCB.showError(msgEl, "No branch on this session. Please log out and log back in.");
        blockTiles();
      }
    })
    .catch(function (err) {
      FCB.showError(msgEl, err);
    });

  logoutEl.addEventListener("click", function (e) {
    e.preventDefault();
    sessionStorage.removeItem("fcb_branch_id");
    sessionStorage.removeItem("fcb_branch_name");
    // Hardcoded per explicit request, since &LOGOUT_URL. kept landing on
    // the workspace sign-in page instead of this app's Login page (the
    // Authentication Scheme's Logout URL attribute never got set). NOTE:
    // this only navigates away — it does NOT invalidate the APEX session
    // the way the real apex_authentication.logout call behind
    // &LOGOUT_URL. would. Anyone who manually re-opens the Home page URL
    // on the same device/browser before the session naturally expires
    // could still be treated as logged in. Fine for now while this is
    // single-tester development; worth revisiting (fixing the
    // Authentication Scheme's Logout URL properly) before real users are
    // sharing devices.
    window.location.href = "https://g0f64e949e59aa7-tbsdb20210810.adb.ap-mumbai-1.oraclecloudapps.com/ords/r/riws/bottle-management/login";
  });
}
