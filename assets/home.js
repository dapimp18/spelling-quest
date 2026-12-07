// Home page: class chooser (first visit) + this week's word list for the
// currently selected class.
const main = document.getElementById("main");

function esc(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

async function init() {
  const classSelect = document.getElementById("class-select");
  const classId = ClassSwitcher.init(classSelect);

  if (!classId) {
    renderClassChooser();
    return;
  }

  await renderHome(classId);
}

function renderClassChooser() {
  main.innerHTML = `
    <div class="card">
      <h1>Welcome to Spelling Quest!</h1>
      <p class="sub">First, choose your class to see this week's words.</p>
      <div class="mode-grid">
        ${CLASSES.map(
          (c) => `<div class="mode-card" data-class="${c.id}">
          <div class="icon">🏫</div>
          <div class="title">${esc(c.label)}</div>
        </div>`
        ).join("")}
      </div>
    </div>`;

  main.querySelectorAll(".mode-card").forEach((card) => {
    card.addEventListener("click", () => {
      Store.setClass(card.dataset.class);
      location.reload();
    });
  });
}

async function renderHome(classId) {
  let list = Store.getList(classId);

  // Always check for a fresher published copy (e.g. a new submission).
  const remote = await GitHub.loadLatest(classId);
  if (remote && (!list || new Date(remote.updatedAt) > new Date(list.updatedAt || 0))) {
    list = remote;
    Store.setList(classId, list);
  }

  const words = list?.words || [];
  const progress = Store.getProgress(classId);
  const masteredCount = words.filter((w) => progress[w.id]?.mastered).length;

  main.innerHTML = `
    <div class="card">
      <h1>This week's words &mdash; ${esc(classLabel(classId))}</h1>
      <p class="sub">${
        list
          ? `${esc(list.label || "Current list")} &middot; ${words.length} word${words.length === 1 ? "" : "s"}`
          : "No words yet for this class."
      }</p>
      <div class="stat-grid" id="stats"></div>
    </div>

    <div class="card" id="word-preview-card">
      <h2>Word list</h2>
      <div id="word-preview"></div>
    </div>

    <div class="card">
      <h2>Ready to practice?</h2>
      <p class="sub">Pick a practice mode and work through the list &mdash; mixed-up order, with extra turns for trickier words.</p>
      <div class="btn-row">
        <a class="btn" href="practice.html">Start practicing</a>
      </div>
    </div>`;

  const statsEl = document.getElementById("stats");
  if (words.length) {
    statsEl.innerHTML = `
      <div class="stat"><div class="value">${words.length}</div><div class="label">Words this week</div></div>
      <div class="stat"><div class="value">${masteredCount}</div><div class="label">Mastered</div></div>
      <div class="stat"><div class="value">${words.length - masteredCount}</div><div class="label">Still learning</div></div>
    `;
  }

  const previewEl = document.getElementById("word-preview");
  if (!words.length) {
    previewEl.innerHTML = `<div class="empty-state"><div class="icon">✏️</div><p>No spelling words added yet.</p></div>`;
  } else {
    previewEl.innerHTML = words
      .map((w, i) => {
        const mastered = progress[w.id]?.mastered;
        return `<div class="word-row">
          <div class="num">${i + 1}</div>
          <div class="fields">
            <strong>${esc(w.word)}</strong>
            ${w.sentence ? `<span class="help-text">${esc(w.sentence)}</span>` : ""}
          </div>
          ${mastered ? '<span class="pill">Mastered</span>' : ""}
        </div>`;
      })
      .join("");
  }
}

document.addEventListener("DOMContentLoaded", init);
