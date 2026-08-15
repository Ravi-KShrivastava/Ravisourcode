/* User Master (FCB_USER) — bespoke (not the generic component) because
   password handling doesn't fit the plain field-list pattern: required on
   create, never editable via the normal Save, and reset separately via
   FCB_PKG_AUTH.SET_PASSWORD. */
function FCB_init_admin_users() {
  "use strict";

  var bodyEl = document.getElementById("fcb-au-body");
  var msgEl = document.getElementById("fcb-au-msg");
  var formTitleEl = document.getElementById("fcb-au-form-title");
  var usernameField = document.getElementById("fcb-au-username-field");
  var usernameEl = document.getElementById("fcb-au-username");
  var passwordField = document.getElementById("fcb-au-password-field");
  var passwordEl = document.getElementById("fcb-au-password");
  var fullNameEl = document.getElementById("fcb-au-fullname");
  var emailEl = document.getElementById("fcb-au-email");
  var isAdminEl = document.getElementById("fcb-au-isadmin");
  var saveBtn = document.getElementById("fcb-au-save");
  var cancelBtn = document.getElementById("fcb-au-cancel");

  var pwMsgEl = document.getElementById("fcb-au-pw-msg");
  var pwUserMount = document.getElementById("fcb-au-pw-user");
  var newPasswordEl = document.getElementById("fcb-au-new-password");
  var pwSaveBtn = document.getElementById("fcb-au-pw-save");

  var editingId = null;
  var usersById = {};
  var pwUserDropdown = null;

  function resetForm() {
    editingId = null;
    formTitleEl.textContent = "Add New User";
    usernameField.style.display = "";
    passwordField.style.display = "";
    usernameEl.value = "";
    passwordEl.value = "";
    fullNameEl.value = "";
    emailEl.value = "";
    isAdminEl.value = "N";
  }

  function refreshList() {
    FCB.ajax("ADMIN_LIST_USERS")
      .then(function (rows) {
        bodyEl.innerHTML = "";
        usersById = {};
        rows.forEach(function (r) {
          usersById[r.user_id] = r;
          var tr = document.createElement("tr");
          tr.innerHTML =
            "<td>" + r.username + "</td>" +
            "<td>" + (r.full_name || "") + "</td>" +
            "<td>" + (r.email || "") + "</td>" +
            "<td>" + (r.is_admin === "Y" ? "Yes" : "No") + "</td>" +
            "<td>" + (r.is_active === "Y" ? "Active" : "Inactive") + "</td>" +
            '<td><button type="button" class="fcb-btn fcb-btn-small fcb-toggle-active" data-id="' + r.user_id + '">' +
            (r.is_active === "Y" ? "Deactivate" : "Activate") + "</button></td>" +
            '<td><button type="button" class="fcb-btn fcb-btn-small fcb-edit-row" data-id="' + r.user_id + '">Edit</button></td>';
          bodyEl.appendChild(tr);
        });

        bodyEl.querySelectorAll(".fcb-edit-row").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var rec = usersById[btn.getAttribute("data-id")];
            editingId = rec.user_id;
            formTitleEl.textContent = "Edit User";
            usernameField.style.display = "none";
            passwordField.style.display = "none";
            fullNameEl.value = rec.full_name || "";
            emailEl.value = rec.email || "";
            isAdminEl.value = rec.is_admin;
            FCB.clearMessage(msgEl);
          });
        });

        bodyEl.querySelectorAll(".fcb-toggle-active").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var id = btn.getAttribute("data-id");
            var rec = usersById[id];
            FCB.ajax("ADMIN_TOGGLE_USER_ACTIVE", { user_id: id, is_active: rec.is_active === "Y" ? "N" : "Y" })
              .then(refreshList)
              .catch(function (err) {
                FCB.showError(msgEl, err);
              });
          });
        });

        // Refresh the password-reset user picker's option list too, since
        // it's built from the same user set.
        if (pwUserDropdown) {
          pwUserDropdown.setOptions(
            rows.map(function (u) {
              return { id: u.user_id, label: u.username };
            })
          );
        }
      })
      .catch(function (err) {
        FCB.showError(msgEl, err);
      });
  }

  saveBtn.addEventListener("click", function () {
    FCB.clearMessage(msgEl);
    var payload = {
      user_id: editingId,
      full_name: fullNameEl.value,
      email: emailEl.value,
      is_admin: isAdminEl.value,
    };
    if (editingId === null) {
      payload.username = usernameEl.value;
      payload.password = passwordEl.value;
      if (!payload.username || !payload.password) {
        FCB.showError(msgEl, "Username and password are required.");
        return;
      }
    }

    FCB.ajax("ADMIN_SAVE_USER", payload)
      .then(function () {
        FCB.showSuccess(msgEl, "Saved.");
        resetForm();
        refreshList();
      })
      .catch(function (err) {
        FCB.showError(msgEl, err);
      });
  });

  cancelBtn.addEventListener("click", function () {
    resetForm();
    FCB.clearMessage(msgEl);
  });

  pwUserDropdown = FCB.dropdown.create(pwUserMount, {
    options: [],
    placeholder: "Select user",
  });

  pwSaveBtn.addEventListener("click", function () {
    FCB.clearMessage(pwMsgEl);
    var userId = pwUserDropdown.getValue();
    var newPassword = newPasswordEl.value;
    if (!userId || !newPassword) {
      FCB.showError(pwMsgEl, "Select a user and enter a new password.");
      return;
    }
    FCB.ajax("ADMIN_SET_PASSWORD", { user_id: userId, new_password: newPassword })
      .then(function () {
        FCB.showSuccess(pwMsgEl, "Password updated.");
        newPasswordEl.value = "";
        pwUserDropdown.clear();
      })
      .catch(function (err) {
        FCB.showError(pwMsgEl, err);
      });
  });

  resetForm();
  refreshList();
}
