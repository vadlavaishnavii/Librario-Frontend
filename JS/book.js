// book.js — Fixed: covers load lazily, no UI freeze

const BASE_URL = "http://localhost:8080";

// ── Cover fetch (non-blocking) ──────────────────────────────────────────────
async function loadCoverLazy(bookId, title, author) {
    try {
        const q   = encodeURIComponent(`${title} ${author}`);
        const res = await fetch(`https://openlibrary.org/search.json?q=${q}&limit=1`);
        const d   = await res.json();
        if (d.docs?.[0]?.cover_i) {
            const img = document.querySelector(`[data-cover-id="${bookId}"]`);
            if (img) {
                img.src = `https://covers.openlibrary.org/b/id/${d.docs[0].cover_i}-M.jpg`;
                img.style.display = "block";
                const placeholder = img.previousElementSibling;
                if (placeholder) placeholder.style.display = "none";
            }
        }
    } catch(e) {}
}

// ── Load & render books ──────────────────────────────────────────────────────
async function loadBooks() {
    const search      = document.getElementById("searchInput")?.value?.toLowerCase() || "";
    const filterAvail = document.getElementById("filterAvail")?.value || "";
    const filterCat   = document.getElementById("filterCat")?.value  || "";

    const grid    = document.getElementById("bookGrid");
    const countEl = document.getElementById("bookCount");

    let books = [];
    try {
        books = await api("/api/books");
    } catch(e) {
        grid.innerHTML = `<p style="color:#e05c5c;font-family:'DM Sans',sans-serif;padding:2rem 0">
            Could not load books. Is the backend running?</p>`;
        return;
    }

    if (search)                  books = books.filter(b =>
        b.title?.toLowerCase().includes(search)  ||
        b.author?.toLowerCase().includes(search) ||
        b.genre?.toLowerCase().includes(search));
    if (filterAvail === "available") books = books.filter(b => b.availableCopies > 0);
    if (filterAvail === "borrowed")  books = books.filter(b => b.availableCopies <= 0);
    if (filterCat)               books = books.filter(b =>
        b.category === filterCat || b.genre === filterCat);

    if (countEl) countEl.textContent = `${books.length} book${books.length !== 1 ? "s" : ""}`;

    if (!books.length) {
        grid.innerHTML = `<p style="color:#888;font-family:'DM Sans',sans-serif;padding:2rem 0">
            No books found.</p>`;
        return;
    }

    const canEdit = isLibrarian();

    grid.innerHTML = "";
    books.forEach(book => {
        const card = document.createElement("div");
        card.className = "book-card";
        card.innerHTML = `
            <div class="book-cover" onclick="openBookDetail(${book.id})" style="cursor:pointer">
                <div class="no-cover" data-no-cover="${book.id}">📖</div>
                <img data-cover-id="${book.id}"
                     src="" alt="${escHtml(book.title)}"
                     style="display:none;width:100%;height:100%;object-fit:cover;position:absolute;top:0;left:0">
                <div class="book-status ${book.availableCopies > 0 ? 'status-available' : 'status-borrowed'}">
                    ${book.availableCopies > 0 ? 'Available' : 'Borrowed'}
                </div>
            </div>
            <div class="book-info">
                <div class="book-title" onclick="openBookDetail(${book.id})"
                  style="cursor:pointer;transition:color .2s"
                  onmouseover="this.style.color='var(--purple-pale)'"
                  onmouseout="this.style.color=''">${escHtml(book.title)}</div>
                <div class="book-author">${escHtml(book.author || '—')}</div>
                ${book.genre    ? `<span class="book-category">${escHtml(book.genre)}</span>`    : ''}
                ${book.category ? `<span class="book-category">${escHtml(book.category)}</span>` : ''}
                <div class="book-copies" style="color:${book.availableCopies > 0 ? '#5abe8c' : '#e05c5c'}">
                    ${book.availableCopies} / ${book.totalCopies} copies available
                </div>
                <div class="book-actions">
                    <button class="btn-borrow"
                        onclick="borrowBook(${book.id})"
                        ${book.availableCopies <= 0 ? 'disabled' : ''}>
                        Borrow
                    </button>
                    ${canEdit ? `
                        <button class="btn-edit"
                            onclick="openEditModal(${book.id},
                            '${escJs(book.title)}','${escJs(book.author||'')}',
                            '${escJs(book.category||'')}','${escJs(book.genre||'')}',
                            '${escJs(book.publisher||'')}',${book.totalCopies})">✏️</button>
                        <button class="btn-delete" onclick="deleteBook(${book.id})">✕</button>
                    ` : ''}
                </div>
            </div>`;
        grid.appendChild(card);
    });

    books.forEach((book, index) => {
        if (!book.coverUrl) {
            setTimeout(() => loadCoverLazy(book.id, book.title, book.author), index * 300);
        } else {
            const img = document.querySelector(`[data-cover-id="${book.id}"]`);
            if (img) {
                img.src = book.coverUrl;
                img.style.display = "block";
                const ph = img.previousElementSibling;
                if (ph) ph.style.display = "none";
            }
        }
    });
}

// ── Book Detail Modal ────────────────────────────────────────────────────────
let _allBooksCache = [];

async function openBookDetail(id) {
    const modal = document.getElementById('bookDetailModal');
    modal.style.display = 'flex';

    try {
        // Use cached books or fetch specific book
        let book = _allBooksCache.find(b => b.id === id);
        if (!book) {
            book = await api(`/api/books/${id}`);
        }
        if (!book) return;

        const avail = book.availableCopies > 0;

        // Status badge
        document.getElementById('detailStatus').innerHTML =
            `<span class="badge ${avail ? 'badge-green' : 'badge-red'}" style="font-size:.75rem">
                ${avail ? '✓ Available' : '✕ Borrowed'}
            </span>`;

        // Basic info
        document.getElementById('detailTitle').textContent    = book.title || '—';
        document.getElementById('detailAuthor').textContent   = `by ${book.author || '—'}`;
        document.getElementById('detailAvail').textContent    = book.availableCopies;
        document.getElementById('detailAvail').style.color    = avail ? 'var(--success)' : 'var(--danger)';
        document.getElementById('detailTotal').textContent    = book.totalCopies;
        document.getElementById('detailPublisher').textContent = book.publisher || '—';
        document.getElementById('detailIsbn').textContent     = book.isbn || '—';

        // Tags
        const tags = [];
        if (book.category) tags.push(book.category);
        if (book.genre && book.genre !== book.category) tags.push(book.genre);
        document.getElementById('detailTags').innerHTML = tags.map(t =>
            `<span class="badge badge-purple" style="font-size:.75rem">${escHtml(t)}</span>`
        ).join('');

        // Actions
        const canEdit = isLibrarian();
        document.getElementById('detailActions').innerHTML = `
            <button class="add-btn" style="font-size:.85rem;padding:.55rem 1.1rem;
              ${!avail ? 'opacity:.5;cursor:not-allowed' : ''}"
              onclick="${avail ? `borrowBook(${book.id});closeBookDetail()` : ''}"
              ${!avail ? 'disabled' : ''}>
              📚 Borrow
            </button>
            ${canEdit ? `
              <button class="edit-btn" onclick="closeBookDetail();openEditModal(${book.id},
                '${escJs(book.title)}','${escJs(book.author||'')}',
                '${escJs(book.category||'')}','${escJs(book.genre||'')}',
                '${escJs(book.publisher||'')}',${book.totalCopies})">
                ✏️ Edit
              </button>
              <button class="delete-btn" style="margin-left:0"
                onclick="closeBookDetail();deleteBook(${book.id})">
                🗑 Delete
              </button>
            ` : ''}`;

        // Cover
        document.getElementById('detailCover').style.display  = 'none';
        document.getElementById('detailNoCover').style.display = 'block';

        // Load cover
        try {
            const q   = encodeURIComponent(`${book.title} ${book.author}`);
            const res = await fetch(`https://openlibrary.org/search.json?q=${q}&limit=1`);
            const d   = await res.json();
            if (d.docs?.[0]?.cover_i) {
                const coverImg = document.getElementById('detailCover');
                coverImg.src = `https://covers.openlibrary.org/b/id/${d.docs[0].cover_i}-L.jpg`;
                coverImg.style.display = 'block';
                document.getElementById('detailNoCover').style.display = 'none';
            }
        } catch(e) {}

    } catch(e) {
        showToast('Could not load book details.', 'error');
        closeBookDetail();
    }
}

function closeBookDetail() {
    document.getElementById('bookDetailModal').style.display = 'none';
}

// ── Escape helpers ──────────────────────────────────────────────────────────
function escHtml(s) {
    return String(s || "")
        .replace(/&/g,"&amp;").replace(/</g,"&lt;")
        .replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}
function escJs(s) { return String(s || "").replace(/'/g,"\\'").replace(/\\/g,"\\\\"); }

// ── Suggestions ─────────────────────────────────────────────────────────────
function loadSuggestions() {
    api("/api/books").then(books => {
        _allBooksCache = books;
        const tl = document.getElementById("titleList");
        const al = document.getElementById("authorList");
        if (!tl || !al) return;
        const titles = new Set(), authors = new Set();
        books.forEach(b => {
            if (b.title)  titles.add(b.title);
            if (b.author) authors.add(b.author);
        });
        tl.innerHTML = [...titles ].map(t => `<option value="${escHtml(t)}">`).join("");
        al.innerHTML = [...authors].map(a => `<option value="${escHtml(a)}">`).join("");
    }).catch(() => {});
}

// ── Add book form toggle ─────────────────────────────────────────────────────
function showAddForm() {
    const f = document.getElementById("bookForm");
    if (!f) return;
    f.style.display = f.style.display === "block" ? "none" : "block";
}

// ── Save new book ────────────────────────────────────────────────────────────
function saveBook() {
    const title     = document.getElementById("title").value.trim();
    const author    = document.getElementById("author").value.trim();
    const category  = document.getElementById("category").value;
    const genre     = document.getElementById("genre")?.value?.trim()     || "";
    const publisher = document.getElementById("publisher")?.value?.trim() || "";
    const isbn      = document.getElementById("isbn")?.value?.trim()      || "";
    const copies    = parseInt(document.getElementById("copies")?.value)  || 1;

    if (!title)  return showToast("Title is required", "error");
    if (!author) return showToast("Author is required", "error");

    api("/api/books", {
        method: "POST",
        body: JSON.stringify({
            title, author, category, genre, publisher, isbn,
            totalCopies: copies, availableCopies: copies
        })
    })
    .then(() => {
        showToast("Book added!");
        document.getElementById("bookForm").style.display = "none";
        ["title","author","genre","publisher","isbn"].forEach(id => {
            const el = document.getElementById(id); if (el) el.value = "";
        });
        document.getElementById("category").value = "";
        if (document.getElementById("copies")) document.getElementById("copies").value = 1;
        loadBooks();
        loadSuggestions();
    })
    .catch(e => showToast(e.message, "error"));
}

// ── Borrow popup ──────────────────────────────────────────────────────────────
let pendingBorrowId = null;

function borrowBook(id) {
    pendingBorrowId = id;

    const today = new Date();
    const due   = new Date();
    due.setDate(due.getDate() + 14);

    const fmt = d =>
        `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

    document.getElementById("borrowUserEmail").value = "";
    document.getElementById("borrowStart").value     = fmt(today);
    document.getElementById("borrowDue").value       = fmt(due);
    document.getElementById("borrowModal").classList.add("open");
}

function closeBorrowModal() {
    document.getElementById("borrowModal").classList.remove("open");
    pendingBorrowId = null;
}

async function confirmBorrow() {
    const email   = document.getElementById("borrowUserEmail").value.trim();
    const dueDate = document.getElementById("borrowDue").value;

    if (!email)   return showToast("Email is required", "error");
    if (!dueDate) return showToast("Due date is required", "error");

    try {
        const user = await api(`/api/users/by-email?email=${encodeURIComponent(email)}`);
        if (!user || !user.id) return showToast("No user found with that email", "error");

        await api("/api/borrow", {
            method: "POST",
            body: JSON.stringify({
                memberId: user.id,
                bookId:   pendingBorrowId
            })
        });

        closeBorrowModal();
        loadBooks();
        showToast("Book borrowed successfully!");
    } catch(e) {
        showToast(e.message || "Failed to borrow book", "error");
    }
}

// ── Delete book ──────────────────────────────────────────────────────────────
function deleteBook(id) {
    if (!confirm("Delete this book permanently?")) return;
    api(`/api/books/${id}`, { method: "DELETE" })
        .then(() => { loadBooks(); showToast("Book deleted"); })
        .catch(e => showToast(e.message, "error"));
}

// ── Edit modal ───────────────────────────────────────────────────────────────
function openEditModal(id, title, author, category, genre, publisher, copies) {
    document.getElementById("editId").value        = id;
    document.getElementById("editTitle").value     = title;
    document.getElementById("editAuthor").value    = author;
    document.getElementById("editCategory").value  = category;
    document.getElementById("editGenre").value     = genre;
    document.getElementById("editPublisher").value = publisher;
    document.getElementById("editCopies").value    = copies;
    document.getElementById("editModal").style.display = "flex";
}

function closeEditModal() {
    document.getElementById("editModal").style.display = "none";
}

function saveEditBook() {
    const id = document.getElementById("editId").value;
    api(`/api/books/${id}`, {
        method: "PUT",
        body: JSON.stringify({
            title:       document.getElementById("editTitle").value.trim(),
            author:      document.getElementById("editAuthor").value.trim(),
            category:    document.getElementById("editCategory").value,
            genre:       document.getElementById("editGenre").value.trim(),
            publisher:   document.getElementById("editPublisher").value.trim(),
            totalCopies: parseInt(document.getElementById("editCopies").value) || 1
        })
    })
    .then(() => { closeEditModal(); loadBooks(); showToast("Book updated!"); })
    .catch(e => showToast(e.message, "error"));
}

// ── Init ─────────────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
    if (!requireAuth()) return;

    loadBooks();
    loadSuggestions();

    document.getElementById("addBookBtn")?.addEventListener("click", showAddForm);
    document.getElementById("searchInput")?.addEventListener("input", loadBooks);
    document.getElementById("filterAvail")?.addEventListener("change", loadBooks);
    document.getElementById("filterCat")?.addEventListener("change", loadBooks);

    const btn = document.getElementById("addBookBtn");
    if (btn) btn.style.display = isLibrarian() ? "inline-flex" : "none";
});