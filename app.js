"use strict";

// Zero-dependency salon interaction layer:
// - Accessible service category filter tabs
// - Accessible mobile navigation drawer with Escape close & focus restore
// - Accessible booking request modal generating ready-to-send email/SMS links

(function () {
  const STUDIO_EMAIL = "hello@marlowehair.example";
  const STUDIO_SMS = "+15125550194";

  // Service category filter tabs
  const tabs = Array.from(document.querySelectorAll(".filter-tab"));
  const rows = Array.from(document.querySelectorAll(".service-row"));

  function applyFilter(category) {
    tabs.forEach((tab) => {
      const selected = tab.dataset.filter === category;
      tab.classList.toggle("active", selected);
      tab.setAttribute("aria-selected", selected ? "true" : "false");
    });
    rows.forEach((row) => {
      const match = category === "all" || row.dataset.category === category;
      row.hidden = !match;
    });
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => applyFilter(tab.dataset.filter || "all"));
    tab.addEventListener("keydown", (event) => {
      const idx = tabs.indexOf(tab);
      if (event.key === "ArrowRight") {
        const next = tabs[(idx + 1) % tabs.length];
        next.focus();
        applyFilter(next.dataset.filter || "all");
      } else if (event.key === "ArrowLeft") {
        const prev = tabs[(idx - 1 + tabs.length) % tabs.length];
        prev.focus();
        applyFilter(prev.dataset.filter || "all");
      }
    });
  });

  // Mobile drawer
  const menuToggle = document.getElementById("menu-toggle");
  const drawer = document.getElementById("mobile-drawer");
  const drawerBackdrop = document.getElementById("drawer-backdrop");
  const drawerClose = document.getElementById("drawer-close");

  function openDrawer() {
    drawer.hidden = false;
    drawerBackdrop.hidden = false;
    document.body.classList.add("overlay-open");
    drawer.setAttribute("aria-hidden", "false");
    menuToggle.setAttribute("aria-expanded", "true");
    drawerClose.focus();
  }

  function closeDrawer(restoreFocus) {
    if (drawer.hidden) return;
    drawer.hidden = true;
    drawerBackdrop.hidden = true;
    if (modal.hidden) document.body.classList.remove("overlay-open");
    drawer.setAttribute("aria-hidden", "true");
    menuToggle.setAttribute("aria-expanded", "false");
    if (restoreFocus) menuToggle.focus();
  }

  menuToggle.addEventListener("click", openDrawer);
  drawerClose.addEventListener("click", () => closeDrawer(true));
  drawerBackdrop.addEventListener("click", () => closeDrawer(true));
  document.querySelectorAll(".drawer-link").forEach((link) => {
    link.addEventListener("click", () => closeDrawer(false));
  });

  // Booking request modal
  const modal = document.getElementById("booking-modal");
  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalClose = document.getElementById("modal-close");
  const bookingForm = document.getElementById("booking-form");
  const bookingResult = document.getElementById("booking-result");
  const serviceSelect = document.getElementById("service-select");
  const nameInput = document.getElementById("client-name");
  const contactInput = document.getElementById("client-phone");
  const daySelect = document.getElementById("preferred-day");
  const notesInput = document.getElementById("client-notes");
  const errName = document.getElementById("err-name");
  const errContact = document.getElementById("err-contact");
  const resultSummary = document.getElementById("result-summary");
  const resultMailto = document.getElementById("result-mailto");
  const resultSms = document.getElementById("result-sms");
  const resultReset = document.getElementById("result-reset");

  let lastTrigger = null;

  function openBooking(preselectedService, trigger) {
    closeDrawer(false);
    lastTrigger = trigger || document.activeElement;
    if (preselectedService) {
      serviceSelect.value = preselectedService;
    }
    bookingForm.hidden = false;
    bookingResult.hidden = true;
    errName.textContent = "";
    errContact.textContent = "";
    modal.hidden = false;
    modalBackdrop.hidden = false;
    document.body.classList.add("overlay-open");
    nameInput.focus();
  }

  function closeBooking() {
    if (modal.hidden) return;
    modal.hidden = true;
    modalBackdrop.hidden = true;
    document.body.classList.remove("overlay-open");
    if (lastTrigger && typeof lastTrigger.focus === "function") {
      lastTrigger.focus();
    }
  }

  document.querySelectorAll("[data-open-booking]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openBooking(btn.getAttribute("data-open-booking") || "", btn);
    });
  });

  modalClose.addEventListener("click", closeBooking);
  modalBackdrop.addEventListener("click", closeBooking);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (!modal.hidden) closeBooking();
      else if (!drawer.hidden) closeDrawer(true);
    }
  });

  // Focus containment inside booking modal
  modal.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const focusables = Array.from(
      modal.querySelectorAll("a[href], button:not([disabled]), input, select, textarea")
    ).filter((el) => el.offsetParent !== null);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  bookingForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = nameInput.value.trim();
    const contact = contactInput.value.trim();
    let valid = true;

    errName.textContent = "";
    errContact.textContent = "";

    if (name.length < 2) {
      errName.textContent = "Please enter your name (at least 2 characters).";
      valid = false;
    }
    if (contact.length < 5) {
      errContact.textContent = "Please add a phone number or email so the studio can reply.";
      valid = false;
    }
    if (!valid) {
      (!name || name.length < 2 ? nameInput : contactInput).focus();
      return;
    }

    const service = serviceSelect.value;
    const day = daySelect.value;
    const notes = notesInput.value.trim();
    const lines = [
      `Hi Marlowe Hair Studio,`,
      ``,
      `I would like to request an appointment:`,
      `- Service: ${service}`,
      `- Preferred day: ${day}`,
      `- Name: ${name}`,
      `- Contact: ${contact}`,
    ];
    if (notes) lines.push(`- Notes: ${notes}`);
    const bodyText = lines.join("\n");
    const subject = `Appointment Request: ${service} — ${name}`;

    resultSummary.textContent = bodyText;
    resultMailto.setAttribute(
      "href",
      `mailto:${STUDIO_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`
    );
    resultSms.setAttribute("href", `sms:${STUDIO_SMS}?body=${encodeURIComponent(bodyText)}`);

    bookingForm.hidden = true;
    bookingResult.hidden = false;
    resultMailto.focus();
  });

  resultReset.addEventListener("click", () => {
    bookingResult.hidden = true;
    bookingForm.hidden = false;
    nameInput.focus();
  });
})();
