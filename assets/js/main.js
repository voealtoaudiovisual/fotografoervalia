/* ==========================================================================
   VOE ALTO AUDIOVISUAL — INTERATIVIDADE (TEMA, MENU, PORTFÓLIO E LIGHTBOX)
   Zero dependências externas · Compatível com GitHub Pages e abertura local
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     1. TEMA AUTOMÁTICO CONFORME O APARELHO + ALTERNADOR MANUAL DISCRETO
     ------------------------------------------------------------------------ */
  const THEME_KEY = "voealto-theme";
  const root = document.documentElement;
  const mediaDark = window.matchMedia("(prefers-color-scheme: dark)");

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    const btn = document.getElementById("theme-toggle");
    if (btn) {
      const label = theme === "dark" ? "Mudar para modo claro" : "Mudar para modo escuro";
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
    }
  }

  function getSavedTheme() {
    try {
      return localStorage.getItem(THEME_KEY);
    } catch (e) {
      return null;
    }
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {}
  }

  // Inicializa respeitando preferência salva ou tema do sistema
  const initialTheme = getSavedTheme() || (mediaDark.matches ? "dark" : "light");
  applyTheme(initialTheme);

  // Se o visitante não escolheu manualmente, acompanha mudanças do aparelho ao vivo
  if (mediaDark.addEventListener) {
    mediaDark.addEventListener("change", function (e) {
      if (!getSavedTheme()) {
        applyTheme(e.matches ? "dark" : "light");
      }
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    const themeBtn = document.getElementById("theme-toggle");
    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        saveTheme(next);
        applyTheme(next);
      });
    }

    /* ----------------------------------------------------------------------
       2. CABEÇALHO E MENU MOBILE ACESSÍVEL
       ---------------------------------------------------------------------- */
    const header = document.querySelector(".site-header");
    if (header) {
      window.addEventListener("scroll", function () {
        header.classList.toggle("scrolled", window.scrollY > 18);
      }, { passive: true });
    }

    const menuBtn = document.getElementById("menu-toggle");
    const drawer = document.getElementById("mobile-drawer");
    if (menuBtn && drawer) {
      function setDrawer(open) {
        menuBtn.setAttribute("aria-expanded", String(open));
        drawer.classList.toggle("open", open);
        document.body.style.overflow = open ? "hidden" : "";
      }

      menuBtn.addEventListener("click", function () {
        const isOpen = drawer.classList.contains("open");
        setDrawer(!isOpen);
      });

      drawer.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function () {
          setDrawer(false);
        });
      });

      window.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && drawer.classList.contains("open")) {
          setDrawer(false);
          menuBtn.focus();
        }
      });
    }

    /* ----------------------------------------------------------------------
       3. COMPONENTES DE PORTFÓLIO, VITRINES E LIGHTBOX
       ---------------------------------------------------------------------- */
    const data = window.VOE_ALTO;
    if (!data || !Array.isArray(data.projetos)) return;

    const allItems = data.projetos;

    function getVideoThumb(item) {
      return "https://i.ytimg.com/vi/" + item.youtubeId + "/hqdefault.jpg";
    }

    function escapeHtml(str) {
      return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function createCardElement(item, indexInList, openHandler) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "media-card";
      btn.setAttribute(
        "aria-label",
        (item.tipo === "video" ? "Assistir vídeo: " : "Ampliar foto: ") + item.titulo
      );

      const isVideo = item.tipo === "video";
      const thumbSrc = isVideo ? getVideoThumb(item) : item.thumb;
      const badgeClass = isVideo ? "media-badge media-badge-video" : "media-badge";
      const badgeText = isVideo ? (item.duracaoLabel || "Vídeo") : item.categoriaLabel;

      const playHtml = isVideo
        ? '<div class="play-overlay" aria-hidden="true"><span class="play-circle"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span></div>'
        : "";

      btn.innerHTML =
        '<div class="media-thumb">' +
          '<span class="' + badgeClass + '">' + escapeHtml(badgeText) + "</span>" +
          '<img src="' + escapeHtml(thumbSrc) + '" alt="' + escapeHtml(item.alt) + '" width="' + item.w + '" height="' + item.h + '" loading="lazy" decoding="async">' +
          playHtml +
        "</div>" +
        '<div class="media-caption">' +
          "<h3>" + escapeHtml(item.titulo) + "</h3>" +
          "<p>" + escapeHtml(item.subtitulo) + "</p>" +
        "</div>";

      // Fallback local caso vídeo seja aberto sem internet
      if (isVideo && item.fallbackThumb) {
        const img = btn.querySelector("img");
        if (img) {
          img.addEventListener("error", function () {
            if (img.dataset.fallbackApplied) return;
            img.dataset.fallbackApplied = "1";
            img.src = item.fallbackThumb;
          });
        }
      }

      btn.addEventListener("click", function () {
        openHandler(indexInList);
      });

      return btn;
    }

    /* ---- LIGHTBOX ÚNICO REUTILIZÁVEL ---- */
    let lightboxEl = null;
    let activeList = [];
    let activeIndex = 0;
    let lastFocused = null;

    function ensureLightbox() {
      if (lightboxEl) return lightboxEl;
      const div = document.createElement("div");
      div.className = "lightbox";
      div.id = "voealto-lightbox";
      div.setAttribute("role", "dialog");
      div.setAttribute("aria-modal", "true");
      div.setAttribute("aria-label", "Visualização ampliada do portfólio");
      div.innerHTML =
        '<button type="button" class="lightbox-btn lightbox-close" id="lb-close" aria-label="Fechar visualização">' +
          '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>' +
        "</button>" +
        '<div class="lightbox-dialog">' +
          '<div class="lightbox-stage" id="lb-stage"></div>' +
          '<div class="lightbox-bar">' +
            '<div class="lightbox-info">' +
              '<h3 id="lb-title"></h3>' +
              '<p id="lb-subtitle"></p>' +
            "</div>" +
            '<div class="lightbox-controls">' +
              '<a id="lb-ext" class="btn btn-sm btn-primary" href="#" target="_blank" rel="noopener noreferrer" style="display:none">Abrir no YouTube</a>' +
              '<button type="button" class="lightbox-btn" id="lb-prev" aria-label="Anterior">' +
                '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>' +
              "</button>" +
              '<button type="button" class="lightbox-btn" id="lb-next" aria-label="Próximo">' +
                '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>' +
              "</button>" +
            "</div>" +
          "</div>" +
        "</div>";

      document.body.appendChild(div);
      lightboxEl = div;

      div.addEventListener("click", function (e) {
        if (e.target === div) closeLightbox();
      });
      div.querySelector("#lb-close").addEventListener("click", closeLightbox);
      div.querySelector("#lb-prev").addEventListener("click", function () {
        stepLightbox(-1);
      });
      div.querySelector("#lb-next").addEventListener("click", function () {
        stepLightbox(1);
      });

      // Suporte a teclado e deslize (swipe) no celular
      window.addEventListener("keydown", function (e) {
        if (!lightboxEl || !lightboxEl.classList.contains("open")) return;
        if (e.key === "Escape") closeLightbox();
        if (e.key === "ArrowLeft") stepLightbox(-1);
        if (e.key === "ArrowRight") stepLightbox(1);
      });

      let touchStartX = 0;
      div.addEventListener("touchstart", function (e) {
        touchStartX = e.changedTouches[0].screenX;
      }, { passive: true });
      div.addEventListener("touchend", function (e) {
        const diff = e.changedTouches[0].screenX - touchStartX;
        if (Math.abs(diff) > 50) {
          stepLightbox(diff < 0 ? 1 : -1);
        }
      }, { passive: true });

      return div;
    }

    function renderLightboxItem() {
      const item = activeList[activeIndex];
      if (!item) return;

      const stage = lightboxEl.querySelector("#lb-stage");
      const title = lightboxEl.querySelector("#lb-title");
      const sub = lightboxEl.querySelector("#lb-subtitle");
      const ext = lightboxEl.querySelector("#lb-ext");
      const prevBtn = lightboxEl.querySelector("#lb-prev");
      const nextBtn = lightboxEl.querySelector("#lb-next");

      title.textContent = item.titulo;
      sub.textContent = item.categoriaLabel + " · " + item.subtitulo + " (" + (activeIndex + 1) + " de " + activeList.length + ")";

      const showNav = activeList.length > 1;
      prevBtn.style.display = showNav ? "inline-flex" : "none";
      nextBtn.style.display = showNav ? "inline-flex" : "none";

      if (item.tipo === "video") {
        ext.href = item.youtubeUrl;
        ext.style.display = "inline-flex";

        const isFileProtocol = window.location.protocol === "file:";
        if (isFileProtocol) {
          stage.innerHTML =
            '<div class="lightbox-file-fallback">' +
              '<img src="' + escapeHtml(item.fallbackThumb || getVideoThumb(item)) + '" alt="' + escapeHtml(item.alt) + '">' +
              '<div class="lightbox-file-fallback-body">' +
                "<h3>" + escapeHtml(item.titulo) + "</h3>" +
                "<p>Como o site foi aberto direto da pasta do computador, clique abaixo para assistir no YouTube. Quando publicado no GitHub Pages (ou na prévia local), o vídeo toca direto aqui dentro.</p>" +
                '<a class="btn btn-primary" href="' + escapeHtml(item.youtubeUrl) + '" target="_blank" rel="noopener noreferrer">Assistir vídeo no YouTube</a>' +
              "</div>" +
            "</div>";
        } else {
          const startParam = item.start ? "&start=" + item.start : "";
          const embedSrc = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(item.youtubeId) + "?autoplay=1&rel=0" + startParam;
          stage.innerHTML =
            '<div class="lightbox-video-wrap">' +
              '<iframe src="' + embedSrc + '" title="' + escapeHtml(item.titulo) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>' +
            "</div>";
        }
      } else {
        ext.style.display = "none";
        stage.innerHTML =
          '<img src="' + escapeHtml(item.full) + '" alt="' + escapeHtml(item.alt) + '" width="' + (item.fullW || item.w) + '" height="' + (item.fullH || item.h) + '">';
      }
    }

    function openLightbox(list, index) {
      ensureLightbox();
      lastFocused = document.activeElement;
      activeList = list;
      activeIndex = index;
      renderLightboxItem();
      lightboxEl.classList.add("open");
      document.body.style.overflow = "hidden";
      lightboxEl.querySelector("#lb-close").focus();
    }

    function closeLightbox() {
      if (!lightboxEl) return;
      lightboxEl.classList.remove("open");
      lightboxEl.querySelector("#lb-stage").innerHTML = "";
      document.body.style.overflow = "";
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    }

    function stepLightbox(delta) {
      if (!activeList.length) return;
      activeIndex = (activeIndex + delta + activeList.length) % activeList.length;
      renderLightboxItem();
    }

    /* ---- VITRINES ESTÁTICAS / FILTRADAS POR PÁGINA (HOME E PÁGINAS SEO) ---- */
    document.querySelectorAll("[data-gallery]").forEach(function (grid) {
      const mode = grid.getAttribute("data-gallery");
      const catsAttr = grid.getAttribute("data-categories") || "";
      const limit = parseInt(grid.getAttribute("data-limit") || "0", 10);
      const cats = catsAttr ? catsAttr.split(",").map(function (s) { return s.trim(); }) : [];

      let list = allItems.filter(function (it) {
        if (mode === "featured") return Boolean(it.destaque);
        if (cats.length) return cats.indexOf(it.categoria) !== -1;
        return true;
      });

      if (limit > 0) list = list.slice(0, limit);

      grid.innerHTML = "";
      list.forEach(function (item, idx) {
        grid.appendChild(createCardElement(item, idx, function (i) {
          openLightbox(list, i);
        }));
      });
    });

    /* ---- PÁGINA DO PORTFÓLIO COMPLETO COM FILTROS COMBINÁVEIS ---- */
    const portfolioRoot = document.getElementById("portfolio-app");
    if (portfolioRoot) {
      const catWrap = document.getElementById("filter-categories");
      const typeWrap = document.getElementById("filter-types");
      const gridEl = document.getElementById("portfolio-grid");
      const countEl = document.getElementById("portfolio-count");
      const clearBtn = document.getElementById("portfolio-clear");

      let selectedCat = "todos";
      let selectedType = "todos";

      // Lê parâmetros da URL para links compartilháveis (?categoria=casamentos&midia=video)
      try {
        const params = new URLSearchParams(window.location.search);
        const urlCat = params.get("categoria");
        const urlType = params.get("midia");
        if (urlCat && data.categorias.some(function (c) { return c.id === urlCat; })) {
          selectedCat = urlCat;
        }
        if (urlType === "foto" || urlType === "video") {
          selectedType = urlType;
        }
      } catch (e) {}

      function syncUrl() {
        try {
          if (window.location.protocol === "file:") return;
          const url = new URL(window.location.href);
          if (selectedCat !== "todos") url.searchParams.set("categoria", selectedCat);
          else url.searchParams.delete("categoria");
          if (selectedType !== "todos") url.searchParams.set("midia", selectedType);
          else url.searchParams.delete("midia");
          window.history.replaceState({}, "", url.toString());
        } catch (e) {}
      }

      function renderFilterButtons() {
        if (catWrap) {
          catWrap.innerHTML = "";
          data.categorias.forEach(function (cat) {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "filter-pill" + (selectedCat === cat.id ? " active" : "");
            b.setAttribute("aria-pressed", String(selectedCat === cat.id));
            b.textContent = cat.label;
            b.addEventListener("click", function () {
              selectedCat = cat.id;
              syncUrl();
              renderAll();
            });
            catWrap.appendChild(b);
          });
        }

        if (typeWrap) {
          const types = [
            { id: "todos", label: "Tudo (Fotos e Vídeos)" },
            { id: "foto", label: "Apenas Fotos" },
            { id: "video", label: "Apenas Vídeos" }
          ];
          typeWrap.innerHTML = "";
          types.forEach(function (tp) {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "filter-pill" + (selectedType === tp.id ? " active" : "");
            b.setAttribute("aria-pressed", String(selectedType === tp.id));
            b.textContent = tp.label;
            b.addEventListener("click", function () {
              selectedType = tp.id;
              syncUrl();
              renderAll();
            });
            typeWrap.appendChild(b);
          });
        }
      }

      function renderPortfolioGrid() {
        const filtered = allItems.filter(function (item) {
          const matchCat = selectedCat === "todos" || item.categoria === selectedCat;
          const matchType = selectedType === "todos" || item.tipo === selectedType;
          return matchCat && matchType;
        });

        const hasActiveFilters = selectedCat !== "todos" || selectedType !== "todos";
        if (clearBtn) {
          clearBtn.style.display = hasActiveFilters ? "inline-flex" : "none";
        }

        if (countEl) {
          const total = filtered.length;
          countEl.textContent =
            total === 0
              ? "Nenhum trabalho encontrado com essa combinação."
              : total === 1
                ? "Exibindo 1 trabalho"
                : "Exibindo " + total + " trabalhos";
        }

        gridEl.innerHTML = "";
        if (filtered.length === 0) {
          const empty = document.createElement("div");
          empty.className = "empty-state";
          empty.style.gridColumn = "1 / -1";
          empty.innerHTML =
            "<h3>Ainda não publicamos um item com essa combinação aqui</h3>" +
            "<p>Você pode limpar os filtros para ver todos os trabalhos, conferir nossos vídeos mais recentes no YouTube e Instagram, ou chamar no WhatsApp para receber exemplos sob medida.</p>" +
            '<div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">' +
              '<button type="button" class="btn btn-primary" id="empty-reset">Ver todos os trabalhos</button>' +
              '<a class="btn btn-outline" href="' + data.site.youtube + '" target="_blank" rel="noopener noreferrer">Abrir canal no YouTube</a>' +
            "</div>";
          gridEl.appendChild(empty);
          empty.querySelector("#empty-reset").addEventListener("click", function () {
            selectedCat = "todos";
            selectedType = "todos";
            syncUrl();
            renderAll();
          });
          return;
        }

        filtered.forEach(function (item, idx) {
          gridEl.appendChild(createCardElement(item, idx, function (i) {
            openLightbox(filtered, i);
          }));
        });
      }

      function renderAll() {
        renderFilterButtons();
        renderPortfolioGrid();
      }

      if (clearBtn) {
        clearBtn.addEventListener("click", function () {
          selectedCat = "todos";
          selectedType = "todos";
          syncUrl();
          renderAll();
        });
      }

      renderAll();
    }
  });
})();
