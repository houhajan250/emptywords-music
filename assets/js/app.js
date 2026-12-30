(function () {
  "use strict";

  var CATEGORY_ORDER = ["hravá", "putování", "Moody", "instrumentální"];
  var CATEGORY_LABEL = {
    "putování": "Borrowed Voices",
    "hravá": "Playful",
    "Moody": "Moody",
    "instrumentální": "Instrumental"
  };
  var CATEGORY_TAGLINE = {
    "putování": "Narrated by whatever wasn't supposed to have a voice.",
    "hravá": "Jokes, nonsense, nothing too serious.",
    "Moody": "The sincere half — quiet or not.",
    "instrumentální": "Concepts. No words, just a mood."
  };
  var CATEGORY_ICON = {
    "putování": '<svg class="mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 18c3-4 4-10 7-12s6 2 7 6 4 4 4 8" stroke-dasharray="1 4.2" stroke-linecap="round"/></svg>',
    "hravá": '<svg class="mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M12 3v6M12 15v6M3 12h6M15 12h6M6 6l4 4M18 18l-4-4M18 6l-4 4M6 18l4-4" stroke-linecap="round"/></svg>',
    "Moody": '<svg class="mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M16 4a8 8 0 1 0 0 16 7 7 0 0 1 0-16Z" stroke-linejoin="round"/></svg>',
    "instrumentální": '<svg class="mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2 12h2l2-6 3 15 3-19 3 13 2-3h5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  var songsBySlug = {};
  var activeCategory = "all";
  var currentSlug = null;
  var currentPanel = null;
  var playOrder = [];

  var dock = document.getElementById("dock");
  var dockAudio = document.getElementById("dockAudio");
  var dockCover = document.getElementById("dockCover");
  var dockTitle = document.getElementById("dockTitle");
  var dockGenre = document.getElementById("dockGenre");

  function takeLabel(index) {
    return index === 0 ? "Main" : "Alt " + index;
  }

  function setLyrics(el, song) {
    if (song.lyrics) {
      el.className = "song-lyrics";
      el.textContent = song.lyrics;
    } else {
      el.className = "song-lyrics is-empty";
      el.textContent = "Instrumental track, no words.";
    }
  }

  function groupFor(song) {
    if (song.alternateTakes && song.alternateTakes.length) {
      return [song.slug].concat(song.alternateTakes);
    }
    if (song.alternateOf) {
      var primary = songsBySlug[song.alternateOf];
      return [primary.slug].concat(primary.alternateTakes || []);
    }
    return null;
  }

  function playSong(slug) {
    var song = songsBySlug[slug];
    if (!song) return;
    currentSlug = slug;
    dock.hidden = false;
    dockCover.src = song.cover;
    dockCover.alt = song.title;
    dockTitle.textContent = song.title;
    dockGenre.textContent = song.genre || "";
    dockAudio.src = song.audio;
    dockAudio.play().catch(function () {});

    updatePlayingHighlight();
    updateTakeButtons();
  }

  function primarySlugOf(slug) {
    var song = songsBySlug[slug];
    if (!song) return slug;
    return song.alternateOf || slug;
  }

  function buildPlayOrder() {
    playOrder = Array.prototype.map.call(
      document.querySelectorAll(".song-row"),
      function (row) { return row.dataset.slug; }
    );
  }

  function playNext() {
    if (!playOrder.length) return;
    var idx = playOrder.indexOf(primarySlugOf(currentSlug));
    var nextIdx = idx === -1 ? 0 : (idx + 1) % playOrder.length;
    playSong(playOrder[nextIdx]);
  }

  function updateTakeButtons() {
    document.querySelectorAll(".take-btn").forEach(function (btn) {
      btn.classList.toggle("is-current", btn.dataset.slug === currentSlug);
    });
  }

  function updatePlayingHighlight() {
    document.querySelectorAll(".song-row").forEach(function (row) {
      row.querySelector(".song-row-main").classList.toggle(
        "song-playing",
        row.dataset.slug === currentSlug
      );
    });
  }

  function closePanel(panel) {
    panel.classList.remove("is-open");
  }

  function toggleRow(song, panel) {
    var wasOpen = panel.classList.contains("is-open");
    if (currentPanel && currentPanel !== panel) closePanel(currentPanel);
    if (wasOpen) {
      closePanel(panel);
      currentPanel = null;
    } else {
      panel.classList.add("is-open");
      currentPanel = panel;
      playSong(song.slug);
    }
  }

  function buildRow(song) {
    var row = document.createElement("div");
    row.className = "song-row";
    row.dataset.slug = song.slug;

    var main = document.createElement("div");
    main.className = "song-row-main";

    var toggle = document.createElement("button");
    toggle.className = "song-row-toggle";
    toggle.setAttribute("aria-expanded", "false");

    var cover = document.createElement("img");
    cover.className = "song-cover";
    cover.src = song.cover;
    cover.alt = "";
    cover.loading = "lazy";

    var info = document.createElement("div");
    info.className = "song-info";
    var title = document.createElement("div");
    title.className = "song-title";
    title.textContent = song.title;
    var genre = document.createElement("div");
    genre.className = "song-genre";
    genre.textContent = song.genre || "";
    info.appendChild(title);
    info.appendChild(genre);

    var duration = document.createElement("div");
    duration.className = "song-duration";
    duration.textContent = song.duration || "";

    toggle.appendChild(cover);
    toggle.appendChild(info);
    toggle.appendChild(duration);

    var panel = document.createElement("div");
    panel.className = "song-panel";
    var lyrics = document.createElement("div");
    setLyrics(lyrics, song);
    panel.appendChild(lyrics);

    toggle.addEventListener("click", function () {
      var expanding = !panel.classList.contains("is-open");
      toggleRow(song, panel);
      toggle.setAttribute("aria-expanded", expanding ? "true" : "false");
    });

    main.appendChild(toggle);

    var group = groupFor(song);
    if (group && group.length > 1) {
      var takes = document.createElement("div");
      takes.className = "song-row-takes";
      group.forEach(function (gSlug, idx) {
        var gSong = songsBySlug[gSlug];
        var btn = document.createElement("button");
        btn.className = "take-btn" + (gSlug === song.slug ? " is-current" : "");
        btn.dataset.slug = gSlug;
        btn.textContent = takeLabel(idx);
        btn.addEventListener("click", function () {
          setLyrics(lyrics, gSong);
          playSong(gSlug);
        });
        takes.appendChild(btn);
      });
      main.appendChild(takes);
    }

    row.appendChild(main);
    row.appendChild(panel);
    return row;
  }

  function render(songs) {
    var container = document.getElementById("sections");
    container.innerHTML = "";

    CATEGORY_ORDER.forEach(function (cat) {
      if (activeCategory !== "all" && activeCategory !== cat) return;
      var items = songs.filter(function (s) {
        return s.category === cat && !s.alternateOf;
      });
      if (!items.length) return;

      var section = document.createElement("section");
      section.className = "category-section";

      var head = document.createElement("div");
      head.className = "category-head";
      head.innerHTML = (CATEGORY_ICON[cat] || "") +
        "<h2>" + CATEGORY_LABEL[cat] + "</h2>" +
        '<span class="count">' + items.length + "</span>";
      section.appendChild(head);

      if (CATEGORY_TAGLINE[cat]) {
        var tagline = document.createElement("p");
        tagline.className = "category-tagline";
        tagline.textContent = CATEGORY_TAGLINE[cat];
        section.appendChild(tagline);
      }

      items.forEach(function (song) {
        section.appendChild(buildRow(song));
      });

      container.appendChild(section);
    });

    buildPlayOrder();
  }

  function wireNav(songs) {
    var nav = document.getElementById("catNav");
    nav.addEventListener("click", function (e) {
      var btn = e.target.closest(".cat-pill");
      if (!btn) return;
      activeCategory = btn.dataset.cat;
      nav.querySelectorAll(".cat-pill").forEach(function (b) {
        b.classList.toggle("is-active", b === btn);
      });
      currentPanel = null;
      render(songs);
      updatePlayingHighlight();
    });
  }

  dockAudio.addEventListener("ended", playNext);

  fetch("data/songs.json", { cache: "no-store" })
    .then(function (r) { return r.json(); })
    .then(function (songs) {
      songs.forEach(function (s) { songsBySlug[s.slug] = s; });
      wireNav(songs);
      render(songs);
    });
})();
