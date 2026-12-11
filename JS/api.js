// ─────────────────────────────────────────
//  api.js  –  Librario shared JS utilities
// ─────────────────────────────────────────
const BASE = (window.LIBRARIO_API_BASE_URL || "http://localhost:8080").replace(/\/$/, "");

// ── Storage helpers ───────────────────────
function getUser()  { return JSON.parse(localStorage.getItem("user") || "{}"); }
function getToken() { return getUser().token || null; }

function authHeaders() {
  const t = getUser().token;
  const h = { "Content-Type": "application/json" };
  if (t) h["Authorization"] = "Bearer " + t;
  return h;
}

// ── Core fetch wrapper ────────────────────
async function api(path, opts = {}) {
  const res = await fetch(BASE + path, {
    ...opts,
    headers: { ...authHeaders(), ...(opts.headers || {}) }
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || err.message || res.statusText);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

function apiGet(path)         { return api(path); }
function apiPost(path, body)  { return api(path, { method:"POST",  body: JSON.stringify(body) }); }
function apiPut(path, body)   { return api(path, { method:"PUT",   body: JSON.stringify(body || {}) }); }
function apiDelete(path)      { return api(path, { method:"DELETE" }); }

// ── Auth guards ───────────────────────────
function requireAuth() {
  if (!getToken()) { window.location.href = "index.html"; return false; }
  injectSidebarUser(); initNotificationBell(); initGlobalSearch();
  applyDarkModeMemory(); initChatbot(); return true;
}
function requireAdmin() {
  if (!getToken()) { window.location.href = "index.html"; return false; }
  if (!isAdmin())  { window.location.href = "books.html"; return false; }
  injectSidebarUser(); initNotificationBell(); initGlobalSearch();
  applyDarkModeMemory(); initChatbot(); return true;
}
function requireLibrarian() {
  if (!getToken())    { window.location.href = "index.html"; return false; }
  if (!isLibrarian()) { window.location.href = "books.html"; return false; }
  injectSidebarUser(); initNotificationBell(); initGlobalSearch();
  applyDarkModeMemory(); initChatbot(); return true;
}
function requireMember() {
  if (!getToken()) { window.location.href = "index.html"; return false; }
  if (!isMember()) { window.location.href = "dashboard.html"; return false; }
  injectSidebarUser(); initNotificationBell(); initGlobalSearch();
  applyDarkModeMemory(); initChatbot(); return true;
}

function isAdmin()     { return getUser().role === "ADMIN"; }
function isLibrarian() { const r = getUser().role; return r === "LIBRARIAN" || r === "ADMIN"; }
function isMember()    { return getUser().role === "MEMBER"; }

function logout() {
  localStorage.removeItem("user");
  window.location.href = "index.html";
}

// ── Sidebar: inject logged-in user block ──
function injectSidebarUser() {
  const user = getUser();
  if (!user.name) return;
  const roleClass = { ADMIN:"role-admin", LIBRARIAN:"role-librarian", MEMBER:"role-member" }[user.role] || "role-member";
  const html = `
    <div class="sidebar-user">
      <div class="sidebar-user-avatar">${user.name.charAt(0).toUpperCase()}</div>
      <div class="sidebar-user-info">
        <div class="sidebar-user-name">${user.name}</div>
        <span class="sidebar-user-role-badge ${roleClass}">${user.role}</span>
      </div>
      <div class="sidebar-user-logout" onclick="logout()" title="Logout">&#8594;</div>
    </div>`;
  const footer = document.querySelector(".sidebar-footer");
  if (footer && !document.querySelector(".sidebar-user")) footer.insertAdjacentHTML("afterbegin", html);
  if (isAdmin())     document.querySelectorAll(".admin-only").forEach(el => el.style.display = "flex");
  if (isLibrarian()) document.querySelectorAll(".librarian-only").forEach(el => el.style.display = "flex");
  if (isMember())    document.querySelectorAll(".member-only").forEach(el => el.style.display = "flex");
}

// ── Dark mode memory ──────────────────────
function applyDarkModeMemory() {
  const saved = localStorage.getItem("librario_theme");
  if (saved === "light") {
    document.body.classList.add("light-mode");
    const pill = document.getElementById("togglePill");
    const icon = document.querySelector(".dark-mode-row .nav-icon");
    if (pill) pill.classList.add("on");
    if (icon) icon.textContent = "☀️";
  }
  const toggle = document.getElementById("darkModeToggle");
  if (toggle && !toggle.dataset.memoryHooked) {
    toggle.dataset.memoryHooked = "1";
    toggle.addEventListener("click", function() {
      const isLight = document.body.classList.contains("light-mode");
      localStorage.setItem("librario_theme", isLight ? "dark" : "light");
    });
  }
}

// ── Date badge ────────────────────────────
function setDateBadge() {
  const el = document.getElementById("currentDate");
  if (!el) return;
  el.textContent = new Date().toLocaleDateString("en-IN",
    { weekday:"short", day:"2-digit", month:"short", year:"numeric" });
}

// ── Greeting ─────────────────────────────
function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

// ── Formatters ────────────────────────────
function timeAgo(ts) {
  if (!ts) return "—";
  const diff = Math.floor((Date.now() - new Date(ts)) / 1000);
  if (diff < 60)    return diff + "s ago";
  if (diff < 3600)  return Math.floor(diff / 60) + "m ago";
  if (diff < 86400) return Math.floor(diff / 3600) + "h ago";
  return Math.floor(diff / 86400) + "d ago";
}
function formatDate(dt) {
  if (!dt) return "—";
  return new Date(dt).toLocaleDateString("en-IN",
    { day:"2-digit", month:"short", year:"numeric" });
}

// ── Toast ─────────────────────────────────
function showToast(msg, type = "success") {
  let t = document.getElementById("_toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "_toast";
    t.style.cssText = `position:fixed;bottom:24px;right:24px;padding:12px 20px;
      border-radius:10px;font-family:'DM Sans',sans-serif;font-size:.88rem;
      z-index:9999;transition:opacity .3s;max-width:320px;pointer-events:none`;
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.style.background = type==="error" ? "#c0392b" : type==="warn" ? "#d4851a" : "#1e7e50";
  t.style.color = "#fff";
  t.style.opacity = "1";
  clearTimeout(t._tid);
  t._tid = setTimeout(() => t.style.opacity = "0", 3500);
}

// ── Notifications bell ────────────────────
// Bell navigates to notifications.html full page
function initNotificationBell() {
  const user = getUser();
  if (!user.token) return;

  // ── Guard: only inject once ──
  if (document.getElementById('notifBell')) return;
  if (document.getElementById('notifBellWrap')) return;

  const bellHtml = `
    <div class="notif-bell" id="notifBell"
      onclick="window.location.href='notifications.html'"
      style="cursor:pointer">
      <span style="font-size:1.1rem">🔔</span>
      <span style="font-size:.88rem;flex:1">Notifications</span>
      <span class="notif-badge" id="notifBadge" style="display:none">0</span>
    </div>`;

  const footer = document.querySelector('.sidebar-footer');
  if (footer) {
    const bellWrap = document.createElement('div');
    bellWrap.id = 'notifBellWrap';
    bellWrap.style.cssText = 'position:relative';
    bellWrap.innerHTML = bellHtml;
    footer.insertAdjacentElement('beforebegin', bellWrap);
  }

  loadNotifications();
  setInterval(loadNotifications, 30000);
}

async function loadNotifications() {
  try {
    const data  = await apiGet('/api/notifications/unread/count');
    const count = data?.count || 0;
    const badge = document.getElementById('notifBadge');
    if (badge) {
      badge.textContent   = count > 9 ? '9+' : count;
      badge.style.display = count > 0 ? 'flex' : 'none';
    }
  } catch(e) {}
}

// ── Global Search Bar ─────────────────────
function initGlobalSearch() {
  if (document.getElementById('globalSearchWrap')) return;
  const searchHtml = `
    <div id="globalSearchWrap" style="position:relative;flex:1;max-width:380px">
      <div style="position:relative">
        <span style="position:absolute;left:12px;top:50%;transform:translateY(-50%);font-size:.9rem;pointer-events:none">🔍</span>
        <input type="text" id="globalSearchInput" placeholder="Search books by title, author, genre…"
          autocomplete="off"
          style="width:100%;padding:.55rem .9rem .55rem 2.2rem;background:var(--surface2);color:var(--text);
            border:1px solid var(--border);border-radius:20px;font-family:'DM Sans',sans-serif;font-size:.85rem;
            outline:none;transition:border-color .2s,box-shadow .2s"
          oninput="onGlobalSearch(this.value)"
          onfocus="this.style.borderColor='var(--purple)';this.style.boxShadow='0 0 0 3px rgba(91,79,207,0.15)'"
          onblur="setTimeout(()=>{closeGlobalSearch()},200);this.style.borderColor='var(--border)';this.style.boxShadow='none'">
      </div>
      <div id="globalSearchResults" style="display:none;position:absolute;top:calc(100% + 6px);left:0;right:0;
        background:var(--surface);border:1px solid rgba(91,79,207,0.25);border-radius:var(--radius);
        box-shadow:0 8px 32px rgba(0,0,0,0.5);z-index:300;max-height:340px;overflow-y:auto"></div>
    </div>`;
  const header = document.querySelector('.header');
  if (!header) return;
  const headerRight = header.querySelector('.header-right');
  if (headerRight) headerRight.insertAdjacentHTML('beforebegin', searchHtml);
  else header.insertAdjacentHTML('beforeend', searchHtml);
}

let _searchTimer = null;
let _allBooks    = [];

async function onGlobalSearch(val) {
  clearTimeout(_searchTimer);
  const results = document.getElementById('globalSearchResults');
  if (!results) return;
  if (!val.trim()) { results.style.display = 'none'; return; }
  results.style.display = 'block';
  results.innerHTML = `<div style="padding:.75rem 1rem;font-size:.82rem;color:var(--muted)">Searching…</div>`;
  _searchTimer = setTimeout(async () => {
    try {
      if (!_allBooks.length) _allBooks = await apiGet('/api/books');
      const q = val.toLowerCase();
      const found = _allBooks.filter(b =>
        (b.title||'').toLowerCase().includes(q) || (b.author||'').toLowerCase().includes(q) ||
        (b.genre||'').toLowerCase().includes(q) || (b.category||'').toLowerCase().includes(q)
      ).slice(0, 8);
      if (!found.length) {
        results.innerHTML = `<div style="padding:.75rem 1rem;font-size:.82rem;color:var(--muted);text-align:center">No books found for "${val}"</div>`;
        return;
      }
      results.innerHTML = found.map(b => {
        const avail = b.availableCopies > 0;
        return `<div onclick="goToBook(${b.id})"
          style="display:flex;align-items:center;gap:.75rem;padding:.65rem 1rem;cursor:pointer;
          border-bottom:1px solid rgba(255,255,255,0.03);transition:background .15s"
          onmouseover="this.style.background='var(--purple-dim)'"
          onmouseout="this.style.background='transparent'">
          <div style="width:32px;height:42px;background:var(--surface2);border-radius:4px;
            display:flex;align-items:center;justify-content:center;font-size:1.1rem;flex-shrink:0">📖</div>
          <div style="flex:1;min-width:0">
            <div style="font-size:.87rem;font-weight:600;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${b.title}</div>
            <div style="font-size:.75rem;color:var(--muted);margin-top:1px">${b.author || '—'}</div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:3px;flex-shrink:0">
            <span class="badge ${avail ? 'badge-green' : 'badge-red'}" style="font-size:.65rem">${avail ? 'Available' : 'Borrowed'}</span>
            <span style="font-size:.7rem;color:var(--muted)">${b.availableCopies}/${b.totalCopies}</span>
          </div>
        </div>`;
      }).join('');
      results.innerHTML += `<div onclick="window.location.href='books.html'"
        style="padding:.6rem 1rem;font-size:.78rem;color:var(--purple-pale);text-align:center;cursor:pointer;border-top:1px solid var(--border)"
        onmouseover="this.style.background='var(--purple-dim)'" onmouseout="this.style.background='transparent'">
        View all results in Books →</div>`;
    } catch(e) {
      results.innerHTML = `<div style="padding:.75rem 1rem;font-size:.82rem;color:var(--danger)">Search failed. Is the server running?</div>`;
    }
  }, 300);
}

function goToBook(id) { closeGlobalSearch(); window.location.href = `books.html?highlight=${id}`; }
function closeGlobalSearch() {
  const results = document.getElementById('globalSearchResults');
  if (results) results.style.display = 'none';
}

// ═══════════════════════════════════════════════════════════════
//  CHATBOT  –  Role-aware, live API data, 20-question limit
// ═══════════════════════════════════════════════════════════════

const CHAT_LIMIT = 20;

function getChatUsage() {
  const user  = getUser();
  const key   = `chatUsage_${user.id || user.email || 'guest'}`;
  const saved = JSON.parse(localStorage.getItem(key) || '{}');
  const now   = Date.now();
  if (!saved.date || (now - saved.date) >= 24 * 60 * 60 * 1000) {
    return { count: 0, date: now };
  }
  return saved;
}

function incrementChatUsage() {
  const user  = getUser();
  const key   = `chatUsage_${user.id || user.email || 'guest'}`;
  const usage = getChatUsage();
  usage.count += 1;
  localStorage.setItem(key, JSON.stringify(usage));
  return usage.count;
}

function getRemainingQuestions() {
  if (!isMember()) return Infinity;
  return Math.max(0, CHAT_LIMIT - getChatUsage().count);
}

function getResetTimeString() {
  const usage     = getChatUsage();
  const resetTime = new Date(usage.date + 24 * 60 * 60 * 1000);
  return resetTime.toLocaleTimeString("en-IN", { hour: '2-digit', minute: '2-digit', hour12: true });
}

// ── Init chatbot UI ───────────────────────
function initChatbot() {
  if (document.getElementById('chatbotBtn')) return;

  const html = `
    <div id="chatbotBtn" onclick="toggleChatbot()" title="Ask Librario Assistant"
      style="position:fixed;bottom:2rem;right:2rem;width:52px;height:52px;border-radius:50%;
      background:var(--purple);color:#fff;display:flex;align-items:center;justify-content:center;
      cursor:pointer;z-index:998;box-shadow:0 4px 20px rgba(91,79,207,0.5);font-size:1.4rem;
      transition:transform .2s;border:none"
      onmouseover="this.style.transform='scale(1.1)'"
      onmouseout="this.style.transform='scale(1)'">💬</div>

    <div id="chatbotBox" style="display:none;position:fixed;bottom:5.5rem;right:2rem;
      width:360px;height:520px;background:var(--surface);border:1px solid rgba(91,79,207,0.3);
      border-radius:16px;box-shadow:0 8px 40px rgba(0,0,0,0.5);z-index:998;
      flex-direction:column;overflow:hidden">

      <div style="padding:1rem 1.25rem;background:var(--purple);display:flex;align-items:center;gap:.75rem;flex-shrink:0">
        <div style="width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,0.2);
          display:flex;align-items:center;justify-content:center;font-size:1.1rem">🤖</div>
        <div style="flex:1">
          <div style="font-weight:600;color:#fff;font-size:.9rem">Librario Assistant</div>
          <div style="font-size:.72rem;color:rgba(255,255,255,0.7)">Ask me anything about the library</div>
        </div>
        <button onclick="toggleChatbot()" style="background:none;border:none;
          color:rgba(255,255,255,0.7);cursor:pointer;font-size:1.1rem;padding:0">✕</button>
      </div>

      <div id="chatMessages" style="flex:1;overflow-y:auto;padding:1rem;display:flex;flex-direction:column;gap:.75rem">
        <div class="chat-msg bot" id="chatWelcomeMsg">
          Hi! I'm your Librario assistant 📚<br><br>
          I can help you with:<br>
          • Borrowing &amp; returning books<br>
          • Membership plans &amp; fines<br>
          • Library policies<br>
          • Navigating the system<br><br>
          How can I help you today?
        </div>
      </div>

      <div id="chatLimitBar" style="display:none;padding:.4rem 1rem;
        background:rgba(91,79,207,0.1);border-top:1px solid var(--border);
        font-size:.75rem;color:var(--muted);text-align:center"></div>

      <div style="padding:.75rem;border-top:1px solid var(--border);display:flex;gap:.5rem;flex-shrink:0;background:var(--surface)">
        <input id="chatInput" placeholder="Ask a question…"
          style="flex:1;padding:.55rem .9rem;background:var(--surface2);color:var(--text);
          border:1px solid var(--border);border-radius:20px;font-family:'DM Sans',sans-serif;
          font-size:.85rem;outline:none;transition:border-color .2s"
          onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();sendChatMessage();}"
          onfocus="this.style.borderColor='var(--purple)'"
          onblur="this.style.borderColor='var(--border)'">
        <button onclick="sendChatMessage()"
          style="width:36px;height:36px;border-radius:50%;background:var(--purple);color:#fff;
          border:none;cursor:pointer;font-size:.9rem;flex-shrink:0;display:flex;
          align-items:center;justify-content:center;transition:opacity .2s"
          onmouseover="this.style.opacity='.85'" onmouseout="this.style.opacity='1'">➤</button>
      </div>
    </div>`;

  document.body.insertAdjacentHTML('beforeend', html);

  const style = document.createElement('style');
  style.textContent = `
    .chat-msg { max-width:85%;padding:.65rem .9rem;border-radius:12px;font-size:.84rem;line-height:1.5; }
    .chat-msg.bot { background:var(--surface2);color:var(--text);border-radius:12px 12px 12px 4px;align-self:flex-start;border:1px solid var(--border); }
    .chat-msg.user { background:var(--purple);color:#fff;border-radius:12px 12px 4px 12px;align-self:flex-end; }
    .chat-msg.typing { background:var(--surface2);color:var(--muted);border-radius:12px 12px 12px 4px;align-self:flex-start;border:1px solid var(--border);font-style:italic;font-size:.82rem; }
    .chat-msg.warning { background:rgba(224,112,112,0.12);color:#e07070;border-radius:12px 12px 12px 4px;align-self:flex-start;border:1px solid rgba(224,112,112,0.3);font-size:.82rem; }
    #chatMessages::-webkit-scrollbar { width:4px; }
    #chatMessages::-webkit-scrollbar-track { background:transparent; }
    #chatMessages::-webkit-scrollbar-thumb { background:var(--border);border-radius:2px; }
  `;
  document.head.appendChild(style);

  const user = getUser();
  if (user.name) {
    const welcome   = document.getElementById('chatWelcomeMsg');
    const firstName = user.name.split(' ')[0];
    if (isAdmin()) {
      welcome.innerHTML = `Hello ${firstName}! 👋<br><br>
I'm your Librario assistant 📚<br><br>
As <b>Admin</b>, ask me about:<br>
- Member counts &amp; stats<br>
- Book statistics<br>
- Active &amp; overdue borrows<br>
- Fine collection stats<br>
- Dashboard summary<br><br>
How can I help you today?`;
    } else if (isLibrarian()) {
      welcome.innerHTML = `Hello ${firstName}! 👋<br><br>
I'm your Librario assistant 📚<br><br>
As <b>Librarian</b>, ask me about:<br>
- Book counts &amp; availability<br>
- Active &amp; overdue borrows<br>
- Member statistics<br>
- New arrivals &amp; genres<br><br>
How can I help you today?`;
    } else {
      const remaining = getRemainingQuestions();
      welcome.innerHTML = `Hello ${firstName}! 👋<br><br>
I'm your Librario assistant 📚<br><br>
As a <b>Member</b>, ask me about:<br>
- Your borrowed books &amp; due dates<br>
- Your fines &amp; payments<br>
- Your membership plan<br>
- How to borrow, return, renew<br><br>
You have <b>${remaining} questions</b> remaining today.`;
      updateLimitBar();
    }
  }
}

function updateLimitBar() {
  if (!isMember()) return;
  const bar       = document.getElementById('chatLimitBar');
  const input     = document.getElementById('chatInput');
  const sendBtn   = document.querySelector('#chatbotBox button[onclick="sendChatMessage()"]');
  const remaining = getRemainingQuestions();
  if (!bar) return;
  if (remaining <= 0) {
    bar.style.display  = 'block';
    bar.style.color    = '#e07070';
    bar.innerHTML      = `⛔ Daily limit reached. Resets at <b>${getResetTimeString()}</b>`;
    if (input)   { input.disabled = true; input.placeholder = 'Limit reached for today…'; input.style.opacity = '.5'; }
    if (sendBtn) { sendBtn.disabled = true; sendBtn.style.opacity = '.4'; }
  } else if (remaining <= 5) {
    bar.style.display  = 'block';
    bar.style.color    = '#d4851a';
    bar.innerHTML      = `⚠️ <b>${remaining}</b> question${remaining === 1 ? '' : 's'} remaining today`;
    if (input)   { input.disabled = false; input.placeholder = 'Ask a question…'; input.style.opacity = '1'; }
    if (sendBtn) { sendBtn.disabled = false; sendBtn.style.opacity = '1'; }
  } else {
    bar.style.display  = 'none';
    if (input)   { input.disabled = false; input.placeholder = 'Ask a question…'; input.style.opacity = '1'; }
    if (sendBtn) { sendBtn.disabled = false; sendBtn.style.opacity = '1'; }
  }
}

let chatbotOpen = false;

function toggleChatbot() {
  chatbotOpen = !chatbotOpen;
  const box = document.getElementById('chatbotBox');
  const btn = document.getElementById('chatbotBtn');
  box.style.display    = chatbotOpen ? 'flex' : 'none';
  btn.textContent      = chatbotOpen ? '✕' : '💬';
  btn.style.background = chatbotOpen ? '#e07070' : 'var(--purple)';
  if (chatbotOpen) {
    updateLimitBar();
    setTimeout(() => document.getElementById('chatInput')?.focus(), 150);
  }
}

async function sendChatMessage() {
  const input = document.getElementById('chatInput');
  const msg   = input?.value?.trim();
  if (!msg) return;
  if (isMember()) {
    const remaining = getRemainingQuestions();
    if (remaining <= 0) {
      appendMessage(`⛔ Your question limit is over for today.<br><br>
Your limit will reset at <b>${getResetTimeString()}</b>.<br><br>
Please come back tomorrow or contact your librarian for help. 🙏`, 'warning');
      return;
    }
    incrementChatUsage();
    updateLimitBar();
  }
  input.value = '';
  appendMessage(msg, 'user');
  const typing = appendMessage('Thinking…', 'typing');
  try {
    const reply = await getSmartReply(msg);
    typing.remove();
    appendMessage(reply, 'bot');
  } catch (e) {
    typing.remove();
    appendMessage('Sorry, something went wrong. Please try again.', 'bot');
  }
}

// ── Smart reply router ────────────────────
async function getSmartReply(msg) {
  const m    = msg.trim().toLowerCase();
  const role = getUser().role || 'MEMBER';

  if (/^(hi|hello|hey|good\s*(morning|afternoon|evening|night))[\s!.]*$/.test(m)) {
    const name = getUser().name?.split(' ')[0] || 'there';
    return `Hello ${name}! 👋<br><br>Try asking me:<br>
- <b>how many books</b><br>
- <b>how many members</b><br>
- <b>how many borrowed</b><br>
- <b>overdue books</b><br>
- <b>my books</b> / <b>my fines</b><br>
- <b>my plan</b> / <b>dashboard summary</b><br><br>
What would you like to know?`;
  }

  if (/^(thank you|thanks|thank u|ok|okay|alright|got it|noted|cool|great|nice)[\s!.]*$/.test(m)) {
    return `You're welcome! 😊<br><br>Feel free to ask if you need anything else.<br>Happy reading! 📚`;
  }

  if (/how many books|total books|book count|number of books|books (are |in |present)/.test(m))
    return await fetchBookStats();
  if (/available books|books available|not borrowed/.test(m))
    return await fetchBookStats('available');
  if (/most borrowed book|popular book|top book/.test(m))
    return await fetchMostBorrowedBooks();
  if (/new arrival|recently added|latest book|new book/.test(m))
    return await fetchNewArrivals();
  if (/genre|category count|books by genre|books by category/.test(m))
    return await fetchBooksByGenre();
  if (/(how many|total).*(borrow|issued|taken|checked out)|borrow(ed)? books count|active borrow/.test(m))
    return await fetchBorrowStats(role);
  if (/overdue|past due|late books/.test(m))
    return await fetchOverdueStats(role);
  if (/how many members|member count|total members|number of members|members (are |present|registered)/.test(m)) {
    if (isAdmin() || isLibrarian()) return await fetchMemberStats();
    return `Member statistics are only visible to Admin and Librarian staff. 🔒`;
  }
  if (/new members|members (this|joined) (month|week)|recently joined/.test(m)) {
    if (isAdmin() || isLibrarian()) return await fetchNewMembersThisMonth();
    return `This information is only available to Admin and Librarian staff. 🔒`;
  }
  if (/(total|all|pending).*(fine|penalty|dues)|fine.*(total|amount|collected|pending)/.test(m)) {
    if (isAdmin() || isLibrarian()) return await fetchFineStats();
    return await fetchMyFines();
  }
  if (/my fine|my penalt|do i have (a )?fine|fines for me/.test(m))
    return await fetchMyFines();
  if (/my plan|my membership|my subscription|which plan|what plan/.test(m))
    return await fetchMyPlan();
  if (/my account|my profile|my status|account status/.test(m))
    return await fetchMyProfile();
  if (/my expiry|membership expiry|when (does|will) my (plan|membership) expire|plan expiry/.test(m))
    return await fetchMyPlan('expiry');
  if (/my books|my borrow|books i (have|borrowed)|what (am i|have i) borrow/.test(m))
    return await fetchMyBorrows();
  if (/my due date|when (do i|should i) return|my return date/.test(m))
    return await fetchMyBorrows('due');
  if (/dashboard|summary|overview|stats|statistics/.test(m))
    return await fetchDashboardSummary(role);

  if (/\bborrow\b|\bissue book\b|\btake book\b|\bget book\b/.test(m)) {
    if (isAdmin() || isLibrarian()) {
      return `To issue a book (Librarian) 📖<br><br>
1. Go to <b>Borrow Management</b><br>
2. Click <b>Issue Book</b><br>
3. Select member and book<br>
4. Confirm the issue<br><br>
Or members can borrow directly from the <b>Books</b> page.`;
    }
    return `To borrow a book 📖<br><br>
1. Go to <b>Books</b> page<br>
2. Find the book you want<br>
3. Click the <b>Borrow</b> button<br>
4. Enter your email and confirm<br><br>
Standard plan: 5 books at a time<br>
Premium plan: 10 books at a time`;
  }
  if (/\breturn\b/.test(m)) {
    return `To return a book 🔄<br><br>
1. Go to <b>Borrow Management</b> page<br>
2. Find your borrowed book<br>
3. Click <b>Return</b> button<br><br>
⚠️ Return on time to avoid ₹5/day fines!`;
  }
  if (/\brenew\b|\bextend\b/.test(m)) {
    return `To renew a book ♻️<br><br>
1. Go to <b>Borrow Management</b> page<br>
2. Find your borrowed book<br>
3. Click the <b>Renew</b> button<br><br>
Renewal extends your due date by 14 days.<br>
Not available if someone else has reserved it.`;
  }
  if (/\bfine\b|\bpenalty\b|\blate fee\b/.test(m)) {
    return `About fines 💰<br><br>
Fine rate: <b>₹5 per day</b> after due date<br><br>
To pay a fine:<br>
1. Go to <b>Borrow Management</b><br>
2. Click <b>Pay Fine</b> on the overdue book<br><br>
Ask me <b>my fines</b> to see your current amount.`;
  }
  if (/\bplan\b|\bmembership\b|\bsubscription\b|\bupgrade\b|\bpremium\b|\bstandard\b/.test(m)) {
    return `Membership Plans ⭐<br><br>
<b>Standard — ₹199/month</b><br>
- 5 books at a time<br>
- 30-day borrow period<br>
- Email notifications<br><br>
<b>Premium — ₹399/month</b><br>
- 10 books at a time<br>
- 60-day borrow period<br>
- Unlimited reservations<br>
- Fine waiver (1/year)<br><br>
Upgrade from <b>Subscription Plans</b> page.`;
  }
  if (/\bdue date\b|\bdeadline\b|\bexpiry\b/.test(m)) {
    return `Due dates 📅<br><br>
- Standard plan: <b>30 days</b> from borrow date<br>
- Premium plan: <b>60 days</b> from borrow date<br><br>
Email reminder sent <b>2 days before</b> due date.<br><br>
Ask me <b>my books</b> to see your specific due dates.`;
  }
  if (/\bsearch\b|\bfind book\b|\blook for\b|\blocate\b/.test(m)) {
    return `Finding books 🔍<br><br>
Use the <b>search bar</b> at the top of any page:<br>
- Search by Title, Author, Genre, Category<br><br>
Or go to <b>Books</b> page and use category filters.`;
  }
  if (/\bpassword\b|\bforgot\b|\breset\b|\blogin problem\b/.test(m)) {
    return `Password reset 🔐<br><br>
1. Go to the <b>Login</b> page<br>
2. Click <b>Forgot?</b> link<br>
3. Enter your email address<br>
4. Check your email for reset token<br>
5. Enter token and new password<br><br>
Token expires in <b>1 hour</b>.`;
  }
  if (/\bregister\b|\bsign up\b|\bcreate account\b|\bnew account\b|\bjoin\b/.test(m)) {
    return `Creating an account 👤<br><br>
1. Click <b>Create one</b> on the login page<br>
2. Fill in your name, email, password<br>
3. Select <b>Member</b> as your role<br>
4. Wait for admin approval<br><br>
After approval you can start borrowing books!`;
  }
  if (/\bnotification\b|\balert\b|\breminder\b/.test(m)) {
    return `Notifications 🔔<br><br>
You will receive notifications for:<br>
- Book due date reminders (2 days before)<br>
- Overdue book alerts<br>
- Fine updates<br><br>
Click the <b>bell icon</b> in the sidebar to view all notifications.`;
  }
  if (/\blimit\b|\bmaximum\b|\bhow many can i\b/.test(m)) {
    return `Book limits 📚<br><br>
<b>Standard plan:</b> 5 books at a time<br>
<b>Premium plan:</b> 10 books at a time<br><br>
Upgrade from the <b>Subscription Plans</b> page.`;
  }
  if (/\bdamage\b|\bbroken\b|\btorn\b/.test(m)) {
    return `Damaged books 🔧<br><br>
1. Return it to the library counter<br>
2. Inform the librarian<br>
3. A damage report will be filed<br><br>
Note: You may be charged for the cost of the book if severely damaged.`;
  }
  if (/\breservation\b|\breserve\b|\bhold\b/.test(m)) {
    return `Reserving books 📌<br><br>
- <b>Standard plan:</b> Limited reservations<br>
- <b>Premium plan:</b> Unlimited reservations<br><br>
To reserve: Go to <b>Books</b> page → find book → click <b>Reserve</b>.`;
  }
  if (/\bcontact\b|\bsupport\b|\bspeak to\b|\btalk to\b/.test(m)) {
    return `Need help? 🙋<br><br>
Contact your library admin for:<br>
- Account issues<br>
- Book requests<br>
- Plan upgrades<br>
- General support<br><br>
Check the sidebar for self-service options.`;
  }
  if (/what can you|what do you|^help$|^\?$/.test(m))
    return buildHelpMessage(role);

  return buildHelpMessage(role, true);
}

// ── Live data fetchers ────────────────────

async function fetchBookStats(mode) {
  try {
    const books           = await apiGet('/api/books');
    const total           = books.length;
    const available       = books.filter(b => b.availableCopies > 0).length;
    const borrowed        = books.filter(b => b.availableCopies === 0).length;
    const totalCopies     = books.reduce((s, b) => s + (b.totalCopies     || 0), 0);
    const availableCopies = books.reduce((s, b) => s + (b.availableCopies || 0), 0);
    if (mode === 'available') {
      return `Available books right now 📗<br><br>
<b>${available}</b> title(s) have at least one copy available<br>
<b>${borrowed}</b> title(s) are fully borrowed out<br><br>
Total available copies: <b>${availableCopies}</b> / ${totalCopies}<br><br>
Go to <b>Books</b> page → filter by <b>Available</b>.`;
    }
    return `Library book statistics 📚<br><br>
Total book titles: <b>${total}</b><br>
Total physical copies: <b>${totalCopies}</b><br>
Available copies: <b>${availableCopies}</b><br>
Borrowed copies: <b>${totalCopies - availableCopies}</b><br><br>
Titles with copies available: <b>${available}</b><br>
Titles fully borrowed out: <b>${borrowed}</b>`;
  } catch (e) {
    return `Couldn't fetch book data. Is the server running? 🔴`;
  }
}

async function fetchMostBorrowedBooks() {
  try {
    const borrows = await apiGet('/api/borrows');
    const counts  = {};
    borrows.forEach(b => {
      const title = b.bookTitle || b.book?.title || 'Unknown';
      counts[title] = (counts[title] || 0) + 1;
    });
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
    if (!sorted.length) return `No borrow records found yet. 📚`;
    const list = sorted.map(([title, count], i) =>
      `${i + 1}. <b>${title}</b> — ${count} time${count > 1 ? 's' : ''}`
    ).join('<br>');
    return `Most borrowed books 🏆<br><br>${list}`;
  } catch (e) {
    return `Couldn't fetch borrow data. Please check the server. 🔴`;
  }
}

async function fetchNewArrivals() {
  try {
    const books  = await apiGet('/api/books');
    const sorted = books
      .filter(b => b.createdAt || b.addedDate)
      .sort((a, b) => new Date(b.createdAt || b.addedDate) - new Date(a.createdAt || a.addedDate))
      .slice(0, 5);
    if (!sorted.length) return `No recent arrival data available. 📚`;
    const list = sorted.map(b =>
      `• <b>${b.title}</b> by ${b.author || '—'} <span style="color:var(--muted);font-size:.78rem">(${formatDate(b.createdAt || b.addedDate)})</span>`
    ).join('<br>');
    return `New arrivals 🆕<br><br>${list}<br><br>Go to <b>Books</b> page to browse all books.`;
  } catch (e) {
    return `Couldn't fetch new arrivals. Please check the server. 🔴`;
  }
}

async function fetchBooksByGenre() {
  try {
    const books  = await apiGet('/api/books');
    const genres = {};
    books.forEach(b => {
      const g = b.genre || b.category || 'Uncategorised';
      genres[g] = (genres[g] || 0) + 1;
    });
    const sorted = Object.entries(genres).sort((a, b) => b[1] - a[1]);
    const list   = sorted.map(([genre, count]) =>
      `• <b>${genre}</b> — ${count} book${count > 1 ? 's' : ''}`
    ).join('<br>');
    return `Books by genre 📂<br><br>${list}`;
  } catch (e) {
    return `Couldn't fetch genre data. Please check the server. 🔴`;
  }
}

async function fetchBorrowStats(role) {
  try {
    const borrows  = (role === 'ADMIN' || role === 'LIBRARIAN')
      ? await apiGet('/api/borrows') : await apiGet('/api/borrows/my');
    const active   = borrows.filter(b => !b.returnDate && b.status !== 'RETURNED').length;
    const returned = borrows.filter(b =>  b.returnDate || b.status === 'RETURNED').length;
    const overdue  = borrows.filter(b => {
      if (b.returnDate || b.status === 'RETURNED') return false;
      return b.dueDate && new Date(b.dueDate) < new Date();
    }).length;
    if (role === 'MEMBER') {
      return `Your borrow statistics 📖<br><br>
Currently borrowed: <b>${active}</b> book(s)<br>
Overdue: <b>${overdue}</b> book(s)<br>
Previously returned: <b>${returned}</b> book(s)<br><br>
${overdue > 0 ? '⚠️ You have overdue books! Fine: ₹5/day.' : '✅ No overdue books!'}`;
    }
    return `Borrow statistics 📊<br><br>
Active borrows: <b>${active}</b><br>
Overdue borrows: <b>${overdue}</b><br>
Total returned: <b>${returned}</b><br>
Total records: <b>${borrows.length}</b><br><br>
${overdue > 0 ? `⚠️ <b>${overdue}</b> book(s) are overdue!` : '✅ No overdue books right now.'}`;
  } catch (e) {
    return `Couldn't fetch borrow data. Please check the server. 🔴`;
  }
}

async function fetchOverdueStats(role) {
  try {
    const borrows = (role === 'ADMIN' || role === 'LIBRARIAN')
      ? await apiGet('/api/borrows') : await apiGet('/api/borrows/my');
    const overdue = borrows.filter(b => {
      if (b.returnDate || b.status === 'RETURNED') return false;
      return b.dueDate && new Date(b.dueDate) < new Date();
    });
    if (!overdue.length)
      return `No overdue books right now ✅<br><br>All borrowed books are within their due dates!`;
    if (role === 'MEMBER') {
      const list = overdue.slice(0, 5).map(b => {
        const days = Math.floor((Date.now() - new Date(b.dueDate)) / 86400000);
        return `• <b>${b.bookTitle || b.book?.title || 'Book'}</b> — ${days}d overdue (₹${days * 5} fine)`;
      }).join('<br>');
      return `Your overdue books ⚠️<br><br>${list}<br><br>Pay fine from <b>Borrow Management</b>.`;
    }
    const list = overdue.slice(0, 5).map(b => {
      const days = Math.floor((Date.now() - new Date(b.dueDate)) / 86400000);
      return `• <b>${b.bookTitle || b.book?.title || 'Book'}</b> — ${b.memberName || b.member?.name || 'Member'} (${days}d overdue)`;
    }).join('<br>');
    const more = overdue.length > 5 ? `<br><i>…and ${overdue.length - 5} more</i>` : '';
    return `Overdue books ⚠️<br><br>Total overdue: <b>${overdue.length}</b><br><br>${list}${more}<br><br>Check <b>Borrow Management</b> for full details.`;
  } catch (e) {
    return `Couldn't fetch overdue data. Please check the server. 🔴`;
  }
}

async function fetchMemberStats() {
  try {
    const members  = await apiGet('/api/members');
    const active   = members.filter(m => m.status === 'ACTIVE'   || m.active === true).length;
    const inactive = members.filter(m => m.status === 'INACTIVE' || m.active === false).length;
    const pending  = members.filter(m => m.status === 'PENDING').length;
    const standard = members.filter(m => (m.plan || m.subscriptionPlan || '').toUpperCase().includes('STANDARD')).length;
    const premium  = members.filter(m => (m.plan || m.subscriptionPlan || '').toUpperCase().includes('PREMIUM')).length;
    return `Member statistics 👥<br><br>
Total members: <b>${members.length}</b><br>
Active: <b>${active}</b><br>
Inactive: <b>${inactive}</b><br>
Pending approval: <b>${pending}</b><br><br>
Standard plan: <b>${standard}</b><br>
Premium plan: <b>${premium}</b>`;
  } catch (e) {
    return `Couldn't fetch member data. Please check the server. 🔴`;
  }
}

async function fetchNewMembersThisMonth() {
  try {
    const members   = await apiGet('/api/members');
    const now       = new Date();
    const newOnes   = members.filter(m => {
      const d = new Date(m.createdAt || m.joinedDate || m.registeredAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    const monthName = now.toLocaleString('en-IN', { month: 'long' });
    return `New members this month 🆕<br><br>
<b>${newOnes.length}</b> member(s) joined in <b>${monthName} ${now.getFullYear()}</b><br>
Total members: <b>${members.length}</b><br><br>
Go to <b>Members</b> page to view them.`;
  } catch (e) {
    return `Couldn't fetch member data. Please check the server. 🔴`;
  }
}

async function fetchFineStats() {
  try {
    let fines = [];
    try { fines = await apiGet('/api/fines'); } catch (_) {
      const borrows = await apiGet('/api/borrows');
      fines = borrows
        .filter(b => (b.fineAmount || b.fine || 0) > 0)
        .map(b => ({ amount: b.fineAmount || b.fine || 0, paid: b.finePaid || false }));
    }
    const pending      = fines.filter(f => !f.paid);
    const paid         = fines.filter(f =>  f.paid);
    const totalPending = pending.reduce((s, f) => s + (f.amount || 0), 0);
    const totalPaid    = paid.reduce((s, f)    => s + (f.amount || 0), 0);
    return `Fine statistics 💰<br><br>
Total fine records: <b>${fines.length}</b><br>
Pending (unpaid): <b>${pending.length}</b> — ₹${totalPending}<br>
Collected (paid): <b>${paid.length}</b> — ₹${totalPaid}<br><br>
Go to <b>Borrow Management</b> to collect fines.`;
  } catch (e) {
    return `Couldn't fetch fine data. Please check the server. 🔴`;
  }
}

async function fetchMyFines() {
  try {
    const borrows  = await apiGet('/api/borrows/my');
    const unpaid   = borrows.filter(b => (b.fineAmount || b.fine || 0) > 0 && !b.finePaid);
    const totalDue = unpaid.reduce((s, b) => s + (b.fineAmount || b.fine || 0), 0);
    if (!unpaid.length)
      return `Your fines 💚<br><br>You have <b>no pending fines</b>. Great job! 🎉`;
    const list = unpaid.slice(0, 5).map(b =>
      `• <b>${b.bookTitle || b.book?.title || 'Book'}</b> — ₹${b.fineAmount || b.fine}`
    ).join('<br>');
    return `Your pending fines 💰<br><br>Total due: <b>₹${totalDue}</b><br><br>${list}<br><br>Pay from <b>Borrow Management</b> → <b>Pay Fine</b>.`;
  } catch (e) {
    return `Couldn't fetch your fine data. Is the server running? 🔴`;
  }
}

async function fetchMyBorrows(mode) {
  try {
    const borrows = await apiGet('/api/borrows/my');
    const active  = borrows.filter(b => !b.returnDate && b.status !== 'RETURNED');
    if (!active.length)
      return `Your borrowed books 📚<br><br>You don't have any books currently borrowed.<br><br>Go to <b>Books</b> page to borrow one!`;
    const today = new Date();
    const list  = active.slice(0, 6).map(b => {
      const due  = b.dueDate ? new Date(b.dueDate) : null;
      const days = due ? Math.ceil((due - today) / 86400000) : null;
      const status = days === null ? ''
        : days < 0  ? ` ⚠️ <span style="color:#e07070">${Math.abs(days)}d overdue</span>`
        : days <= 3 ? ` 🟡 due in ${days}d`
        :             ` ✅ due in ${days}d`;
      return `• <b>${b.bookTitle || b.book?.title || 'Book'}</b>${status}`;
    }).join('<br>');
    const more = active.length > 6 ? `<br><i>…and ${active.length - 6} more</i>` : '';
    if (mode === 'due')
      return `Your due dates 📅<br><br>${list}${more}<br><br>Check <b>Borrow Management</b> for full details.`;
    return `Your borrowed books 📖<br><br>Currently borrowed: <b>${active.length}</b><br><br>${list}${more}<br><br>Manage from <b>Borrow Management</b> page.`;
  } catch (e) {
    return `Couldn't fetch your borrowed books. Is the server running? 🔴`;
  }
}

async function fetchMyPlan(mode) {
  try {
    const user    = getUser();
    const profile = await apiGet(`/api/members/${user.id || user.email}`).catch(() => null)
                 || await apiGet('/api/members/me').catch(() => null);
    if (!profile) {
      return `Your membership plan ⭐<br><br>
Could not load plan details. Please check <b>My Account</b> page.<br><br>
<b>Standard — ₹199/month:</b> 5 books, 30-day period<br>
<b>Premium — ₹399/month:</b> 10 books, 60-day period`;
    }
    const plan   = profile.plan || profile.subscriptionPlan || 'Standard';
    const expiry = profile.planExpiry || profile.subscriptionExpiry || profile.membershipExpiry;
    if (mode === 'expiry') {
      return `Your plan expiry 📅<br><br>
Current plan: <b>${plan}</b><br>
Expiry date: <b>${expiry ? formatDate(expiry) : 'Not available'}</b><br><br>
Renew from <b>Subscription Plans</b> page.`;
    }
    return `Your membership plan ⭐<br><br>
Current plan: <b>${plan}</b><br>
Status: <b>${profile.status || 'Active'}</b><br>
${expiry ? `Expiry: <b>${formatDate(expiry)}</b><br>` : ''}
${plan.toUpperCase().includes('PREMIUM')
  ? '- 10 books at a time<br>- 60-day borrow period<br>- Unlimited reservations<br>- Fine waiver (1/year)'
  : '- 5 books at a time<br>- 30-day borrow period<br>- Email notifications'
}<br><br>
Upgrade from <b>Subscription Plans</b> page.`;
  } catch (e) {
    return `Couldn't fetch plan details. Please check <b>My Account</b> page. 🔴`;
  }
}

async function fetchMyProfile() {
  try {
    const user    = getUser();
    const profile = await apiGet(`/api/members/${user.id || user.email}`).catch(() => null)
                 || await apiGet('/api/members/me').catch(() => null);
    if (!profile) {
      return `Your profile 👤<br><br>
Name: <b>${user.name || '—'}</b><br>
Email: <b>${user.email || '—'}</b><br>
Role: <b>${user.role || '—'}</b><br><br>
For more details check <b>My Account</b> page.`;
    }
    return `Your profile 👤<br><br>
Name: <b>${profile.name || user.name}</b><br>
Email: <b>${profile.email || user.email}</b><br>
Role: <b>${profile.role || user.role}</b><br>
Plan: <b>${profile.plan || profile.subscriptionPlan || 'Standard'}</b><br>
Status: <b>${profile.status || 'Active'}</b><br>
${profile.phone ? `Phone: <b>${profile.phone}</b><br>` : ''}
${profile.joinedDate || profile.createdAt ? `Joined: <b>${formatDate(profile.joinedDate || profile.createdAt)}</b>` : ''}`;
  } catch (e) {
    return `Couldn't fetch profile. Please check <b>My Account</b> page. 🔴`;
  }
}

async function fetchDashboardSummary(role) {
  try {
    if (role === 'ADMIN') {
      const [books, members, borrows] = await Promise.all([
        apiGet('/api/books'), apiGet('/api/members'), apiGet('/api/borrows')
      ]);
      const activeMembers = members.filter(m => m.status === 'ACTIVE' || m.active === true).length;
      const activeBorrows = borrows.filter(b => !b.returnDate && b.status !== 'RETURNED').length;
      const overdueCount  = borrows.filter(b => {
        if (b.returnDate || b.status === 'RETURNED') return false;
        return b.dueDate && new Date(b.dueDate) < new Date();
      }).length;
      const totalCopies  = books.reduce((s, b) => s + (b.totalCopies || 0), 0);
      const availCopies  = books.reduce((s, b) => s + (b.availableCopies || 0), 0);
      const now          = new Date();
      const newThisMonth = members.filter(m => {
        const d = new Date(m.createdAt || m.joinedDate || 0);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }).length;
      return `Admin Dashboard Summary 📊<br><br>
📚 <b>Books:</b> ${books.length} titles / ${totalCopies} copies (${availCopies} available)<br>
👥 <b>Members:</b> ${members.length} total (${activeMembers} active, ${newThisMonth} new this month)<br>
📖 <b>Active borrows:</b> ${activeBorrows}<br>
⚠️ <b>Overdue:</b> ${overdueCount}<br><br>
Ask me about any of these for more details!`;
    }
    if (role === 'LIBRARIAN') {
      const [books, borrows] = await Promise.all([
        apiGet('/api/books'), apiGet('/api/borrows')
      ]);
      const activeBorrows = borrows.filter(b => !b.returnDate && b.status !== 'RETURNED').length;
      const overdueCount  = borrows.filter(b => {
        if (b.returnDate || b.status === 'RETURNED') return false;
        return b.dueDate && new Date(b.dueDate) < new Date();
      }).length;
      const availCopies = books.reduce((s, b) => s + (b.availableCopies || 0), 0);
      return `Library Summary 📊<br><br>
📚 <b>Books:</b> ${books.length} titles (${availCopies} copies available)<br>
📖 <b>Active borrows:</b> ${activeBorrows}<br>
⚠️ <b>Overdue:</b> ${overdueCount}<br><br>
Ask me for more details on any of these!`;
    }
    const borrows   = await apiGet('/api/borrows/my');
    const active    = borrows.filter(b => !b.returnDate && b.status !== 'RETURNED');
    const overdue   = active.filter(b => b.dueDate && new Date(b.dueDate) < new Date());
    const fines     = borrows.filter(b => (b.fineAmount || b.fine || 0) > 0 && !b.finePaid);
    const totalFine = fines.reduce((s, b) => s + (b.fineAmount || b.fine || 0), 0);
    return `Your Summary 📊<br><br>
📖 <b>Borrowed:</b> ${active.length} book(s)<br>
⚠️ <b>Overdue:</b> ${overdue.length} book(s)<br>
💰 <b>Pending fines:</b> ₹${totalFine}<br><br>
${overdue.length > 0 ? '⚠️ You have overdue books! Please return them.' : '✅ No overdue books. Keep it up!'}<br><br>
Ask me <b>my books</b> or <b>my fines</b> for full details.`;
  } catch (e) {
    return `Couldn't load dashboard summary. Please check the server. 🔴`;
  }
}

// ── Help message builder ──────────────────
function buildHelpMessage(role, fallback = false) {
  const prefix = fallback
    ? `I'm not sure about that. 🤔<br><br>Here's what I <b>can</b> help with:<br><br>`
    : `I can help you with 🤖<br><br>`;
  if (role === 'ADMIN') {
    return `${prefix}
<b>Live stats (ask directly):</b><br>
- <b>dashboard summary</b><br>
- <b>how many books</b> / <b>available books</b><br>
- <b>how many members</b> / <b>new members this month</b><br>
- <b>how many borrowed</b> / <b>overdue books</b><br>
- <b>total fines</b><br>
- <b>most borrowed book</b> / <b>books by genre</b><br>
- <b>new arrivals</b><br><br>
<b>Policies:</b><br>
- borrow / return / renew / fine / plan / password / reserve`;
  }
  if (role === 'LIBRARIAN') {
    return `${prefix}
<b>Live stats (ask directly):</b><br>
- <b>dashboard summary</b><br>
- <b>how many books</b> / <b>available books</b><br>
- <b>how many borrowed</b> / <b>overdue books</b><br>
- <b>how many members</b> / <b>new members this month</b><br>
- <b>most borrowed book</b> / <b>books by genre</b><br>
- <b>new arrivals</b><br><br>
<b>Policies:</b><br>
- borrow / return / renew / fine / plan / search`;
  }
  const remaining = getRemainingQuestions();
  return `${prefix}
<b>Your account (live data):</b><br>
- <b>my books</b> — current borrows<br>
- <b>my fines</b> — pending fines<br>
- <b>my due dates</b> — return deadlines<br>
- <b>my plan</b> — membership details<br>
- <b>my profile</b> — account info<br>
- <b>overdue</b> — your overdue books<br>
- <b>dashboard summary</b> — your overview<br><br>
<b>Policies:</b><br>
- borrow / return / renew / fine / plan / password / reserve<br><br>
📊 <b>${remaining}</b> question${remaining === 1 ? '' : 's'} remaining today.`;
}

// ── Append message ────────────────────────
function appendMessage(text, type) {
  const messages = document.getElementById('chatMessages');
  if (!messages) return null;
  const div     = document.createElement('div');
  div.className = `chat-msg ${type}`;
  div.innerHTML = text.replace(/\n/g, '<br>');
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
  return div;
}