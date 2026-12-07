// ---- Classes (year groups) the school can pick from ----
const CLASSES = [
  { id: "year5-6", label: "Year 5/6" },
  { id: "year3-4", label: "Year 3/4" },
];

function classLabel(classId) {
  return CLASSES.find((c) => c.id === classId)?.label || classId;
}

// Shared utilities: local storage, GitHub sync, speech, small UI helpers.
// Word lists and progress are namespaced per class, since different year
// groups get different weekly words and track mastery separately.
const Store = {
  KEYS: {
    CLASS: "sq_class",
  },

  listKey(classId) {
    return `sq_word_list_${classId}`;
  },

  progressKey(classId) {
    return `sq_progress_${classId}`;
  },

  getClass() {
    const saved = localStorage.getItem(this.KEYS.CLASS);
    return CLASSES.some((c) => c.id === saved) ? saved : null;
  },

  setClass(classId) {
    localStorage.setItem(this.KEYS.CLASS, classId);
  },

  getList(classId) {
    try {
      const raw = localStorage.getItem(this.listKey(classId));
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  setList(classId, list) {
    localStorage.setItem(this.listKey(classId), JSON.stringify(list));
  },

  getProgress(classId) {
    try {
      const raw = localStorage.getItem(this.progressKey(classId));
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  },

  setProgress(classId, progress) {
    localStorage.setItem(this.progressKey(classId), JSON.stringify(progress));
  },

  resetProgress(classId) {
    localStorage.removeItem(this.progressKey(classId));
  },

  // Earlier versions of the app stored a single list/progress with no class
  // concept — that was always Year 5/6. Carry it over once so existing
  // devices don't lose their saved list or mastery progress.
  migrateLegacyIfNeeded() {
    const legacyList = localStorage.getItem("sq_word_list");
    const legacyProgress = localStorage.getItem("sq_progress");
    if (legacyList) {
      if (!localStorage.getItem(this.listKey("year5-6"))) {
        localStorage.setItem(this.listKey("year5-6"), legacyList);
      }
      localStorage.removeItem("sq_word_list");
      if (!this.getClass()) this.setClass("year5-6");
    }
    if (legacyProgress) {
      if (!localStorage.getItem(this.progressKey("year5-6"))) {
        localStorage.setItem(this.progressKey("year5-6"), legacyProgress);
      }
      localStorage.removeItem("sq_progress");
    }
  },
};

// Fills a <select> with the class options and wires it to switch & reload.
// Returns the currently chosen class id, or null if none has been picked yet.
const ClassSwitcher = {
  init(select) {
    Store.migrateLegacyIfNeeded();
    const current = Store.getClass();
    select.innerHTML =
      (current ? "" : `<option value="" disabled selected>Choose your class&hellip;</option>`) +
      CLASSES.map(
        (c) => `<option value="${c.id}" ${c.id === current ? "selected" : ""}>${c.label}</option>`
      ).join("");
    select.addEventListener("change", () => {
      Store.setClass(select.value);
      location.reload();
    });
    return current;
  },
};

// ---- Speech ----
const Speech = {
  speak(text, { rate = 0.9 } = {}) {
    if (!("speechSynthesis" in window)) return false;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = rate;
    utter.lang = "en-GB";
    window.speechSynthesis.speak(utter);
    return true;
  },

  // Speaks several pieces of text back-to-back as one queued sequence
  // (e.g. the word, then a sentence using it) instead of one utterance.
  speakSequence(texts, { rate = 0.9 } = {}) {
    if (!("speechSynthesis" in window)) return false;
    window.speechSynthesis.cancel();
    texts
      .filter(Boolean)
      .forEach((text) => {
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = rate;
        utter.lang = "en-GB";
        window.speechSynthesis.speak(utter);
      });
    return true;
  },
};

// ---- Published word list ----
const GitHub = {
  // Reads the word list the same way every device does: a plain fetch of the
  // file as published by GitHub Pages (same origin, no auth, no CORS issues).
  // Words are added via the repo's `/add-words` Claude Code skill or the
  // submission form, which commit data/words-<classId>.json directly — this
  // just picks up what was published for the chosen class.
  async loadLatest(classId) {
    try {
      const res = await fetch(`data/words-${classId}.json`, { cache: "no-store" });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },
};

// ---- Toast ----
function showToast(message, ms = 2600) {
  let el = document.getElementById("sq-toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "sq-toast";
    el.className = "toast";
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove("show"), ms);
}

// ---- Nav active state ----
document.addEventListener("DOMContentLoaded", () => {
  const here = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll("nav.tabs a").forEach((a) => {
    const target = a.getAttribute("href");
    if (target === here) a.classList.add("active");
  });
});
