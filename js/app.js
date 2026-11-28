
(() => {
  "use strict";

  const chapters = window.FS_CHAPTERS || [];
  const $ = (selector) => document.querySelector(selector);

  const grid = $("#chapterGrid");
  const search = $("#searchInput");
  const filter = $("#collectionFilter");
  const reader = $("#readerOverlay");
  const readerContent = $("#readerContent");
  const readerList = $("#readerChapterList");
  const toast = $("#toast");

  const collectionNames = {
    ancient: "THE ANCIENT WORLD",
    enoch: "THE ENOCH ARCHIVE",
    deadsea: "THE DEAD SEA SCROLLS",
    nagham: "NAG HAMMADI",
    ethiopia: "ETHIOPIAN MANUSCRIPTS",
    questions: "THE GREAT QUESTIONS"
  };

  const collectionColors = {
    ancient: "#c49b60",
    enoch: "#a98bd4",
    deadsea: "#65a9a7",
    nagham: "#c47b59",
    ethiopia: "#78a978",
    questions: "#83a8d9"
  };

  let currentIndex = 0;
  let visibleChapters = [...chapters];
  let toastTimer;

  const getSaved = () => {
    try {
      return JSON.parse(localStorage.getItem("fs-saved") || "[]");
    } catch {
      return [];
    }
  };

  const getRead = () => {
    try {
      return JSON.parse(localStorage.getItem("fs-read") || "[]");
    } catch {
      return [];
    }
  };

  let saved = getSaved();
  let read = getRead();

  function notify(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
  }

  function saveData() {
    localStorage.setItem("fs-saved", JSON.stringify(saved));
    localStorage.setItem("fs-read", JSON.stringify(read));
    $("#savedCount").textContent = saved.length;
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]);
  }

  function renderChapters() {
    const query = search.value.trim().toLowerCase();
    const collection = filter.value;

    visibleChapters = chapters.filter(chapter => {
      const matchesCollection =
        collection === "all" || chapter.collection === collection;

      const searchable = [
        chapter.title,
        chapter.deck,
        chapter.collection,
        ...chapter.sections.map(section => section.join(" "))
      ].join(" ").toLowerCase();

      return matchesCollection && searchable.includes(query);
    });

    grid.innerHTML = visibleChapters.map(chapter => {
      const number = String(chapter.id).padStart(2, "0");
      const color = collectionColors[chapter.collection];
      const isSaved = saved.includes(chapter.id);
      const isRead = read.includes(chapter.id);

      return `
        <button class="chapter-card"
          data-id="${chapter.id}"
          style="--theme:${color}">
          <span class="chapter-meta">
            <span>CHAPTER ${number}</span>
            <span>${isRead ? "✓ READ" : isSaved ? "♧ SAVED" : "OPEN ↗"}</span>
          </span>
          <h3>${escapeHTML(chapter.title)}</h3>
          <p>${escapeHTML(chapter.deck)}</p>
          <span class="read-link">ENTER CHAPTER →</span>
        </button>
      `;
    }).join("");

    $("#resultCount").textContent =
      `${visibleChapters.length} ${visibleChapters.length === 1 ? "chapter" : "chapters"}`;

    $("#chapterTotal").textContent = chapters.length;
    $("#emptyState").hidden = visibleChapters.length !== 0;

    grid.querySelectorAll(".chapter-card").forEach(card => {
      card.addEventListener("click", () => {
        const id = Number(card.dataset.id);
        openChapter(chapters.findIndex(chapter => chapter.id === id));
      });
    });
  }

  function renderReaderNavigation() {
    readerList.innerHTML = chapters.map((chapter, index) => `
      <button data-index="${index}" class="${index === currentIndex ? "active" : ""}">
        ${String(chapter.id).padStart(2, "0")} — ${escapeHTML(chapter.title)}
      </button>
    `).join("");

    readerList.querySelectorAll("button").forEach(button => {
      button.addEventListener("click", () => {
        openChapter(Number(button.dataset.index));
      });
    });
  }

  function renderChapter(index) {
    const chapter = chapters[index];
    if (!chapter) return;

    currentIndex = index;

    const color = collectionColors[chapter.collection];
    const number = String(chapter.id).padStart(2, "0");
    const isSaved = saved.includes(chapter.id);

    reader.style.setProperty("--accent", color);
    document.documentElement.style.setProperty("--accent", color);

    $("#readerCollection").textContent =
      collectionNames[chapter.collection] || "THE ARCHIVE";

    $("#readerNumber").textContent = `CHAPTER ${number} / ${chapters.length}`;

    readerContent.innerHTML = `
      <div class="chapter-kicker">
        ${escapeHTML(collectionNames[chapter.collection])}
      </div>

      <h1>${escapeHTML(chapter.title)}</h1>

      <p class="chapter-deck">${escapeHTML(chapter.deck)}</p>

      <button class="button button-ghost" id="bookmarkChapter" type="button">
        ${isSaved ? "♧ REMOVE BOOKMARK" : "＋ SAVE THIS CHAPTER"}
      </button>

      ${chapter.sections.map((section, sectionIndex) => `
        <section>
          <h2>${escapeHTML(section[0])}</h2>
          ${section[1].split(/\n\s*\n/).map(paragraph =>
            `<p>${escapeHTML(paragraph)}</p>`
          ).join("")}
        </section>
      `).join("")}

      <div class="evidence-note">
        <strong>THE EVIDENCE DESK</strong>
        ${escapeHTML(chapter.evidence)}
      </div>

      <h2>Research and further reading</h2>
      <p>Use these starting points to investigate the subject further.
      Consult the original catalogue, manuscript edition or scholarly
      publication before relying on a particular interpretation.</p>

      <ul class="chapter-sources">
        ${chapter.sources.map(source => `
          <li><a href="${escapeHTML(source[1])}" target="_blank" rel="noopener">
            ${escapeHTML(source[0])} ↗
          </a></li>
        `).join("")}
      </ul>

      <p class="small-note">
        Historical note: this chapter is an educational introduction.
        Interpretations may change as new manuscript evidence and research
        become available.
      </p>
    `;

    $("#bookmarkChapter").addEventListener("click", () => {
      toggleBookmark(chapter.id);
      renderChapter(currentIndex);
      renderChapters();
    });

    readerList.querySelectorAll("button").forEach(button => {
      button.classList.toggle(
        "active",
        Number(button.dataset.index) === currentIndex
      );
    });

    const progress = ((currentIndex + 1) / chapters.length) * 100;
    $("#readerProgress").style.width = `${progress}%`;

    if (!read.includes(chapter.id)) {
      read.push(chapter.id);
      saveData();
      renderChapters();
    }

    $("#previousChapter").disabled = index === 0;
    $("#nextChapter").disabled = index === chapters.length - 1;

    $("#previousChapter").style.opacity = index === 0 ? ".35" : "1";
    $("#nextChapter").style.opacity =
      index === chapters.length - 1 ? ".35" : "1";
  }

  function openChapter(index) {
    if (index < 0 || index >= chapters.length) return;

    renderChapter(index);
    reader.classList.add("open");
    reader.setAttribute("aria-hidden", "false");
    document.body.classList.add("reader-open");

    renderReaderNavigation();
    reader.scrollTop = 0;
    readerContent.scrollIntoView({ block: "start" });
  }

  function closeReader() {
    reader.classList.remove("open");
    reader.setAttribute("aria-hidden", "true");
    document.body.classList.remove("reader-open");
    renderChapters();
  }

  function toggleBookmark(id) {
    if (saved.includes(id)) {
      saved = saved.filter(item => item !== id);
      notify("Chapter removed from your saved library.");
    } else {
      saved.push(id);
      notify("Chapter added to your saved library.");
    }
    saveData();
  }

  function showSaved() {
    if (saved.length === 0) {
      notify("You haven't saved any chapters yet.");
      return;
    }

    filter.value = "all";
    search.value = "";
    renderChapters();

    const savedSet = new Set(saved);
    grid.querySelectorAll(".chapter-card").forEach(card => {
      if (!savedSet.has(Number(card.dataset.id))) {
        card.hidden = true;
      }
    });

    $("#resultCount").textContent = `${saved.length} saved chapters`;
    $("#library").scrollIntoView();
    notify("Showing your saved chapters.");
  }

  function renderTimeline() {
    const events = [
      ["c. 3400–3000 BCE", "Early writing systems", "Early writing develops in Mesopotamia and Egypt in distinct historical settings."],
      ["First millennium BCE", "Ancient libraries and archives", "Royal, temple and scholarly collections preserve administrative and literary knowledge."],
      ["Last centuries BCE", "Enochic literary development", "Different Enochic writings develop and circulate in ancient Jewish literary settings."],
      ["Second Temple period", "Qumran manuscripts", "Manuscripts are copied and circulated in the world from which the Dead Sea Scrolls emerge."],
      ["1945", "Nag Hammadi codices", "Coptic codices are discovered in Upper Egypt."],
      ["1947 onward", "Dead Sea Scrolls discoveries", "Manuscripts from caves near Qumran become the subject of major archaeological and textual research."],
      ["Modern era", "Digital manuscript research", "Imaging, catalogues and conservation technology expand access to fragile documents."]
    ];

    $("#timelineItems").innerHTML = events.map(event => `
      <article class="timeline-item">
        <time>${escapeHTML(event[0])}</time>
        <h3>${escapeHTML(event[1])}</h3>
        <p>${escapeHTML(event[2])}</p>
      </article>
    `).join("");
  }

  function selectCollection(name) {
    filter.value = name;
    search.value = "";
    renderChapters();
    $("#library").scrollIntoView({ behavior: "smooth" });
  }

  $("#searchInput").addEventListener("input", renderChapters);
  $("#collectionFilter").addEventListener("change", renderChapters);

  document.querySelectorAll("[data-collection]").forEach(button => {
    button.addEventListener("click", () => {
      selectCollection(button.dataset.collection);
    });
  });

  $("#closeReader").addEventListener("click", closeReader);

  $("#previousChapter").addEventListener("click", () => {
    if (currentIndex > 0) openChapter(currentIndex - 1);
  });

  $("#nextChapter").addEventListener("click", () => {
    if (currentIndex < chapters.length - 1) openChapter(currentIndex + 1);
  });

  $("#savedButton").addEventListener("click", showSaved);

  $("#themeButton").addEventListener("click", () => {
    document.body.classList.toggle("light-mode");
    localStorage.setItem(
      "fs-light-mode",
      document.body.classList.contains("light-mode") ? "on" : "off"
    );
  });

  if (localStorage.getItem("fs-light-mode") === "on") {
    document.body.classList.add("light-mode");
  }

  $("#menuButton").addEventListener("click", () => {
    $("#navigation").classList.toggle("open");
  });

  $("#navigation").querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      $("#navigation").classList.remove("open");
    });
  });

  window.addEventListener("scroll", () => {
    const scrollable =
      document.documentElement.scrollHeight - window.innerHeight;

    const percentage = scrollable > 0
      ? (window.scrollY / scrollable) * 100
      : 0;

    $("#readingLine").style.width = `${percentage}%`;
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && reader.classList.contains("open")) {
      closeReader();
    }

    if (
      event.key === "/" &&
      !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName) &&
      !reader.classList.contains("open")
    ) {
      event.preventDefault();
      search.focus();
    }
  });

  saveData();
  renderChapters();
  renderTimeline();
})();
