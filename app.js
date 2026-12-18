(() => {
  "use strict";

  const SERVICES = [
    { id: "sisanje", name: "Šišanje", price: 12, promo: "NE", basePrice: 12 },
    { id: "farbanje", name: "Farbanje", price: 40, promo: "DA", basePrice: 40 },
    { id: "pranje-feniranje", name: "Pranje i feniranje", price: 10, promo: "NE", basePrice: 10 },
  ];

  const VOUCHER_OPTIONS = [
    { id: "v-sisanje", label: "Šišanje", price: 12 },
    { id: "v-farbanje", label: "Farbanje", price: 40 },
    { id: "v-feniranje", label: "Pranje i feniranje", price: 10 },
    { id: "v-komplet-1", label: "Šišanje + Pranje i feniranje", price: 22 },
    { id: "v-komplet-2", label: "Farbanje + Šišanje + Pranje i feniranje", price: 62 },
  ];

  const GALLERY_ITEMS = [
    {
      src: "assets/img/01-salon-pregled.webp",
      fallback: "assets/img/01-salon-pregled.jpg",
      title: "Pregled salona",
      desc: "Svijetao, miran prostor s radnim mjestima, recepcijom i zonom pranja.",
    },
    {
      src: "assets/img/02-salon-radna-mjesta.webp",
      fallback: "assets/img/02-salon-radna-mjesta.jpg",
      title: "Lijeva radna zona",
      desc: "Ogledalo, uredna radna ploha i udobna frizerska stolica.",
    },
    {
      src: "assets/img/03-salon-stolice-prozor.webp",
      fallback: "assets/img/03-salon-stolice-prozor.jpg",
      title: "Radna mjesta uz prozor",
      desc: "Prirodno dnevno svjetlo za precizno nijansiranje i završni izgled kose.",
    },
    {
      src: "assets/img/04-salon-pranje-kose.webp",
      fallback: "assets/img/04-salon-pranje-kose.jpg",
      title: "Zona za pranje kose",
      desc: "Odvojen kutak za opuštanje, pranje i njegu kose.",
    },
    {
      src: "assets/img/05-salon-recepcija.webp",
      fallback: "assets/img/05-salon-recepcija.jpg",
      title: "Recepcija i pult",
      desc: "Doček gostiju, savjetovanje i preuzimanje poklon-bonova.",
    },
    {
      src: "assets/img/06-salon-dolazak-ulaz.webp",
      fallback: "assets/img/06-salon-dolazak-ulaz.jpg",
      title: "Dolazak u salon",
      desc: "Pogled pri ulasku — topao i uredan ambijent od prvog koraka.",
    },
    {
      src: "assets/img/07-salon-vanjski-ulaz.webp",
      fallback: "assets/img/07-salon-vanjski-ulaz.jpg",
      title: "Vanjski ulaz",
      desc: "Koprivnička 28, 42230 Ludbreg — jednostavan dolazak i jasan ulaz.",
    },
  ];

  const MONTHS_HR = [
    "siječanj", "veljača", "ožujak", "travanj", "svibanj", "lipanj",
    "srpanj", "kolovoz", "rujan", "listopad", "studeni", "prosinac",
  ];

  const formatEur = (n) => n.toFixed(2).replace(".", ",") + " EUR";

  const formatDateHr = (dateObj) => {
    const d = String(dateObj.getDate()).padStart(2, "0");
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const y = dateObj.getFullYear();
    return d + ". " + m + ". " + y + ".";
  };

  /* Mobile Menu */
  const menuToggle = document.getElementById("menu-toggle");
  const navLinks = document.getElementById("nav-links");
  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(open));
    });
    navLinks.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        navLinks.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* Booking State */
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const findNextOpenDay = (start) => {
    const d = new Date(start);
    d.setDate(d.getDate() + 1);
    while (d.getDay() === 0) {
      d.setDate(d.getDate() + 1);
    }
    return d;
  };

  const state = {
    selectedServices: new Set(["sisanje"]),
    viewYear: today.getFullYear(),
    viewMonth: today.getMonth(),
    selectedDate: findNextOpenDay(today),
    selectedSlot: null,
    activeBooking: null,
    editingCode: null,
  };

  // Ensure initial calendar month matches selectedDate
  state.viewYear = state.selectedDate.getFullYear();
  state.viewMonth = state.selectedDate.getMonth();

  const serviceListEl = document.getElementById("booking-services");
  const calMonthEl = document.getElementById("cal-month");
  const calDaysEl = document.getElementById("cal-days");
  const calPrevBtn = document.getElementById("cal-prev");
  const calNextBtn = document.getElementById("cal-next");
  const slotsGridEl = document.getElementById("slots-grid");
  const slotsDateLabelEl = document.getElementById("slots-date-label");
  const sumServicesEl = document.getElementById("sum-services");
  const sumDateEl = document.getElementById("sum-date");
  const sumSlotEl = document.getElementById("sum-slot");
  const sumTotalEl = document.getElementById("sum-total");
  const bookingFormEl = document.getElementById("booking-form");
  const bookingErrorEl = document.getElementById("booking-error");
  const bookingConfirmEl = document.getElementById("booking-confirm");
  const editNoticeEl = document.getElementById("edit-notice");

  const BOOKED_KEY = "vanna-style-demo-rezervirani-termini";
  const slotKey = (dateObj, time) => {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d + "_" + time;
  };
  const loadBooked = () => {
    try {
      const raw = window.sessionStorage.getItem(BOOKED_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch (e) {
      return new Set();
    }
  };
  const bookedSlots = loadBooked();
  const saveBooked = () => {
    try { window.sessionStorage.setItem(BOOKED_KEY, JSON.stringify(Array.from(bookedSlots))); } catch (e) {}
  };
  const isBooked = (dateObj, time) => bookedSlots.has(slotKey(dateObj, time));
  const releaseBooking = (booking) => {
    if (booking && booking.key) {
      bookedSlots.delete(booking.key);
      saveBooked();
    }
  };

  const getSlotsForDate = (dateObj) => {
    const dow = dateObj.getDay();
    if (dow === 0) return [];
    const hours = dow === 6
      ? ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00"]
      : ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"];
    const seed = dateObj.getDate() + dateObj.getMonth() * 7;
    const busyIdx1 = seed % hours.length;
    const busyIdx2 = (seed + 3) % hours.length;
    return hours.map((time, idx) => ({
      time,
      busy: idx === busyIdx1 || idx === busyIdx2 || isBooked(dateObj, time),
    }));
  };

  const pickFirstFreeSlot = (dateObj) => {
    const slots = getSlotsForDate(dateObj);
    const free = slots.find((s) => !s.busy);
    return free ? free.time : null;
  };

  state.selectedSlot = pickFirstFreeSlot(state.selectedDate);

  const renderServices = () => {
    if (!serviceListEl) return;
    serviceListEl.innerHTML = "";
    SERVICES.forEach((srv) => {
      const selected = state.selectedServices.has(srv.id);
      const label = document.createElement("label");
      label.className = "service-chip" + (selected ? " selected" : "");
      label.innerHTML =
        '<input type="checkbox" value="' + srv.id + '"' + (selected ? " checked" : "") + ">" +
        '<span class="service-chip-name">' + srv.name + "</span>" +
        '<span class="service-chip-price">' + formatEur(srv.price) + "</span>";
      const input = label.querySelector("input");
      input.addEventListener("change", () => {
        if (input.checked) {
          state.selectedServices.add(srv.id);
        } else {
          state.selectedServices.delete(srv.id);
        }
        renderServices();
        renderSummary();
      });
      serviceListEl.appendChild(label);
    });
  };

  const renderCalendar = () => {
    if (!calDaysEl || !calMonthEl) return;
    calMonthEl.textContent = MONTHS_HR[state.viewMonth] + " " + state.viewYear + ".";

    const isCurrentMonth =
      state.viewYear === today.getFullYear() && state.viewMonth === today.getMonth();
    const maxDate = new Date(today.getFullYear(), today.getMonth() + 2, 1);
    const isMaxMonth =
      state.viewYear === maxDate.getFullYear() && state.viewMonth === maxDate.getMonth();

    if (calPrevBtn) calPrevBtn.disabled = isCurrentMonth;
    if (calNextBtn) calNextBtn.disabled = isMaxMonth;

    calDaysEl.innerHTML = "";
    const firstOfMonth = new Date(state.viewYear, state.viewMonth, 1);
    const startOffset = (firstOfMonth.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(state.viewYear, state.viewMonth + 1, 0).getDate();

    for (let i = 0; i < startOffset; i++) {
      const empty = document.createElement("span");
      empty.className = "cal-day empty";
      calDaysEl.appendChild(empty);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(state.viewYear, state.viewMonth, day);
      const isPast = d < today;
      const isSunday = d.getDay() === 0;
      const isSelected =
        state.selectedDate &&
        d.getFullYear() === state.selectedDate.getFullYear() &&
        d.getMonth() === state.selectedDate.getMonth() &&
        d.getDate() === state.selectedDate.getDate();

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-day" + (isSelected ? " selected" : "");
      btn.textContent = String(day);
      btn.disabled = isPast || isSunday;
      if (isSunday) {
        btn.title = "Nedjelja — zatvoreno";
        btn.setAttribute("aria-label", day + ". nedjelja, zatvoreno");
      } else {
        btn.setAttribute("aria-label", formatDateHr(d));
      }
      btn.addEventListener("click", () => {
        state.selectedDate = d;
        state.selectedSlot = pickFirstFreeSlot(d);
        renderCalendar();
        renderSlots();
        renderSummary();
      });
      calDaysEl.appendChild(btn);
    }
  };

  const renderSlots = () => {
    if (!slotsGridEl || !slotsDateLabelEl) return;
    slotsDateLabelEl.textContent = formatDateHr(state.selectedDate);
    const slots = getSlotsForDate(state.selectedDate);
    slotsGridEl.innerHTML = "";
    slots.forEach((slot) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "slot-btn" + (state.selectedSlot === slot.time ? " selected" : "");
      btn.disabled = slot.busy;
      const bookedHere = isBooked(state.selectedDate, slot.time);
      btn.innerHTML = slot.time + (slot.busy ? "<small>Zauzeto</small>" : "<small>Slobodno</small>");
      if (bookedHere) btn.setAttribute("aria-label", slot.time + ", zauzeto (već rezervirano u demou)");
      btn.addEventListener("click", () => {
        state.selectedSlot = slot.time;
        renderSlots();
        renderSummary();
      });
      slotsGridEl.appendChild(btn);
    });
  };

  const renderSummary = () => {
    const picked = SERVICES.filter((s) => state.selectedServices.has(s.id));
    const total = picked.reduce((acc, s) => acc + s.price, 0);
    if (sumServicesEl) {
      sumServicesEl.textContent = picked.length ? picked.map((s) => s.name).join(", ") : "Nije odabrano";
    }
    if (sumDateEl) sumDateEl.textContent = formatDateHr(state.selectedDate);
    if (sumSlotEl) sumSlotEl.textContent = state.selectedSlot || "Odaberite sat";
    if (sumTotalEl) sumTotalEl.textContent = formatEur(total);
  };

  if (calPrevBtn) {
    calPrevBtn.addEventListener("click", () => {
      state.viewMonth -= 1;
      if (state.viewMonth < 0) {
        state.viewMonth = 11;
        state.viewYear -= 1;
      }
      renderCalendar();
    });
  }

  if (calNextBtn) {
    calNextBtn.addEventListener("click", () => {
      state.viewMonth += 1;
      if (state.viewMonth > 11) {
        state.viewMonth = 0;
        state.viewYear += 1;
      }
      renderCalendar();
    });
  }

  // Quick-select buttons from Price List
  document.querySelectorAll("[data-select-service]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-select-service");
      if (!id) return;
      state.selectedServices.clear();
      state.selectedServices.add(id);
      renderServices();
      renderSummary();
      const target = document.getElementById("rezervacija");
      if (target) target.scrollIntoView({ behavior: "smooth" });
    });
  });

  const showConfirmView = (booking) => {
    if (!bookingFormEl || !bookingConfirmEl) return;
    bookingFormEl.hidden = true;
    bookingConfirmEl.hidden = false;
    bookingConfirmEl.innerHTML =
      '<div class="confirm-card">' +
      '  <span class="confirm-code">DEMO POTVRDA · ' + booking.code + "</span>" +
      '  <h3>Termin je rezerviran (DEMO)</h3>' +
      "  <p>Ovo je demonstracijski prikaz rezervacije. Stvarni e-mailovi i SMS poruke nisu poslani, a plaćanje se obavlja tek u salonu.</p>" +
      '  <div class="confirm-details">' +
      "    <div><span>Usluge</span><strong>" + booking.servicesText + "</strong></div>" +
      "    <div><span>Datum i vrijeme</span><strong>" + booking.dateText + " u " + booking.slot + "</strong></div>" +
      "    <div><span>Klijent</span><strong>" + booking.name + "</strong></div>" +
      "    <div><span>Plaćanje u salonu</span><strong>" + booking.totalText + "</strong></div>" +
      "  </div>" +
      '  <div class="confirm-actions">' +
      '    <button type="button" class="btn btn-gold btn-sm" id="btn-edit-booking">Izmijeni termin</button>' +
      '    <button type="button" class="btn btn-outline-light btn-sm" id="btn-cancel-booking">Otkaži (demo)</button>' +
      '    <button type="button" class="btn btn-outline-light btn-sm" id="btn-another-booking">Rezerviraj još jedan termin</button>' +
      "  </div>" +
      "</div>";

    const editBtn = document.getElementById("btn-edit-booking");
    const cancelBtn = document.getElementById("btn-cancel-booking");

    if (editBtn) {
      editBtn.addEventListener("click", () => {
        releaseBooking(booking);
        state.editingCode = booking.code;
        renderSlots();
        renderSummary();
        bookingConfirmEl.hidden = true;
        bookingFormEl.hidden = false;
        if (editNoticeEl) {
          editNoticeEl.hidden = false;
          editNoticeEl.textContent =
            "Mijenjate postojeći DEMO termin (" + booking.code + "). Prethodni termin (" + booking.dateText + " u " + booking.slot + ") je privremeno oslobođen — odaberite datum, sat ili uslugu i potvrdite izmjenu.";
        }
      });
    }

    const anotherBtn = document.getElementById("btn-another-booking");
    if (anotherBtn) {
      anotherBtn.addEventListener("click", () => {
        bookingConfirmEl.hidden = true;
        bookingFormEl.hidden = false;
        if (editNoticeEl) editNoticeEl.hidden = true;
        if (bookingErrorEl) bookingErrorEl.textContent = "";
        if (!state.selectedSlot || getSlotsForDate(state.selectedDate).some((sl) => sl.time === state.selectedSlot && sl.busy)) {
          state.selectedSlot = pickFirstFreeSlot(state.selectedDate);
        }
        renderSlots();
        renderSummary();
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => {
        releaseBooking(booking);
        state.activeBooking = null;
        if (state.selectedSlot && getSlotsForDate(state.selectedDate).every((sl) => sl.time !== state.selectedSlot || sl.busy)) {
          state.selectedSlot = pickFirstFreeSlot(state.selectedDate);
        }
        renderSlots();
        renderSummary();
        state.editingCode = null;
        bookingConfirmEl.innerHTML =
          '<div class="confirm-card">' +
          '  <span class="confirm-code">OTKAZANO (DEMO)</span>' +
          "  <h3>Demo termin je otkazan</h3>" +
          "  <p>Termin " + booking.code + " je uklonjen iz demonstracijskog prikaza. Možete odmah odabrati novi termin.</p>" +
          '  <button type="button" class="btn btn-gold btn-sm" id="btn-new-booking">Nova rezervacija</button>' +
          "</div>";
        const newBtn = document.getElementById("btn-new-booking");
        if (newBtn) {
          newBtn.addEventListener("click", () => {
            bookingConfirmEl.hidden = true;
            bookingFormEl.hidden = false;
            if (editNoticeEl) editNoticeEl.hidden = true;
          });
        }
      });
    }
  };

  if (bookingFormEl) {
    bookingFormEl.addEventListener("submit", (e) => {
      e.preventDefault();
      const picked = SERVICES.filter((s) => state.selectedServices.has(s.id));
      if (!picked.length) {
        if (bookingErrorEl) bookingErrorEl.textContent = "Odaberite barem jednu uslugu.";
        return;
      }
      if (!state.selectedSlot) {
        if (bookingErrorEl) bookingErrorEl.textContent = "Odaberite slobodan termin.";
        return;
      }
      const chosen = getSlotsForDate(state.selectedDate).find((sl) => sl.time === state.selectedSlot);
      const key = slotKey(state.selectedDate, state.selectedSlot);
      if (isBooked(state.selectedDate, state.selectedSlot)) {
        if (bookingErrorEl) bookingErrorEl.textContent =
          "Termin " + formatDateHr(state.selectedDate) + " u " + state.selectedSlot + " je već rezerviran. Odaberite drugi slobodan termin.";
        return;
      }
      if (!chosen || chosen.busy) {
        if (bookingErrorEl) bookingErrorEl.textContent = "Odabrani termin je zauzet. Odaberite drugi slobodan termin.";
        return;
      }
      if (bookingErrorEl) bookingErrorEl.textContent = "";

      const nameVal = (document.getElementById("book-name")?.value || "").trim() || "Demo klijent";
      const total = picked.reduce((acc, s) => acc + s.price, 0);
      const code = state.editingCode || "VS-DEMO-" + String(1000 + Math.floor(Math.random() * 8999));

      const booking = {
        code,
        servicesText: picked.map((s) => s.name).join(", "),
        dateText: formatDateHr(state.selectedDate),
        slot: state.selectedSlot,
        name: nameVal,
        totalText: formatEur(total),
        key,
      };
      bookedSlots.add(key);
      saveBooked();
      renderSlots();
      renderSummary();
      state.activeBooking = booking;
      state.editingCode = null;
      if (editNoticeEl) editNoticeEl.hidden = true;
      showConfirmView(booking);
    });
  }

  renderServices();
  renderCalendar();
  renderSlots();
  renderSummary();

  /* Gift Voucher Live Preview */
  const vSelect = document.getElementById("voucher-service");
  const vTo = document.getElementById("voucher-to");
  const vFrom = document.getElementById("voucher-from");
  const vMsg = document.getElementById("voucher-msg");
  const vPreviewTo = document.getElementById("vp-recipient");
  const vPreviewSrv = document.getElementById("vp-service");
  const vPreviewPrice = document.getElementById("vp-price");
  const vPreviewMsg = document.getElementById("vp-msg");
  const vPreviewFrom = document.getElementById("vp-from");
  const voucherForm = document.getElementById("voucher-form");
  const voucherConfirm = document.getElementById("voucher-confirm");

  const updateVoucherPreview = () => {
    const opt = VOUCHER_OPTIONS.find((o) => o.id === vSelect?.value) || VOUCHER_OPTIONS[0];
    const toVal = (vTo?.value || "").trim();
    const fromVal = (vFrom?.value || "").trim();
    const msgVal = (vMsg?.value || "").trim();

    if (vPreviewTo) vPreviewTo.textContent = toVal || "Ime drage osobe";
    if (vPreviewSrv) vPreviewSrv.textContent = opt.label;
    if (vPreviewPrice) vPreviewPrice.textContent = formatEur(opt.price);
    if (vPreviewMsg) vPreviewMsg.textContent = msgVal ? "„" + msgVal + "“" : "„Malo vremena samo za tebe u salonu Vanna Style.“";
    if (vPreviewFrom) vPreviewFrom.textContent = fromVal ? "Poklanja: " + fromVal : "Vanna Style · Ludbreg";
  };

  [vSelect, vTo, vFrom, vMsg].forEach((el) => {
    if (el) el.addEventListener("input", updateVoucherPreview);
    if (el) el.addEventListener("change", updateVoucherPreview);
  });
  updateVoucherPreview();

  if (voucherForm && voucherConfirm) {
    voucherForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const opt = VOUCHER_OPTIONS.find((o) => o.id === vSelect?.value) || VOUCHER_OPTIONS[0];
      const toVal = (vTo?.value || "").trim() || "Draga osoba";
      const code = "VS-BON-DEMO-" + String(100 + Math.floor(Math.random() * 899));
      voucherConfirm.hidden = false;
      voucherConfirm.innerHTML =
        '<div class="edit-notice" style="margin-top:1rem;margin-bottom:0;">' +
        "<strong>DEMO narudžba poklon-bona potvrđena (" + code + ")</strong><br>" +
        "Za: " + toVal + " · Usluga: " + opt.label + " (" + formatEur(opt.price) + "). " +
        "U ovom demo prikazu nema naplate ni slanja e-maila — u produkcijskoj verziji bon se preuzima u salonu ili stiže kao PDF na e-mail." +
        "</div>";
    });
  }

  /* Lightbox for 7 Gallery Photos */
  const lightboxEl = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxCap = document.getElementById("lightbox-cap");
  const lightboxClose = document.getElementById("lightbox-close");
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");
  let lightboxIdx = 0;

  const openLightbox = (idx) => {
    lightboxIdx = (idx + GALLERY_ITEMS.length) % GALLERY_ITEMS.length;
    const item = GALLERY_ITEMS[lightboxIdx];
    if (lightboxImg) {
      lightboxImg.src = item.src;
      lightboxImg.alt = item.title + " — " + item.desc;
    }
    if (lightboxCap) {
      lightboxCap.textContent = (lightboxIdx + 1) + "/7 · " + item.title + " — " + item.desc;
    }
    if (lightboxEl) lightboxEl.classList.add("open");
  };

  const closeLightbox = () => {
    if (lightboxEl) lightboxEl.classList.remove("open");
  };

  document.querySelectorAll("[data-gallery-idx]").forEach((el) => {
    el.addEventListener("click", () => {
      const idx = Number(el.getAttribute("data-gallery-idx") || "0");
      openLightbox(idx);
    });
  });

  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightboxPrev) lightboxPrev.addEventListener("click", () => openLightbox(lightboxIdx - 1));
  if (lightboxNext) lightboxNext.addEventListener("click", () => openLightbox(lightboxIdx + 1));
  if (lightboxEl) {
    lightboxEl.addEventListener("click", (e) => {
      if (e.target === lightboxEl) closeLightbox();
    });
  }

  /* Legal Modals */
  const openModal = (id) => {
    const el = document.getElementById(id);
    if (el) el.classList.add("open");
  };

  const closeAllModals = () => {
    document.querySelectorAll(".modal-backdrop.open").forEach((m) => m.classList.remove("open"));
  };

  document.querySelectorAll("[data-open-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-open-modal");
      if (id) openModal(id);
    });
  });

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", closeAllModals);
  });

  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.classList.remove("open");
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAllModals();
    if (lightboxEl && lightboxEl.classList.contains("open")) {
      if (e.key === "ArrowLeft") openLightbox(lightboxIdx - 1);
      if (e.key === "ArrowRight") openLightbox(lightboxIdx + 1);
    }
  });
})();
