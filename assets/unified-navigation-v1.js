(() => {
  const focusableSelector = "a[href],button:not([disabled]),summary,[tabindex]:not([tabindex='-1'])";
  const wiredHeaders = new WeakSet();
  const mobile = window.matchMedia("(max-width: 767px)");

  const ensureDetailMenuButton = (header) => {
    if (!header.classList.contains("detail-header") || header.querySelector(".menu-button")) return;
    const button = document.createElement("button");
    button.className = "menu-button";
    button.type = "button";
    button.setAttribute("aria-label", document.documentElement.lang === "ru" ? "Открыть меню" : "Menyunu aç");
    button.setAttribute("aria-expanded", "false");
    button.innerHTML = "<span></span><span></span>";
    header.append(button);
  };

  const moveLanguageSwitcher = (header) => {
    const switcher = document.querySelector("body > .language-switcher");
    if (switcher && !header.contains(switcher)) header.insertBefore(switcher, header.querySelector(".menu-button"));
  };

  const closeMenu = (header, returnFocus = false) => {
    const button = header.querySelector(".menu-button");
    const navigation = header.querySelector(".main-nav");
    if (!button || !navigation) return;
    navigation.classList.remove("is-open");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", document.documentElement.lang === "ru" ? "Открыть меню" : "Menyunu aç");
    document.body.classList.remove("unified-nav-open");
    if (returnFocus) button.focus({ preventScroll: true });
  };

  const wireHeader = (header) => {
    if (wiredHeaders.has(header)) return;
    ensureDetailMenuButton(header);
    moveLanguageSwitcher(header);

    const button = header.querySelector(".menu-button");
    const navigation = header.querySelector(".main-nav");
    if (!button || !navigation) return;

    /* The React homepage owns its button state. Static and model-detail
       headers use this shared controller. */
    if (!header.classList.contains("home-header")) {
      if (!navigation.id) navigation.id = "site-primary-navigation";
      button.setAttribute("aria-controls", navigation.id);
      button.addEventListener("click", () => {
        const opening = !navigation.classList.contains("is-open");
        navigation.classList.toggle("is-open", opening);
        button.setAttribute("aria-expanded", String(opening));
        button.setAttribute("aria-label", opening
          ? (document.documentElement.lang === "ru" ? "Закрыть меню" : "Menyunu bağla")
          : (document.documentElement.lang === "ru" ? "Открыть меню" : "Menyunu aç"));
        document.body.classList.toggle("unified-nav-open", opening);
        if (opening) window.requestAnimationFrame(() => navigation.querySelector(focusableSelector)?.focus({ preventScroll: true }));
      });
      navigation.addEventListener("click", (event) => {
        if (event.target.closest("a[href]")) closeMenu(header);
      });
    }

    wiredHeaders.add(header);
  };

  const start = () => {
    document.querySelectorAll(".site-header").forEach(wireHeader);

    const fitMenu = () => {
      const nav = document.querySelector(".site-header .main-nav.is-open");
      if (!mobile.matches || !nav) return;
      const bottom = nav.closest("header").getBoundingClientRect().bottom;
      nav.style.setProperty("--mobile-menu-height", Math.max(44, window.innerHeight - bottom) + "px");
    };
    document.addEventListener("click", event => {
      if (event.target.closest(".menu-button")) requestAnimationFrame(fitMenu);
    });
    window.addEventListener("resize", fitMenu);
    mobile.addEventListener("change", () => {
      const open = document.querySelector(".site-header:has(.main-nav.is-open) .menu-button");
      if (!mobile.matches && open) open.click();
    });

    // The widget arrives asynchronously from GTM and may be reattached by Next.
    // Style only the closed launcher. Its dialog and original handlers stay native.
    let watchedBar;
    const measureBar = () => {
      const rect = watchedBar?.getBoundingClientRect();
      const bottom = rect?.height && getComputedStyle(watchedBar).position === "fixed"
        ? Math.max(0, window.innerHeight - rect.top) + "px" : "env(safe-area-inset-bottom, 0px)";
      document.documentElement.style.setProperty("--chat-bottom", bottom);
    };
    const barObserver = new ResizeObserver(measureBar);
    const dockChat = () => {
      const host = document.getElementById("sz-chat");
      if (!mobile.matches || !host?.shadowRoot?.querySelector(".launch")) return;
      if (!host.hasAttribute("data-mobile-dock")) {
        const style = document.createElement("style");
        style.textContent = '@media (max-width:767px){.launch:not([hidden]){bottom:var(--chat-bottom,0px);left:0;right:0;width:100%;height:48px;padding:0 16px;justify-content:center;gap:8px;border-radius:0;box-shadow:none;border-top:1px solid #465155}.launch:not([hidden])>span{display:inline}.launch:hover{transform:none}}';
        host.shadowRoot.append(style);
        host.setAttribute("data-mobile-dock", "");
      }
      const bar = document.querySelector(".home-mobile-taskbar, .model-mobile-cta");
      if (bar !== watchedBar) {
        barObserver.disconnect();
        watchedBar = bar;
        if (bar) barObserver.observe(bar);
      }
      measureBar();
    };
    new MutationObserver(dockChat).observe(document.body, { childList: true });
    window.addEventListener("pageshow", dockChat);
    mobile.addEventListener("change", dockChat);
    dockChat();

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      const openHeader = [...document.querySelectorAll(".site-header")]
        .find((header) => header.querySelector(".main-nav.is-open"));
      if (openHeader) {
        event.preventDefault();
        if (mobile.matches && openHeader.classList.contains("home-header")) {
          const button = openHeader.querySelector(".menu-button");
          button.click();
          button.focus({ preventScroll: true });
        } else closeMenu(openHeader, true);
      }
    });

    document.addEventListener("click", (event) => {
      document.querySelectorAll(".unified-products-menu[open]").forEach((details) => {
        if (!details.contains(event.target)) details.removeAttribute("open");
      });
    });

    const observer = new MutationObserver(() => document.querySelectorAll(".site-header").forEach(wireHeader));
    observer.observe(document.documentElement, { childList: true, subtree: true });
    window.setTimeout(() => observer.disconnect(), 15000);
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
