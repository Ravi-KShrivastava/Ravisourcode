/* User-Location Linking (FCB_USER_BRANCH) — bespoke: pick a user, check
   which branches they can access, mark exactly one as default, save the
   whole set in one call (ADMIN_SAVE_USER_BRANCHES replaces all of that
   user's rows). */
function FCB_init_admin_user_branch() {
  "use strict";

  var msgEl = document.getElementById("fcb-aub-msg");
  var userMount = document.getElementById("fcb-aub-user");
  var bodyEl = document.getElementById("fcb-aub-body");
  var saveBtn = document.getElementById("fcb-aub-save");

  var userDropdown = null;

  function loadBranchesForUser(userId) {
    if (!userId) {
      bodyEl.innerHTML = "";
      return;
    }
    FCB.ajax("ADMIN_GET_USER_BRANCHES", { user_id: userId })
      .then(function (rows) {
        bodyEl.innerHTML = "";
        rows.forEach(function (r) {
          var tr = document.createElement("tr");
          tr.innerHTML =
            "<td>" + r.branch_name + "</td>" +
            '<td><input type="checkbox" class="fcb-aub-check" data-branch-id="' + r.branch_id + '"' +
            (r.is_linked === "Y" ? " checked" : "") + " /></td>" +
            '<td><input type="radio" name="fcb-aub-default" class="fcb-aub-default" value="' + r.branch_id + '"' +
            (r.is_default === "Y" ? " checked" : "") +
            (r.is_linked === "Y" ? "" : " disabled") + " /></td>";
          bodyEl.appendChild(tr);
        });

        bodyEl.querySelectorAll(".fcb-aub-check").forEach(function (chk) {
          chk.addEventListener("change", function () {
            var radio = chk.closest("tr").querySelector(".fcb-aub-default");
            radio.disabled = !chk.checked;
            if (!chk.checked) {
              radio.checked = false;
            }
          });
        });
      })
      .catch(function (err) {
        FCB.showError(msgEl, err);
      });
  }

  FCB.ajax("ADMIN_LIST_USERS")
    .then(function (users) {
      userDropdown = FCB.dropdown.create(userMount, {
        options: users.map(function (u) {
          return { id: u.user_id, label: u.username };
        }),
        placeholder: "Select user",
        onChange: function (id) {
          loadBranchesForUser(id);
        },
      });
    })
    .catch(function (err) {
      FCB.showError(msgEl, err);
    });

  saveBtn.addEventListener("click", function () {
    FCB.clearMessage(msgEl);
    var userId = userDropdown ? userDropdown.getValue() : null;
    if (!userId) {
      FCB.showError(msgEl, "Please select a user first.");
      return;
    }

    var branchIds = [];
    bodyEl.querySelectorAll(".fcb-aub-check:checked").forEach(function (chk) {
      branchIds.push(Number(chk.getAttribute("data-branch-id")));
    });
    var defaultRadio = bodyEl.querySelector(".fcb-aub-default:checked");
    var defaultBranchId = defaultRadio ? Number(defaultRadio.value) : null;

    saveBtn.disabled = true;
    FCB.ajax("ADMIN_SAVE_USER_BRANCHES", { user_id: userId, branch_ids: branchIds, default_branch_id: defaultBranchId })
      .then(function () {
        FCB.showSuccess(msgEl, "Saved.");
        loadBranchesForUser(userId);
      })
      .catch(function (err) {
        FCB.showError(msgEl, err);
      })
      .finally(function () {
        saveBtn.disabled = false;
      });
  });
}
