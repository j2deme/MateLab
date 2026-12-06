(() => {
  const mainEl = document.getElementById("app-main");
  const tabsEl = document.getElementById("module-tabs");
  const visualToggleEl = document.getElementById("global-visual-toggle");
  const updateBannerEl = document.getElementById("update-banner");
  const applyUpdateBtn = document.getElementById("btn-apply-update");

  const MODULES = [
    {
      id: "fractions",
      label: "Fracciones",
      sections: [
        { id: "explore", icon: "🔍", label: "Explorar y Decimal" },
        { id: "ops", icon: "➕➖", label: "Suma y Resta" },
        { id: "factors", icon: "🧮", label: "Taller m.c.m. / m.c.d." },
        { id: "challenges", icon: "🏆", label: "Retos Tipo Guía" },
      ],
    },
  ];

  const appState = {
    activeModule: "fractions",
    visualStyle: "bar", // 'bar' | 'pizza'
    waitingWorker: null,
  };

  function renderTabs() {
    const mod =
      MODULES.find((m) => m.id === appState.activeModule) || MODULES[0];
    const currentSection = window.FractionLab
      ? window.FractionLab.state.tab
      : "explore";

    tabsEl.innerHTML = mod.sections
      .map((sec) => {
        const isActive = currentSection === sec.id;
        return `<button type="button" class="tab-btn ${isActive ? "active" : ""}" data-sec="${sec.id}" aria-pressed="${isActive}"><span class="tab-icon" aria-hidden="true">${sec.icon}</span><span class="tab-label">${sec.label}</span></button>`;
      })
      .join("");
  }

  function renderApp() {
    renderTabs();
    if (window.FractionLab) {
      window.FractionLab.render(mainEl, appState.visualStyle);
    }
  }

  function syncVisualButtons() {
    if (!visualToggleEl) return;
    visualToggleEl.querySelectorAll(".seg-btn").forEach((btn) => {
      const active = btn.dataset.visual === appState.visualStyle;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  function bindEvents() {
    if (visualToggleEl) {
      visualToggleEl.addEventListener("click", (e) => {
        const btn = e.target.closest(".seg-btn");
        if (!btn) return;
        const nextStyle = btn.dataset.visual;
        if (nextStyle === "bar" || nextStyle === "pizza") {
          appState.visualStyle = nextStyle;
          syncVisualButtons();
          renderApp();
        }
      });
    }

    if (tabsEl) {
      tabsEl.addEventListener("click", (e) => {
        const btn = e.target.closest(".tab-btn");
        if (!btn || !window.FractionLab) return;
        window.FractionLab.state.tab = btn.dataset.sec || "explore";
        renderApp();
      });
    }

    if (mainEl) {
      mainEl.addEventListener("click", (e) => {
        const actionEl = e.target.closest("[data-act]");
        if (!actionEl || !window.FractionLab) return;
        const handled = window.FractionLab.handleAction(
          actionEl,
          mainEl,
          appState.visualStyle,
        );
        if (handled) {
          renderTabs();
        }
      });

      mainEl.addEventListener("input", (e) => {
        if (!window.FractionLab) return;
        const inputEl = e.target.closest("[data-input]");
        if (!inputEl) return;
        window.FractionLab.handleInput(inputEl, mainEl, appState.visualStyle);
      });
    }

    if (applyUpdateBtn) {
      applyUpdateBtn.addEventListener("click", () => {
        if (appState.waitingWorker) {
          appState.waitingWorker.postMessage({ type: "SKIP_WAITING" });
        } else {
          window.location.reload();
        }
      });
    }
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;

    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    window.addEventListener("load", async () => {
      try {
        const reg = await navigator.serviceWorker.register("./sw.js", {
          scope: "./",
        });

        if (reg.waiting) {
          appState.waitingWorker = reg.waiting;
          updateBannerEl?.classList.remove("hidden");
        }

        reg.addEventListener("updatefound", () => {
          const installing = reg.installing;
          if (!installing) return;

          installing.addEventListener("statechange", () => {
            if (
              installing.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              appState.waitingWorker = installing;
              updateBannerEl?.classList.remove("hidden");
            }
          });
        });
      } catch (err) {
        console.warn("No se pudo registrar el Service Worker:", err);
      }
    });
  }

  bindEvents();
  syncVisualButtons();
  renderApp();
  registerServiceWorker();
})();
