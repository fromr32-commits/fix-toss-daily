(() => {
  "use strict";

  const cfg = window.FIX_TOSS_CONFIG || {};
  const url = cfg.SUPABASE_URL;
  const key = cfg.SUPABASE_PUBLISHABLE_KEY;
  const $ = (id) => document.getElementById(id);

  let client = null;
  let editingId = null;
  let access = { signedIn: false, admin: false, member: false };

  if (window.supabase && url && key && !key.includes("PASTE_")) {
    client = window.supabase.createClient(url, key);
  }

  function msg(id, text) {
    const el = $(id);
    if (el) el.textContent = text;
  }

  function esc(value) {
    return String(value ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }[c])
    );
  }

  function localDate() {
    const d = new Date();
    const offset = d.getTimezoneOffset();
    return new Date(d.getTime() - offset * 60000).toISOString().slice(0, 10);
  }

  function showTab(name) {
    document.querySelectorAll(".view").forEach((view) => {
      view.classList.toggle("hidden", view.id !== name);
    });
    document.querySelectorAll("[data-tab]").forEach((button) => {
      button.classList.toggle("active", button.dataset.tab === name);
    });
    if (["home", "toss", "results"].includes(name)) loadTosses();
  }

  document.querySelectorAll("[data-tab]").forEach((button) => {
    button.addEventListener("click", () => showTab(button.dataset.tab));
  });

  function card(t, locked) {
    const result = String(t.result || "pending").toUpperCase();
    const matchNo = String(t.match_no || 1).padStart(2, "0");
    const prediction = locked
      ? '<p><b>Prediction: ðŸ”’ MEMBERS ONLY</b></p><p class="muted">Subscribe to unlock prediction and odds.</p>'
      : `<p>Prediction: <b>${esc( t.prediction || "Awaiting admin update" )}</b></p> <strong style="color:#e5c46f;font-size:24px">${Number( t.odds || 1.95 ).toFixed(2)}</strong>`;
    return `<article class="card"> <div class="tag">MATCH ${matchNo} Â· ${esc(t.match_date || "")}</div> <div class="teams"><span>${esc( t.team_a || "Team A" )}</span><span>VS</span><span>${esc(t.team_b || "Team B")}</span></div> <hr>${prediction} <p class="muted">Result: ${esc(result)}</p> </article>`;
  }

  async function loadTosses() {
    if (!client) {
      if ($("todayCards"))
        $("todayCards").innerHTML =
          '<div class="panel">Supabase connection missing. Please check config.js.</div>';
      return;
    }

    const fullAccess = access.admin || access.member;
    const table = fullAccess ? "tosses" : "public_tosses";
    const columns = fullAccess
      ? "*"
      : "id,match_date,match_no,team_a,team_b,result,published,created_at";

    const { data, error } = await client
      .from(table)
      .select(columns)
      .eq("published", true)
      .order("match_date", { ascending: false })
      .order("match_no", { ascending: true })
      .limit(50);

    if (error) {
      const errorHtml = `<div class="panel">Could not load updates: ${esc( error.message )}</div>`;
      if ($("todayCards")) $("todayCards").innerHTML = errorHtml;
      if ($("allCards")) $("allCards").innerHTML = errorHtml;
      if ($("resultCards")) $("resultCards").innerHTML = errorHtml;
      return;
    }

    const rows = data || [];
    const today = localDate();
    const todays = rows.filter((item) => item.match_date === today);
    const locked = !fullAccess;

    if ($("todayCards")) {
      $("todayCards").innerHTML = todays.length
        ? todays.map((item) => card(item, locked)).join("")
        : '<div class="panel muted">No toss updates published for today yet.</div>';
    }
    if ($("allCards")) {
      $("allCards").innerHTML = rows.length
        ? rows.map((item) => card(item, locked)).join("")
        : '<div class="panel muted">No published toss updates yet.</div>';
    }

    const results = rows.filter(
      (item) =>
        String(item.result).toLowerCase() === "win" ||
        String(item.result).toLowerCase() === "loss"
    );
    if ($("resultCards")) {
      $("resultCards").innerHTML = results.length
        ? results.map((item) => card(item, locked)).join("")
        : '<div class="panel muted">No results published yet.</div>';
    }
  }

  function addAccountControls() {
    const accountView = $("account");
    if (!accountView || $("signupBtn")) return;

    const loginButton = $("loginBtn");
    if (loginButton) {
      const signupButton = document.createElement("button");
      signupButton.id = "signupBtn";
      signupButton.className = "secondary";
      signupButton.type = "button";
      signupButton.textContent = "Create Customer Account";
      loginButton.insertAdjacentElement("afterend", signupButton);
      signupButton.addEventListener("click", signUp);
    }

    const loginMsg = $("loginMsg");
    if (loginMsg) {
      const status = document.createElement("p");
      status.id = "accountStatus";
      status.className = "muted";
      loginMsg.insertAdjacentElement("afterend", status);
    }

    const adminPanel = $("adminPanel");
    if (adminPanel && !$("activatePanel")) {
      const panel = document.createElement("div");
      panel.id = "activatePanel";
      panel.className = "panel";
      panel.innerHTML = ` <h3>Activate Customer Membership</h3> <label>Customer email <input id="activateEmail" type="email" placeholder="Customer signup email"> </label> <label>Membership days <input id="activateDays" type="number" min="1" value="30"> </label> <button id="activateBtn" class="gold" type="button">Activate 30-Day Membership</button> <p id="activateMsg" class="muted"></p>`;
      adminPanel.appendChild(panel);
      $("activateBtn").addEventListener("click", activateMembership);
    }
  }

  async function signUp() {
    if (!client)
      return msg("loginMsg", "Supabase connection missing. Check config.js.");
    const email = $("email")?.value.trim();
    const password = $("password")?.value;
    if (!email || !password)
      return msg("loginMsg", "Enter your email and password first.");
    if (password.length < 6)
      return msg("loginMsg", "Password must be at least 6 characters.");

    const { data, error } = await client.auth.signUp({ email, password });
    if (error) return msg("loginMsg", error.message);

    if (data.session) {
      msg(
        "loginMsg",
        "Account created. You are signed in. Contact admin on WhatsApp after payment."
      );
      await refreshAccess();
    } else {
      msg(
        "loginMsg",
        "Account created. Check your email to confirm, then log in. After payment, contact admin."
      );
    }
  }

  async function refreshAccess() {
    if (!client) return;
    const { data: sessionData } = await client.auth.getSession();
    const session = sessionData?.session;
    access = { signedIn: !!session, admin: false, member: false };

    if (!session) {
      $("adminPanel")?.classList.add("hidden");
      if ($("accountStatus"))
        $("accountStatus").textContent =
          "You are browsing as a free visitor. Predictions and odds are locked.";
      await loadTosses();
      return;
    }

    const { data: adminResult, error: adminError } = await client.rpc(
      "is_fix_toss_admin"
    );
    if (!adminError) access.admin = adminResult === true;

    if (!access.admin) {
      const { data: memberResult, error: memberError } = await client.rpc(
        "has_active_fix_toss_subscription"
      );
      if (!memberError) access.member = memberResult === true;
    }

    if (access.admin) {
      $("adminPanel")?.classList.remove("hidden");
      if ($("accountStatus"))
        $("accountStatus").textContent = "Admin account: full access enabled.";
      await renderAdminList();
    } else {
      $("adminPanel")?.classList.add("hidden");
      if ($("accountStatus")) {
        $("accountStatus").textContent = access.member
          ? "Membership active: full predictions and odds unlocked."
          : "Account signed in, but membership is not active yet. Subscribe for $20 / 30 days and contact admin.";
      }
    }
    await loadTosses();
  }

  async function login() {
    if (!client)
      return msg("loginMsg", "Supabase connection missing. Check config.js.");
    const email = $("email")?.value.trim();
    const password = $("password")?.value;
    if (!email || !password)
      return msg("loginMsg", "Enter email and password.");

    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) return msg("loginMsg", error.message);

    msg("loginMsg", "Login successful.");
    await refreshAccess();
  }

  async function logout() {
    if (!client) return;
    const { error } = await client.auth.signOut();
    if (error) return msg("loginMsg", error.message);
    access = { signedIn: false, admin: false, member: false };
    $("adminPanel")?.classList.add("hidden");
    msg("loginMsg", "Logged out.");
    await refreshAccess();
  }

  async function renderAdminList() {
    if (!client || !access.admin || !$("adminList")) return;
    const { data, error } = await client
      .from("tosses")
      .select("*")
      .order("match_date", { ascending: false })
      .limit(20);

    if (error) {
      $("adminList").innerHTML = `<p class="muted">${esc(error.message)}</p>`;
      return;
    }

    $("adminList").innerHTML = (data || [])
      .map(
        (t) => ` <div class="panel"> <b>${esc(t.team_a)} vs ${esc(t.team_b)}</b> <p class="muted">${esc(t.match_date)} Â· ${esc(t.result)}</p> <button class="secondary" type="button" data-edit="${esc( t.id )}">Edit</button> </div>`
      )
      .join("");

    document.querySelectorAll("[data-edit]").forEach((button) => {
      button.addEventListener("click", () => {
        const item = (data || []).find(
          (t) => String(t.id) === button.dataset.edit
        );
        editToss(item);
      });
    });
  }

  function editToss(t) {
    if (!t) return;
    editingId = t.id;
    [
      "match_date",
      "match_no",
      "team_a",
      "team_b",
      "prediction",
      "odds",
      "result",
      "published",
    ].forEach((name) => {
      const input = $(name);
      if (!input) return;
      if (input.type === "checkbox") input.checked = !!t[name];
      else input.value = t[name] ?? "";
    });
    msg("adminMsg", "Editing selected toss.");
  }

  async function saveToss() {
    if (!client || !access.admin)
      return msg("adminMsg", "Admin login required.");
    const payload = {
      match_date: $("match_date")?.value,
      match_no: Number($("match_no")?.value || 1),
      team_a: $("team_a")?.value.trim(),
      team_b: $("team_b")?.value.trim(),
      prediction: $("prediction")?.value.trim(),
      odds: Number($("odds")?.value || 1.95),
      result: $("result")?.value || "pending",
      published: !!$("published")?.checked,
    };

    if (!payload.match_date || !payload.team_a || !payload.team_b) {
      return msg("adminMsg", "Please enter date and both team names.");
    }
    if (!Number.isFinite(payload.odds) || payload.odds <= 0) {
      return msg("adminMsg", "Please enter valid odds.");
    }

    const query = editingId
      ? client.from("tosses").update(payload).eq("id", editingId)
      : client.from("tosses").insert(payload);
    const { error } = await query;

    if (error) return msg("adminMsg", error.message);
    editingId = null;
    msg("adminMsg", "Toss saved successfully.");
    await loadTosses();
    await renderAdminList();
  }

  async function activateMembership() {
    if (!client || !access.admin)
      return msg("activateMsg", "Admin login required.");
    const email = $("activateEmail")?.value.trim();
    const days = Number($("activateDays")?.value || 30);
    if (!email) return msg("activateMsg", "Enter the customer's signup email.");
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      return msg("activateMsg", "Enter membership days from 1 to 365.");
    }

    const { data, error } = await client.rpc(
      "admin_activate_subscription_by_email",
      {
        p_email: email,
        p_days: days,
        p_payment_method: "WhatsApp",
      }
    );
    if (error) return msg("activateMsg", error.message);
    msg("activateMsg", data || `Membership activated for ${days} days.`);
  }

  function init() {
    addAccountControls();

    $("loginBtn")?.addEventListener("click", login);
    $("saveToss")?.addEventListener("click", saveToss);
    $("logoutBtn")?.addEventListener("click", logout);

    if ($("match_date")) $("match_date").value = localDate();

    if (!client) {
      msg("loginMsg", "Supabase connection missing. Check config.js.");
      if ($("todayCards"))
        $("todayCards").innerHTML =
          '<div class="panel">Supabase connection missing. Check config.js.</div>';
      return;
    }

    client.auth.onAuthStateChange(() => {
      // Defer refresh to avoid running Supabase calls inside the auth callback.
      setTimeout(() => refreshAccess(), 0);
    });

    refreshAccess();
    showTab("home");
  }

  init();
})();