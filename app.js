(() => {
  const RELEASES_REPO = "ajaydhavane/payday";
  const FALLBACK_URL = `https://github.com/${RELEASES_REPO}/releases/latest`;
  const API_URL = `https://api.github.com/repos/${RELEASES_REPO}/releases/latest`;
  const SUPPORT_EMAIL = "paydayapp.support@gmail.com";

  // Paste your free Web3Forms access key from https://web3forms.com/ to enable
  // direct in-page form submissions (no trackers, works on GitHub Pages).
  // While empty, the form gracefully falls back to a pre-filled email draft.
  const WEB3FORMS_ACCESS_KEY = "fe1dab13-4692-401b-871c-a47e2f0da4c6";

  // 1. Theme toggle (Light / OLED Dark)
  const root = document.documentElement;
  const savedTheme = localStorage.getItem("payday-theme");
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    const btn = document.getElementById("theme-toggle");
    if (btn) {
      const isDark = theme === "dark";
      btn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to OLED dark mode");
      btn.setAttribute("title", isDark ? "Switch to light mode" : "Switch to OLED dark mode");
      btn.textContent = isDark ? "☀" : "☾";
    }
  }

  applyTheme(savedTheme || (prefersDark ? "dark" : "light"));

  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      localStorage.setItem("payday-theme", next);
      applyTheme(next);
    });
  }

  // 2. Mobile Navigation Drawer
  const mobileToggle = document.getElementById("mobile-menu-toggle");
  const mobileNav = document.getElementById("mobile-nav");
  if (mobileToggle && mobileNav) {
    function setMobileOpen(open) {
      mobileNav.classList.toggle("is-open", open);
      mobileToggle.setAttribute("aria-expanded", String(open));
      mobileToggle.textContent = open ? "×" : "☰";
    }

    mobileToggle.addEventListener("click", () => {
      setMobileOpen(!mobileNav.classList.contains("is-open"));
    });

    mobileNav.querySelectorAll("a, button").forEach((el) => {
      el.addEventListener("click", () => setMobileOpen(false));
    });
  }

  // 2b. Active Navigation Highlighting (Click + Scrollspy on landing page)
  const navAnchorLinks = Array.from(
    document.querySelectorAll('.nav-links a[href^="#"], .mobile-nav-links a[href^="#"]')
  );
  const trackedIds = Array.from(
    new Set(
      navAnchorLinks
        .map((a) => (a.getAttribute("href") || "").slice(1))
        .filter((id) => id && document.getElementById(id))
    )
  );
  const trackedSections = trackedIds
    .map((id) => document.getElementById(id))
    .filter(Boolean)
    .sort((a, b) => a.offsetTop - b.offsetTop);

  if (trackedSections.length) {
    let activeId = null;
    let lockUntil = 0;
    let ticking = false;

    function setActiveNav(id) {
      if (id === activeId) return;
      activeId = id;
      navAnchorLinks.forEach((link) => {
        const isMatch = Boolean(id) && link.getAttribute("href") === `#${id}`;
        link.classList.toggle("active", isMatch);
        if (isMatch) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    }

    function updateActiveFromScroll() {
      ticking = false;
      if (Date.now() < lockUntil) return;

      const header = document.querySelector(".site-header");
      const headerHeight = header ? header.offsetHeight : 68;
      const scrollY = window.scrollY;
      const probeY = scrollY + headerHeight + 120;

      // If scrolled to the very bottom, highlight the last tracked section (e.g., FAQ)
      const nearBottom =
        window.innerHeight + scrollY >= document.documentElement.scrollHeight - 24;
      if (nearBottom) {
        setActiveNav(trackedSections[trackedSections.length - 1].id);
        return;
      }

      let current = null;
      for (const section of trackedSections) {
        if (probeY >= section.offsetTop) {
          current = section.id;
        }
      }
      setActiveNav(current);
    }

    navAnchorLinks.forEach((link) => {
      link.addEventListener("click", () => {
        const targetId = (link.getAttribute("href") || "").slice(1);
        if (trackedIds.includes(targetId)) {
          setActiveNav(targetId);
          lockUntil = Date.now() + 700;
        }
      });
    });

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(updateActiveFromScroll);
        }
      },
      { passive: true }
    );

    window.addEventListener("hashchange", () => {
      const hashId = window.location.hash.slice(1);
      if (trackedIds.includes(hashId)) {
        setActiveNav(hashId);
        lockUntil = Date.now() + 700;
      }
    });

    const initialHash = window.location.hash.slice(1);
    if (trackedIds.includes(initialHash)) {
      setActiveNav(initialHash);
    } else {
      updateActiveFromScroll();
    }
  }

  // 3. Fetch latest GitHub Release APK dynamically
  async function loadLatestRelease() {
    const versionEls = document.querySelectorAll("[data-release-version]");
    const downloadLinks = document.querySelectorAll("[data-release-download]");

    if (!versionEls.length && !downloadLinks.length) return;

    try {
      const res = await fetch(API_URL, { headers: { Accept: "application/vnd.github+json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      const tag = data.tag_name || "Latest";
      const assets = Array.isArray(data.assets) ? data.assets : [];
      const apkAsset = assets.find((a) => typeof a.name === "string" && a.name.endsWith(".apk"));

      versionEls.forEach((el) => {
        el.textContent = tag;
      });

      const downloadUrl = apkAsset && typeof apkAsset.browser_download_url === "string"
        ? apkAsset.browser_download_url
        : "";
      if (downloadUrl.startsWith(`https://github.com/${RELEASES_REPO}/releases/download/`)) {
        downloadLinks.forEach((el) => {
          el.setAttribute("href", downloadUrl);
        });
      }
    } catch {
      downloadLinks.forEach((el) => {
        if (!el.getAttribute("href")) el.setAttribute("href", FALLBACK_URL);
      });
    }
  }

  loadLatestRelease();

  // 4. Setup Guide Provider Tabs
  document.querySelectorAll("[data-tab-group]").forEach((group) => {
    const buttons = group.querySelectorAll("[data-tab-target]");
    const panels = group.querySelectorAll("[data-tab-panel]");

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-tab-target");
        buttons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("active", active);
          b.setAttribute("aria-selected", String(active));
        });
        panels.forEach((panel) => {
          panel.classList.toggle("active", panel.getAttribute("data-tab-panel") === target);
        });
      });
    });
  });

  // 6. Contact / Play Store Beta Request Modal
  const modal = document.getElementById("contact-modal");
  const modalClose = document.getElementById("contact-modal-close");
  const modalTitle = document.getElementById("contact-modal-title");
  const modalSub = document.getElementById("contact-modal-sub");
  const contactForm = document.getElementById("contact-form");
  const topicSelect = document.getElementById("contact-topic");
  const emailInput = document.getElementById("contact-email");
  const messageInput = document.getElementById("contact-message");
  const submitBtn = document.getElementById("contact-submit");
  const statusEl = document.getElementById("contact-status");

  if (modal && contactForm) {
    let lastFocused = null;

    function clearStatus() {
      if (!statusEl) return;
      statusEl.textContent = "";
      statusEl.className = "form-status";
    }

    function showStatus(type, text) {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.className = `form-status ${type}`;
    }

    function openModal(mode) {
      lastFocused = document.activeElement;
      clearStatus();

      if (mode === "beta") {
        if (modalTitle) modalTitle.textContent = "Request Play Store Beta Access";
        if (modalSub) modalSub.textContent = "Share the Google Play email you'd like added to the closed test.";
        if (topicSelect) topicSelect.value = "Play Store Closed Beta Invite";
        if (emailInput) emailInput.placeholder = "your-google-play@gmail.com";
        if (messageInput) {
          messageInput.required = false;
          messageInput.placeholder = "Optional: phone model or any notes...";
        }
        if (submitBtn) submitBtn.textContent = "Request Beta Invite";
      } else if (mode === "privacy") {
        if (modalTitle) modalTitle.textContent = "Privacy Question";
        if (modalSub) modalSub.textContent = "Ask anything about how Payday handles your data.";
        if (topicSelect) topicSelect.value = "Privacy Inquiry";
        if (emailInput) emailInput.placeholder = "you@example.com";
        if (messageInput) {
          messageInput.required = true;
          messageInput.placeholder = "What would you like to know?";
        }
        if (submitBtn) submitBtn.textContent = "Send Message";
      } else {
        if (modalTitle) modalTitle.textContent = "Get in touch";
        if (modalSub) modalSub.textContent = "Questions, missing billers, feedback, or Play Store Beta access.";
        if (topicSelect) topicSelect.value = "General Question / Feedback";
        if (emailInput) emailInput.placeholder = "you@example.com";
        if (messageInput) {
          messageInput.required = true;
          messageInput.placeholder = "Tell us what's on your mind...";
        }
        if (submitBtn) submitBtn.textContent = "Send Message";
      }

      modal.hidden = false;
      requestAnimationFrame(() => modal.classList.add("is-open"));
      document.body.classList.add("modal-open");
      if (emailInput) emailInput.focus();
    }

    function closeModal() {
      modal.classList.remove("is-open");
      document.body.classList.remove("modal-open");
      setTimeout(() => {
        if (!modal.classList.contains("is-open")) modal.hidden = true;
      }, 180);
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    }

    document.querySelectorAll("[data-open-contact]").forEach((trigger) => {
      trigger.addEventListener("click", (e) => {
        e.preventDefault();
        openModal(trigger.getAttribute("data-open-contact") || "general");
      });
    });

    if (modalClose) modalClose.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("is-open")) {
        closeModal();
      }
    });

    contactForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearStatus();

      const botcheckInput = contactForm.elements.namedItem("botcheck");
      if (botcheckInput && botcheckInput.checked) {
        contactForm.reset();
        showStatus("success", "Thanks! Your message has been sent. We'll get back to you soon.");
        return;
      }

      const topic = topicSelect ? topicSelect.value : "Payday Inquiry";
      const email = emailInput ? emailInput.value.trim() : "";
      const rawMessage = messageInput ? messageInput.value.trim() : "";
      const message = rawMessage || (topic === "Play Store Closed Beta Invite"
        ? `Please add ${email} to the Payday Google Play closed beta.`
        : "");

      if (!email) {
        showStatus("error", "Please enter your email address.");
        return;
      }

      if (!WEB3FORMS_ACCESS_KEY) {
        const subject = encodeURIComponent(`[Payday] ${topic}`);
        const body = encodeURIComponent(`From: ${email}\nTopic: ${topic}\n\n${message}`);
        window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
        showStatus(
          "success",
          `Opened your email app with a pre-filled draft to ${SUPPORT_EMAIL}. If nothing opened, copy the email below.`
        );
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending...";
      }

      try {
        const payload = {
          access_key: WEB3FORMS_ACCESS_KEY,
          subject: `[Payday] ${topic}`,
          from_name: "Payday Website",
          replyto: email,
          email,
          topic,
          message,
          botcheck: false,
        };

        const res = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();

        if (res.ok && data.success) {
          contactForm.reset();
          showStatus("success", "Thanks! Your message has been sent. We'll get back to you soon.");
        } else {
          throw new Error(data.message || "Submission failed");
        }
      } catch {
        showStatus(
          "error",
          `Couldn't send right now. Please email ${SUPPORT_EMAIL} directly (you can copy it below).`
        );
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = topic === "Play Store Closed Beta Invite" ? "Request Beta Invite" : "Send Message";
        }
      }
    });
  }

  // 7. Copy-to-Clipboard Buttons (Support email & Apps Script snippet)
  async function copyText(text, btn) {
    const orig = btn.textContent;
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = "Copied ✓";
    } catch {
      btn.textContent = "Select & copy";
    }
    setTimeout(() => {
      btn.textContent = orig;
    }, 1800);
  }

  document.querySelectorAll("[data-copy-text]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const text = btn.getAttribute("data-copy-text") || "";
      if (text) copyText(text, btn);
    });
  });

  document.querySelectorAll("[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-copy-target");
      const el = targetId ? document.getElementById(targetId) : null;
      if (el) copyText(el.textContent || "", btn);
    });
  });

  // 7. Screenshot Zoom Lightbox (with Light / OLED Dark sync & keyboard nav)
  const lightbox = document.getElementById("screenshot-lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxTitle = document.getElementById("lightbox-title");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const lightboxCounter = document.getElementById("lightbox-counter");
  const lightboxClose = document.getElementById("lightbox-close");
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");
  const lightboxTriggers = Array.from(document.querySelectorAll("[data-lightbox-trigger]"));

  if (lightbox && lightboxImg && lightboxTriggers.length) {
    let currentIndex = 0;
    let lastFocus = null;

    function getThemeSrc(trigger) {
      const isDark = root.getAttribute("data-theme") === "dark";
      return (isDark ? trigger.getAttribute("data-dark-src") : trigger.getAttribute("data-light-src"))
        || trigger.getAttribute("data-light-src")
        || "";
    }

    function renderLightboxSlide(idx) {
      currentIndex = (idx + lightboxTriggers.length) % lightboxTriggers.length;
      const trigger = lightboxTriggers[currentIndex];
      const title = trigger.getAttribute("data-lightbox-title") || "Payday Screenshot";
      const caption = trigger.getAttribute("data-lightbox-caption") || "";

      lightboxImg.src = getThemeSrc(trigger);
      lightboxImg.alt = title;
      if (lightboxTitle) lightboxTitle.textContent = title;
      if (lightboxCaption) lightboxCaption.textContent = caption;
      if (lightboxCounter) {
        lightboxCounter.textContent = `${currentIndex + 1} / ${lightboxTriggers.length}`;
      }
    }

    function openLightbox(idx) {
      lastFocus = document.activeElement;
      renderLightboxSlide(idx);
      lightbox.hidden = false;
      requestAnimationFrame(() => lightbox.classList.add("is-open"));
      document.body.classList.add("modal-open");
      if (lightboxClose) lightboxClose.focus();
    }

    function closeLightbox() {
      lightbox.classList.remove("is-open");
      document.body.classList.remove("modal-open");
      setTimeout(() => {
        if (!lightbox.classList.contains("is-open")) lightbox.hidden = true;
      }, 200);
      if (lastFocus && typeof lastFocus.focus === "function") {
        lastFocus.focus();
      }
    }

    lightboxTriggers.forEach((trigger, idx) => {
      trigger.addEventListener("click", () => openLightbox(idx));
    });

    if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
    if (lightboxPrev) lightboxPrev.addEventListener("click", () => renderLightboxSlide(currentIndex - 1));
    if (lightboxNext) lightboxNext.addEventListener("click", () => renderLightboxSlide(currentIndex + 1));

    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", (e) => {
      if (!lightbox.classList.contains("is-open")) return;
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") renderLightboxSlide(currentIndex - 1);
      else if (e.key === "ArrowRight") renderLightboxSlide(currentIndex + 1);
    });

    // Keep open lightbox image synced if user toggles theme
    if (themeBtn) {
      themeBtn.addEventListener("click", () => {
        if (lightbox.classList.contains("is-open")) {
          renderLightboxSlide(currentIndex);
        }
      });
    }
  }
})();
