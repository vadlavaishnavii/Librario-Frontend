requireAdmin();
setDateBadge();

// ── Role-based redirect ───────────────────────────────────────────────────
const _user = getUser();
if (_user.role === 'MEMBER') {
    window.location.href = 'index.html';
}

// ── Greeting & name ───────────────────────────────────────────────────────
const _firstName = (_user.name || 'there').split(' ')[0];
document.getElementById('greetingText').innerHTML =
    `${greeting()}, <span class="accent-text" id="welcomeName">${_firstName}</span> 👋`;

// ── Animated counter ──────────────────────────────────────────────────────
function animateCount(id, target) {
    const el = document.getElementById(id);
    if (!el) return;
    let n = 0, step = Math.max(1, Math.floor(target / 40));
    const timer = setInterval(() => {
        n = Math.min(n + step, target);
        el.textContent = n;
        if (n >= target) clearInterval(timer);
    }, 30);
}

// ── Load stats ────────────────────────────────────────────────────────────
function loadStats() {
    apiGet('/api/dashboard/stats').then(data => {
        if (!data) return;
        animateCount('totalBooks',     data.totalBooks);
        animateCount('totalMembers',   data.totalMembers);
        animateCount('booksIssued',    data.booksIssued);
        animateCount('overdueBooks',   data.overdueBooks);
        animateCount('totalAvailable', data.totalAvailable);
        animateCount('lowStockBooks',  data.lowStockBooks);
    }).catch(() => {});
}

// ── Load activity ─────────────────────────────────────────────────────────
function loadActivity() {
    apiGet('/api/activities/recent').then(activities => {
        const list = document.getElementById('activityList');
        if (!activities || activities.length === 0) {
            list.innerHTML = '<p style="color:var(--muted);font-size:.85rem">No recent activity.</p>';
            return;
        }
        list.innerHTML = activities.map(a => {
            const dotClass = (a.action === 'Borrowed') ? 'green'
                           : (a.action === 'Returned') ? 'red'
                           : (a.action === 'Added')    ? 'green' : '';
            return `<div class="activity-item">
                <div class="activity-dot ${dotClass}"></div>
                <div class="activity-text">
                    ${a.bookTitle ? a.bookTitle + ' — ' : ''}${a.action}
                    <span>by ${a.memberName}</span>
                </div>
                <span class="activity-time">${timeAgo(a.timestamp)}</span>
            </div>`;
        }).join('');
    }).catch(() => {
        document.getElementById('activityList').innerHTML =
            '<p style="color:var(--muted);font-size:.85rem">Activity unavailable.</p>';
    });
}

// ── Load weekly chart ─────────────────────────────────────────────────────
function loadWeeklyChart(values) {
    const chart  = document.getElementById('barChart');
    const labels = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    const max    = Math.max(...values, 1);
    chart.innerHTML = '';
    values.forEach((v, i) => {
        const bar = document.createElement('div');
        bar.className = 'bar';
        bar.innerHTML = `
            <div class="bar-fill" style="height:0%"></div>
            <div class="bar-label">${labels[i]}</div>`;
        chart.appendChild(bar);
        setTimeout(() => {
            bar.querySelector('.bar-fill').style.height = (v / max * 100) + '%';
        }, 100 + i * 60);
    });
}

function loadChart() {
    apiGet('/api/dashboard/weekly-issues').then(data => {
        loadWeeklyChart(Object.values(data));
    }).catch(() => {
        loadWeeklyChart([2, 5, 3, 7, 4, 1, 6]);
    });
}

// ── Auto-refresh stats every 30 seconds ───────────────────────────────────
function refreshStats() {
    apiGet('/api/dashboard/stats').then(data => {
        if (!data) return;
        document.getElementById('totalBooks').textContent     = data.totalBooks;
        document.getElementById('totalMembers').textContent   = data.totalMembers;
        document.getElementById('booksIssued').textContent    = data.booksIssued;
        document.getElementById('overdueBooks').textContent   = data.overdueBooks;
        document.getElementById('totalAvailable').textContent = data.totalAvailable;
        document.getElementById('lowStockBooks').textContent  = data.lowStockBooks;
    }).catch(() => {});
}

// ── Init ──────────────────────────────────────────────────────────────────
loadStats();
loadActivity();
loadChart();
setInterval(refreshStats,  30000);
setInterval(loadActivity,  30000);

