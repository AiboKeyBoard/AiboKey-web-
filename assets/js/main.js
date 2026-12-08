(() => {
  const GITHUB_OWNER = "AiboKeyBoard";
  const GITHUB_REPO = "AiboKeyboard";
  const APK_ASSET_NAME = "aibokey.apk";
  const RELEASE_DOWNLOAD_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest/download/${APK_ASSET_NAME}`;
  const RELEASE_API_URL = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
  const LANG_KEY = "aibokey.lang";

  const dict = window.AIBOKEY_I18N || { en: {}, si: {} };

  function detectLang() {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === "en" || saved === "si") return saved;
    const nav = (navigator.language || "").toLowerCase();
    return nav.startsWith("si") ? "si" : "en";
  }

  function t(lang, key, vars = {}) {
    const table = dict[lang] || dict.en;
    let value = table[key] || dict.en[key] || key;
    Object.entries(vars).forEach(([name, val]) => {
      value = value.replaceAll(`{${name}}`, String(val));
    });
    return value;
  }

  function applyLang(lang) {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (!key) return;
      el.textContent = t(lang, key);
    });

    const titleKey = document.body.dataset.titleKey || "documentTitle";
    document.title = t(lang, titleKey);

    document.querySelectorAll("[data-lang]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.getAttribute("data-lang") === lang));
    });

    localStorage.setItem(LANG_KEY, lang);
    window.__aibokeyLang = lang;
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "";
    const mb = bytes / (1024 * 1024);
    return `${mb >= 10 ? mb.toFixed(0) : mb.toFixed(1)} MB`;
  }

  function setDownloadReady({ url, version, sizeLabel }) {
    const buttons = [
      document.getElementById("download-btn"),
      ...document.querySelectorAll("[data-download-mirror]"),
    ].filter(Boolean);

    buttons.forEach((btn) => {
      btn.href = url;
      btn.classList.remove("is-disabled");
      btn.removeAttribute("aria-disabled");
      if (btn.id === "download-btn" || btn.hasAttribute("data-download-mirror")) {
        btn.setAttribute("download", APK_ASSET_NAME);
        btn.rel = "noopener noreferrer";
      }
    });

    const versionEl = document.getElementById("download-version");
    const sizeEl = document.getElementById("download-size");
    if (versionEl) {
      versionEl.dataset.i18n = "hero.version";
      versionEl.dataset.i18nVersion = version;
      versionEl.textContent = t(window.__aibokeyLang || "en", "hero.version", { version });
    }
    if (sizeEl && sizeLabel) {
      sizeEl.hidden = false;
      sizeEl.textContent = sizeLabel;
    }
  }

  function setDownloadComingSoon() {
    const buttons = [
      document.getElementById("download-btn"),
      ...document.querySelectorAll("[data-download-mirror]"),
    ].filter(Boolean);

    buttons.forEach((btn) => {
      btn.href = "#download";
      btn.classList.add("is-disabled");
      btn.setAttribute("aria-disabled", "true");
      btn.removeAttribute("download");
    });

    const versionEl = document.getElementById("download-version");
    const sizeEl = document.getElementById("download-size");
    if (versionEl) {
      versionEl.dataset.i18n = "hero.comingSoon";
      delete versionEl.dataset.i18nVersion;
      versionEl.textContent = t(window.__aibokeyLang || "en", "hero.comingSoon");
    }
    if (sizeEl) {
      sizeEl.hidden = true;
      sizeEl.textContent = "";
    }
  }

  async function loadLatestRelease() {
    const downloadBtn = document.getElementById("download-btn");
    if (!downloadBtn) return;

    setDownloadComingSoon();

    try {
      const res = await fetch(RELEASE_API_URL, {
        headers: { Accept: "application/vnd.github+json" },
      });
      if (!res.ok) return;

      const data = await res.json();
      const assets = Array.isArray(data.assets) ? data.assets : [];
      const apk =
        assets.find((a) => a.name === APK_ASSET_NAME) ||
        assets.find((a) => String(a.name || "").toLowerCase().endsWith(".apk"));

      if (!apk || !apk.browser_download_url) return;

      const version = String(data.tag_name || data.name || "").replace(/^v/i, "") || "latest";
      setDownloadReady({
        url: apk.browser_download_url || RELEASE_DOWNLOAD_URL,
        version,
        sizeLabel: formatBytes(apk.size),
      });
    } catch {
      setDownloadComingSoon();
    }
  }

  function setupHeader() {
    const header = document.querySelector("[data-header]");
    const menuBtn = document.querySelector("[data-menu-btn]");
    const mobileNav = document.querySelector("[data-mobile-nav]");

    const onScroll = () => {
      if (!header) return;
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    if (menuBtn && mobileNav) {
      menuBtn.addEventListener("click", () => {
        const open = mobileNav.classList.toggle("is-open");
        mobileNav.hidden = !open;
        menuBtn.setAttribute("aria-expanded", String(open));
      });

      mobileNav.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          mobileNav.classList.remove("is-open");
          mobileNav.hidden = true;
          menuBtn.setAttribute("aria-expanded", "false");
        });
      });
    }
  }

  function setupLangToggle() {
    document.querySelectorAll("[data-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lang = btn.getAttribute("data-lang");
        if (lang === "en" || lang === "si") applyLang(lang);
        const versionEl = document.getElementById("download-version");
        if (versionEl?.dataset.i18nVersion) {
          versionEl.textContent = t(lang, "hero.version", {
            version: versionEl.dataset.i18nVersion,
          });
        }
      });
    });
  }

  function setupReveal() {
    const nodes = document.querySelectorAll(".reveal");
    if (!nodes.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      nodes.forEach((n) => n.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );
    nodes.forEach((n) => io.observe(n));
  }

  const lang = detectLang();
  applyLang(lang);
  setupHeader();
  setupLangToggle();
  setupReveal();
  loadLatestRelease();
})();
