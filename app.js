(() => {
  "use strict";

  const VOUCHER_OPTIONS = [
    { id: "v-sisanje", label: "Šišanje (pranje)", price: 15 },
    { id: "v-frizura", label: "Frizura, pranje, (šišanje)", price: 20 },
    { id: "v-bojanje", label: "Bojanje, (šišanje), frizura, njega", price: 60 },
    { id: "v-pramenovi", label: "Dvije vrste pramenova, (šišanje), frizura", price: 65 },
    { id: "v-minival", label: "Minival, frizura, (šišanje)", price: 60 },
  ];

  const MONTHS_HR = [
    "siječanj", "veljača", "ožujak", "travanj", "svibanj", "lipanj",
    "srpanj", "kolovoz", "rujan", "listopad", "studeni", "prosinac",
  ];

  const formatEur = (n) => Number(n).toFixed(2).replace(".", ",") + " EUR";

  /* Posebni oblik prodaje: isti podatak kao u javnom CSV cjeniku.
     Za posebni oblik prodaje u data/usluge.json upisuje se i
     najniza_cijena_30_dana_eur (najniža cijena u prethodnih 30 dana).
     Ta cijena nije bazna cijena i nikada se ne izvodi iz nje. */
  const escapeHtml = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const isSpecialSale = (u) => Boolean(u) && String(u.posebni_oblik_prodaje || "").trim().toUpperCase() === "DA";
  const specialLabel = (u) => {
    const kind = typeof u.vrsta_posebnog_oblika_prodaje === "string" ? u.vrsta_posebnog_oblika_prodaje.trim() : "";
    return kind ? "Posebni oblik prodaje: " + kind : "Posebni oblik prodaje";
  };
  const lowestPrice = (u) => {
    const v = u.najniza_cijena_30_dana_eur;
    return typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;
  };
  const lowestText = (u) => {
    const v = lowestPrice(u);
    return v === null
      ? "Najniža cijena u prethodnih 30 dana nije navedena."
      : "Najniža cijena u prethodnih 30 dana: " + formatEur(v);
  };
  const specialHtml = (u, withName = false) => {
    if (!isSpecialSale(u)) return "";
    return '<span class="special-sale" data-special-sale="' + escapeHtml(u.id) + '">' +
      '<strong class="special-sale-label">' + escapeHtml(specialLabel(u)) + "</strong>" +
      (withName ? '<span class="special-sale-name">' + escapeHtml(u.naziv) + " — " + formatEur(u.cijena_eur) + "</span>" : "") +
      '<span class="special-sale-low">' + escapeHtml(lowestText(u)) + "</span></span>";
  };
  const specialListHtml = (items) => {
    const special = items.filter(isSpecialSale);
    return special.map((u) => specialHtml(u, special.length > 1 || items.length > 1)).join("");
  };
  const pad2 = (n) => String(n).padStart(2, "0");
  const minToTime = (m) => pad2(Math.floor(m / 60)) + ":" + pad2(m % 60);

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

  /* Pravi ISO/IEC 18004 QR (verzija 4, ECC M, quiet zone 4 modula), generiran offline (segno); kodira: https://nexora-supreme.github.io/demo-vanna-style/#club */
  const qrSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 41 41" shape-rendering="crispEdges" role="img" aria-label="QR kod Vanna Style Club: https://nexora-supreme.github.io/demo-vanna-style/#club"><rect width="100%" height="100%" fill="#FFFFFF"/><g fill="#000000"><rect x="4" y="4" width="1" height="1"/><rect x="5" y="4" width="1" height="1"/><rect x="6" y="4" width="1" height="1"/><rect x="7" y="4" width="1" height="1"/><rect x="8" y="4" width="1" height="1"/><rect x="9" y="4" width="1" height="1"/><rect x="10" y="4" width="1" height="1"/><rect x="12" y="4" width="1" height="1"/><rect x="13" y="4" width="1" height="1"/><rect x="14" y="4" width="1" height="1"/><rect x="17" y="4" width="1" height="1"/><rect x="21" y="4" width="1" height="1"/><rect x="22" y="4" width="1" height="1"/><rect x="23" y="4" width="1" height="1"/><rect x="24" y="4" width="1" height="1"/><rect x="25" y="4" width="1" height="1"/><rect x="27" y="4" width="1" height="1"/><rect x="30" y="4" width="1" height="1"/><rect x="31" y="4" width="1" height="1"/><rect x="32" y="4" width="1" height="1"/><rect x="33" y="4" width="1" height="1"/><rect x="34" y="4" width="1" height="1"/><rect x="35" y="4" width="1" height="1"/><rect x="36" y="4" width="1" height="1"/><rect x="4" y="5" width="1" height="1"/><rect x="10" y="5" width="1" height="1"/><rect x="12" y="5" width="1" height="1"/><rect x="15" y="5" width="1" height="1"/><rect x="16" y="5" width="1" height="1"/><rect x="17" y="5" width="1" height="1"/><rect x="21" y="5" width="1" height="1"/><rect x="22" y="5" width="1" height="1"/><rect x="25" y="5" width="1" height="1"/><rect x="27" y="5" width="1" height="1"/><rect x="30" y="5" width="1" height="1"/><rect x="36" y="5" width="1" height="1"/><rect x="4" y="6" width="1" height="1"/><rect x="6" y="6" width="1" height="1"/><rect x="7" y="6" width="1" height="1"/><rect x="8" y="6" width="1" height="1"/><rect x="10" y="6" width="1" height="1"/><rect x="13" y="6" width="1" height="1"/><rect x="19" y="6" width="1" height="1"/><rect x="20" y="6" width="1" height="1"/><rect x="23" y="6" width="1" height="1"/><rect x="24" y="6" width="1" height="1"/><rect x="27" y="6" width="1" height="1"/><rect x="30" y="6" width="1" height="1"/><rect x="32" y="6" width="1" height="1"/><rect x="33" y="6" width="1" height="1"/><rect x="34" y="6" width="1" height="1"/><rect x="36" y="6" width="1" height="1"/><rect x="4" y="7" width="1" height="1"/><rect x="6" y="7" width="1" height="1"/><rect x="7" y="7" width="1" height="1"/><rect x="8" y="7" width="1" height="1"/><rect x="10" y="7" width="1" height="1"/><rect x="12" y="7" width="1" height="1"/><rect x="15" y="7" width="1" height="1"/><rect x="16" y="7" width="1" height="1"/><rect x="18" y="7" width="1" height="1"/><rect x="19" y="7" width="1" height="1"/><rect x="20" y="7" width="1" height="1"/><rect x="21" y="7" width="1" height="1"/><rect x="23" y="7" width="1" height="1"/><rect x="26" y="7" width="1" height="1"/><rect x="30" y="7" width="1" height="1"/><rect x="32" y="7" width="1" height="1"/><rect x="33" y="7" width="1" height="1"/><rect x="34" y="7" width="1" height="1"/><rect x="36" y="7" width="1" height="1"/><rect x="4" y="8" width="1" height="1"/><rect x="6" y="8" width="1" height="1"/><rect x="7" y="8" width="1" height="1"/><rect x="8" y="8" width="1" height="1"/><rect x="10" y="8" width="1" height="1"/><rect x="16" y="8" width="1" height="1"/><rect x="17" y="8" width="1" height="1"/><rect x="18" y="8" width="1" height="1"/><rect x="21" y="8" width="1" height="1"/><rect x="22" y="8" width="1" height="1"/><rect x="23" y="8" width="1" height="1"/><rect x="26" y="8" width="1" height="1"/><rect x="28" y="8" width="1" height="1"/><rect x="30" y="8" width="1" height="1"/><rect x="32" y="8" width="1" height="1"/><rect x="33" y="8" width="1" height="1"/><rect x="34" y="8" width="1" height="1"/><rect x="36" y="8" width="1" height="1"/><rect x="4" y="9" width="1" height="1"/><rect x="10" y="9" width="1" height="1"/><rect x="13" y="9" width="1" height="1"/><rect x="14" y="9" width="1" height="1"/><rect x="15" y="9" width="1" height="1"/><rect x="16" y="9" width="1" height="1"/><rect x="18" y="9" width="1" height="1"/><rect x="22" y="9" width="1" height="1"/><rect x="23" y="9" width="1" height="1"/><rect x="24" y="9" width="1" height="1"/><rect x="26" y="9" width="1" height="1"/><rect x="28" y="9" width="1" height="1"/><rect x="30" y="9" width="1" height="1"/><rect x="36" y="9" width="1" height="1"/><rect x="4" y="10" width="1" height="1"/><rect x="5" y="10" width="1" height="1"/><rect x="6" y="10" width="1" height="1"/><rect x="7" y="10" width="1" height="1"/><rect x="8" y="10" width="1" height="1"/><rect x="9" y="10" width="1" height="1"/><rect x="10" y="10" width="1" height="1"/><rect x="12" y="10" width="1" height="1"/><rect x="14" y="10" width="1" height="1"/><rect x="16" y="10" width="1" height="1"/><rect x="18" y="10" width="1" height="1"/><rect x="20" y="10" width="1" height="1"/><rect x="22" y="10" width="1" height="1"/><rect x="24" y="10" width="1" height="1"/><rect x="26" y="10" width="1" height="1"/><rect x="28" y="10" width="1" height="1"/><rect x="30" y="10" width="1" height="1"/><rect x="31" y="10" width="1" height="1"/><rect x="32" y="10" width="1" height="1"/><rect x="33" y="10" width="1" height="1"/><rect x="34" y="10" width="1" height="1"/><rect x="35" y="10" width="1" height="1"/><rect x="36" y="10" width="1" height="1"/><rect x="12" y="11" width="1" height="1"/><rect x="13" y="11" width="1" height="1"/><rect x="16" y="11" width="1" height="1"/><rect x="18" y="11" width="1" height="1"/><rect x="21" y="11" width="1" height="1"/><rect x="22" y="11" width="1" height="1"/><rect x="23" y="11" width="1" height="1"/><rect x="24" y="11" width="1" height="1"/><rect x="26" y="11" width="1" height="1"/><rect x="27" y="11" width="1" height="1"/><rect x="28" y="11" width="1" height="1"/><rect x="4" y="12" width="1" height="1"/><rect x="6" y="12" width="1" height="1"/><rect x="7" y="12" width="1" height="1"/><rect x="9" y="12" width="1" height="1"/><rect x="10" y="12" width="1" height="1"/><rect x="11" y="12" width="1" height="1"/><rect x="13" y="12" width="1" height="1"/><rect x="15" y="12" width="1" height="1"/><rect x="18" y="12" width="1" height="1"/><rect x="20" y="12" width="1" height="1"/><rect x="21" y="12" width="1" height="1"/><rect x="23" y="12" width="1" height="1"/><rect x="25" y="12" width="1" height="1"/><rect x="26" y="12" width="1" height="1"/><rect x="27" y="12" width="1" height="1"/><rect x="28" y="12" width="1" height="1"/><rect x="30" y="12" width="1" height="1"/><rect x="33" y="12" width="1" height="1"/><rect x="35" y="12" width="1" height="1"/><rect x="36" y="12" width="1" height="1"/><rect x="4" y="13" width="1" height="1"/><rect x="5" y="13" width="1" height="1"/><rect x="6" y="13" width="1" height="1"/><rect x="7" y="13" width="1" height="1"/><rect x="8" y="13" width="1" height="1"/><rect x="12" y="13" width="1" height="1"/><rect x="14" y="13" width="1" height="1"/><rect x="15" y="13" width="1" height="1"/><rect x="16" y="13" width="1" height="1"/><rect x="20" y="13" width="1" height="1"/><rect x="22" y="13" width="1" height="1"/><rect x="23" y="13" width="1" height="1"/><rect x="24" y="13" width="1" height="1"/><rect x="25" y="13" width="1" height="1"/><rect x="27" y="13" width="1" height="1"/><rect x="30" y="13" width="1" height="1"/><rect x="31" y="13" width="1" height="1"/><rect x="33" y="13" width="1" height="1"/><rect x="34" y="13" width="1" height="1"/><rect x="36" y="13" width="1" height="1"/><rect x="4" y="14" width="1" height="1"/><rect x="9" y="14" width="1" height="1"/><rect x="10" y="14" width="1" height="1"/><rect x="11" y="14" width="1" height="1"/><rect x="14" y="14" width="1" height="1"/><rect x="15" y="14" width="1" height="1"/><rect x="16" y="14" width="1" height="1"/><rect x="18" y="14" width="1" height="1"/><rect x="20" y="14" width="1" height="1"/><rect x="21" y="14" width="1" height="1"/><rect x="22" y="14" width="1" height="1"/><rect x="26" y="14" width="1" height="1"/><rect x="27" y="14" width="1" height="1"/><rect x="28" y="14" width="1" height="1"/><rect x="29" y="14" width="1" height="1"/><rect x="30" y="14" width="1" height="1"/><rect x="31" y="14" width="1" height="1"/><rect x="32" y="14" width="1" height="1"/><rect x="33" y="14" width="1" height="1"/><rect x="35" y="14" width="1" height="1"/><rect x="36" y="14" width="1" height="1"/><rect x="4" y="15" width="1" height="1"/><rect x="5" y="15" width="1" height="1"/><rect x="6" y="15" width="1" height="1"/><rect x="13" y="15" width="1" height="1"/><rect x="14" y="15" width="1" height="1"/><rect x="15" y="15" width="1" height="1"/><rect x="16" y="15" width="1" height="1"/><rect x="17" y="15" width="1" height="1"/><rect x="18" y="15" width="1" height="1"/><rect x="22" y="15" width="1" height="1"/><rect x="23" y="15" width="1" height="1"/><rect x="24" y="15" width="1" height="1"/><rect x="26" y="15" width="1" height="1"/><rect x="27" y="15" width="1" height="1"/><rect x="28" y="15" width="1" height="1"/><rect x="29" y="15" width="1" height="1"/><rect x="30" y="15" width="1" height="1"/><rect x="31" y="15" width="1" height="1"/><rect x="33" y="15" width="1" height="1"/><rect x="36" y="15" width="1" height="1"/><rect x="4" y="16" width="1" height="1"/><rect x="6" y="16" width="1" height="1"/><rect x="7" y="16" width="1" height="1"/><rect x="8" y="16" width="1" height="1"/><rect x="10" y="16" width="1" height="1"/><rect x="12" y="16" width="1" height="1"/><rect x="13" y="16" width="1" height="1"/><rect x="14" y="16" width="1" height="1"/><rect x="16" y="16" width="1" height="1"/><rect x="19" y="16" width="1" height="1"/><rect x="21" y="16" width="1" height="1"/><rect x="26" y="16" width="1" height="1"/><rect x="27" y="16" width="1" height="1"/><rect x="28" y="16" width="1" height="1"/><rect x="29" y="16" width="1" height="1"/><rect x="32" y="16" width="1" height="1"/><rect x="33" y="16" width="1" height="1"/><rect x="35" y="16" width="1" height="1"/><rect x="36" y="16" width="1" height="1"/><rect x="5" y="17" width="1" height="1"/><rect x="6" y="17" width="1" height="1"/><rect x="11" y="17" width="1" height="1"/><rect x="15" y="17" width="1" height="1"/><rect x="16" y="17" width="1" height="1"/><rect x="20" y="17" width="1" height="1"/><rect x="23" y="17" width="1" height="1"/><rect x="25" y="17" width="1" height="1"/><rect x="26" y="17" width="1" height="1"/><rect x="31" y="17" width="1" height="1"/><rect x="35" y="17" width="1" height="1"/><rect x="4" y="18" width="1" height="1"/><rect x="7" y="18" width="1" height="1"/><rect x="8" y="18" width="1" height="1"/><rect x="10" y="18" width="1" height="1"/><rect x="11" y="18" width="1" height="1"/><rect x="12" y="18" width="1" height="1"/><rect x="13" y="18" width="1" height="1"/><rect x="16" y="18" width="1" height="1"/><rect x="17" y="18" width="1" height="1"/><rect x="19" y="18" width="1" height="1"/><rect x="20" y="18" width="1" height="1"/><rect x="21" y="18" width="1" height="1"/><rect x="22" y="18" width="1" height="1"/><rect x="23" y="18" width="1" height="1"/><rect x="24" y="18" width="1" height="1"/><rect x="28" y="18" width="1" height="1"/><rect x="30" y="18" width="1" height="1"/><rect x="31" y="18" width="1" height="1"/><rect x="32" y="18" width="1" height="1"/><rect x="5" y="19" width="1" height="1"/><rect x="7" y="19" width="1" height="1"/><rect x="8" y="19" width="1" height="1"/><rect x="9" y="19" width="1" height="1"/><rect x="12" y="19" width="1" height="1"/><rect x="16" y="19" width="1" height="1"/><rect x="20" y="19" width="1" height="1"/><rect x="22" y="19" width="1" height="1"/><rect x="23" y="19" width="1" height="1"/><rect x="25" y="19" width="1" height="1"/><rect x="26" y="19" width="1" height="1"/><rect x="28" y="19" width="1" height="1"/><rect x="29" y="19" width="1" height="1"/><rect x="30" y="19" width="1" height="1"/><rect x="32" y="19" width="1" height="1"/><rect x="33" y="19" width="1" height="1"/><rect x="34" y="19" width="1" height="1"/><rect x="5" y="20" width="1" height="1"/><rect x="8" y="20" width="1" height="1"/><rect x="9" y="20" width="1" height="1"/><rect x="10" y="20" width="1" height="1"/><rect x="11" y="20" width="1" height="1"/><rect x="13" y="20" width="1" height="1"/><rect x="14" y="20" width="1" height="1"/><rect x="15" y="20" width="1" height="1"/><rect x="16" y="20" width="1" height="1"/><rect x="17" y="20" width="1" height="1"/><rect x="19" y="20" width="1" height="1"/><rect x="20" y="20" width="1" height="1"/><rect x="22" y="20" width="1" height="1"/><rect x="24" y="20" width="1" height="1"/><rect x="25" y="20" width="1" height="1"/><rect x="26" y="20" width="1" height="1"/><rect x="27" y="20" width="1" height="1"/><rect x="29" y="20" width="1" height="1"/><rect x="30" y="20" width="1" height="1"/><rect x="32" y="20" width="1" height="1"/><rect x="33" y="20" width="1" height="1"/><rect x="34" y="20" width="1" height="1"/><rect x="4" y="21" width="1" height="1"/><rect x="5" y="21" width="1" height="1"/><rect x="6" y="21" width="1" height="1"/><rect x="7" y="21" width="1" height="1"/><rect x="8" y="21" width="1" height="1"/><rect x="9" y="21" width="1" height="1"/><rect x="11" y="21" width="1" height="1"/><rect x="12" y="21" width="1" height="1"/><rect x="13" y="21" width="1" height="1"/><rect x="17" y="21" width="1" height="1"/><rect x="19" y="21" width="1" height="1"/><rect x="24" y="21" width="1" height="1"/><rect x="25" y="21" width="1" height="1"/><rect x="27" y="21" width="1" height="1"/><rect x="28" y="21" width="1" height="1"/><rect x="29" y="21" width="1" height="1"/><rect x="30" y="21" width="1" height="1"/><rect x="32" y="21" width="1" height="1"/><rect x="33" y="21" width="1" height="1"/><rect x="35" y="21" width="1" height="1"/><rect x="36" y="21" width="1" height="1"/><rect x="4" y="22" width="1" height="1"/><rect x="5" y="22" width="1" height="1"/><rect x="6" y="22" width="1" height="1"/><rect x="7" y="22" width="1" height="1"/><rect x="8" y="22" width="1" height="1"/><rect x="10" y="22" width="1" height="1"/><rect x="11" y="22" width="1" height="1"/><rect x="14" y="22" width="1" height="1"/><rect x="15" y="22" width="1" height="1"/><rect x="18" y="22" width="1" height="1"/><rect x="19" y="22" width="1" height="1"/><rect x="21" y="22" width="1" height="1"/><rect x="22" y="22" width="1" height="1"/><rect x="25" y="22" width="1" height="1"/><rect x="28" y="22" width="1" height="1"/><rect x="31" y="22" width="1" height="1"/><rect x="32" y="22" width="1" height="1"/><rect x="34" y="22" width="1" height="1"/><rect x="8" y="23" width="1" height="1"/><rect x="12" y="23" width="1" height="1"/><rect x="14" y="23" width="1" height="1"/><rect x="16" y="23" width="1" height="1"/><rect x="17" y="23" width="1" height="1"/><rect x="21" y="23" width="1" height="1"/><rect x="23" y="23" width="1" height="1"/><rect x="24" y="23" width="1" height="1"/><rect x="26" y="23" width="1" height="1"/><rect x="27" y="23" width="1" height="1"/><rect x="29" y="23" width="1" height="1"/><rect x="30" y="23" width="1" height="1"/><rect x="32" y="23" width="1" height="1"/><rect x="35" y="23" width="1" height="1"/><rect x="5" y="24" width="1" height="1"/><rect x="6" y="24" width="1" height="1"/><rect x="8" y="24" width="1" height="1"/><rect x="9" y="24" width="1" height="1"/><rect x="10" y="24" width="1" height="1"/><rect x="11" y="24" width="1" height="1"/><rect x="12" y="24" width="1" height="1"/><rect x="14" y="24" width="1" height="1"/><rect x="15" y="24" width="1" height="1"/><rect x="16" y="24" width="1" height="1"/><rect x="17" y="24" width="1" height="1"/><rect x="18" y="24" width="1" height="1"/><rect x="19" y="24" width="1" height="1"/><rect x="23" y="24" width="1" height="1"/><rect x="25" y="24" width="1" height="1"/><rect x="27" y="24" width="1" height="1"/><rect x="33" y="24" width="1" height="1"/><rect x="34" y="24" width="1" height="1"/><rect x="36" y="24" width="1" height="1"/><rect x="4" y="25" width="1" height="1"/><rect x="6" y="25" width="1" height="1"/><rect x="7" y="25" width="1" height="1"/><rect x="9" y="25" width="1" height="1"/><rect x="12" y="25" width="1" height="1"/><rect x="15" y="25" width="1" height="1"/><rect x="16" y="25" width="1" height="1"/><rect x="18" y="25" width="1" height="1"/><rect x="19" y="25" width="1" height="1"/><rect x="22" y="25" width="1" height="1"/><rect x="23" y="25" width="1" height="1"/><rect x="25" y="25" width="1" height="1"/><rect x="27" y="25" width="1" height="1"/><rect x="30" y="25" width="1" height="1"/><rect x="31" y="25" width="1" height="1"/><rect x="33" y="25" width="1" height="1"/><rect x="34" y="25" width="1" height="1"/><rect x="36" y="25" width="1" height="1"/><rect x="6" y="26" width="1" height="1"/><rect x="7" y="26" width="1" height="1"/><rect x="9" y="26" width="1" height="1"/><rect x="10" y="26" width="1" height="1"/><rect x="11" y="26" width="1" height="1"/><rect x="12" y="26" width="1" height="1"/><rect x="13" y="26" width="1" height="1"/><rect x="15" y="26" width="1" height="1"/><rect x="16" y="26" width="1" height="1"/><rect x="20" y="26" width="1" height="1"/><rect x="22" y="26" width="1" height="1"/><rect x="25" y="26" width="1" height="1"/><rect x="27" y="26" width="1" height="1"/><rect x="29" y="26" width="1" height="1"/><rect x="31" y="26" width="1" height="1"/><rect x="32" y="26" width="1" height="1"/><rect x="35" y="26" width="1" height="1"/><rect x="36" y="26" width="1" height="1"/><rect x="5" y="27" width="1" height="1"/><rect x="6" y="27" width="1" height="1"/><rect x="8" y="27" width="1" height="1"/><rect x="9" y="27" width="1" height="1"/><rect x="13" y="27" width="1" height="1"/><rect x="14" y="27" width="1" height="1"/><rect x="16" y="27" width="1" height="1"/><rect x="18" y="27" width="1" height="1"/><rect x="20" y="27" width="1" height="1"/><rect x="22" y="27" width="1" height="1"/><rect x="24" y="27" width="1" height="1"/><rect x="27" y="27" width="1" height="1"/><rect x="28" y="27" width="1" height="1"/><rect x="29" y="27" width="1" height="1"/><rect x="30" y="27" width="1" height="1"/><rect x="31" y="27" width="1" height="1"/><rect x="33" y="27" width="1" height="1"/><rect x="36" y="27" width="1" height="1"/><rect x="4" y="28" width="1" height="1"/><rect x="6" y="28" width="1" height="1"/><rect x="7" y="28" width="1" height="1"/><rect x="9" y="28" width="1" height="1"/><rect x="10" y="28" width="1" height="1"/><rect x="11" y="28" width="1" height="1"/><rect x="12" y="28" width="1" height="1"/><rect x="13" y="28" width="1" height="1"/><rect x="14" y="28" width="1" height="1"/><rect x="15" y="28" width="1" height="1"/><rect x="17" y="28" width="1" height="1"/><rect x="19" y="28" width="1" height="1"/><rect x="21" y="28" width="1" height="1"/><rect x="23" y="28" width="1" height="1"/><rect x="24" y="28" width="1" height="1"/><rect x="26" y="28" width="1" height="1"/><rect x="27" y="28" width="1" height="1"/><rect x="28" y="28" width="1" height="1"/><rect x="29" y="28" width="1" height="1"/><rect x="30" y="28" width="1" height="1"/><rect x="31" y="28" width="1" height="1"/><rect x="32" y="28" width="1" height="1"/><rect x="35" y="28" width="1" height="1"/><rect x="12" y="29" width="1" height="1"/><rect x="13" y="29" width="1" height="1"/><rect x="14" y="29" width="1" height="1"/><rect x="15" y="29" width="1" height="1"/><rect x="16" y="29" width="1" height="1"/><rect x="17" y="29" width="1" height="1"/><rect x="18" y="29" width="1" height="1"/><rect x="19" y="29" width="1" height="1"/><rect x="20" y="29" width="1" height="1"/><rect x="21" y="29" width="1" height="1"/><rect x="23" y="29" width="1" height="1"/><rect x="25" y="29" width="1" height="1"/><rect x="26" y="29" width="1" height="1"/><rect x="28" y="29" width="1" height="1"/><rect x="32" y="29" width="1" height="1"/><rect x="33" y="29" width="1" height="1"/><rect x="4" y="30" width="1" height="1"/><rect x="5" y="30" width="1" height="1"/><rect x="6" y="30" width="1" height="1"/><rect x="7" y="30" width="1" height="1"/><rect x="8" y="30" width="1" height="1"/><rect x="9" y="30" width="1" height="1"/><rect x="10" y="30" width="1" height="1"/><rect x="12" y="30" width="1" height="1"/><rect x="16" y="30" width="1" height="1"/><rect x="17" y="30" width="1" height="1"/><rect x="18" y="30" width="1" height="1"/><rect x="20" y="30" width="1" height="1"/><rect x="23" y="30" width="1" height="1"/><rect x="27" y="30" width="1" height="1"/><rect x="28" y="30" width="1" height="1"/><rect x="30" y="30" width="1" height="1"/><rect x="32" y="30" width="1" height="1"/><rect x="4" y="31" width="1" height="1"/><rect x="10" y="31" width="1" height="1"/><rect x="12" y="31" width="1" height="1"/><rect x="14" y="31" width="1" height="1"/><rect x="17" y="31" width="1" height="1"/><rect x="19" y="31" width="1" height="1"/><rect x="20" y="31" width="1" height="1"/><rect x="22" y="31" width="1" height="1"/><rect x="25" y="31" width="1" height="1"/><rect x="27" y="31" width="1" height="1"/><rect x="28" y="31" width="1" height="1"/><rect x="32" y="31" width="1" height="1"/><rect x="33" y="31" width="1" height="1"/><rect x="34" y="31" width="1" height="1"/><rect x="35" y="31" width="1" height="1"/><rect x="4" y="32" width="1" height="1"/><rect x="6" y="32" width="1" height="1"/><rect x="7" y="32" width="1" height="1"/><rect x="8" y="32" width="1" height="1"/><rect x="10" y="32" width="1" height="1"/><rect x="13" y="32" width="1" height="1"/><rect x="17" y="32" width="1" height="1"/><rect x="18" y="32" width="1" height="1"/><rect x="21" y="32" width="1" height="1"/><rect x="24" y="32" width="1" height="1"/><rect x="25" y="32" width="1" height="1"/><rect x="26" y="32" width="1" height="1"/><rect x="27" y="32" width="1" height="1"/><rect x="28" y="32" width="1" height="1"/><rect x="29" y="32" width="1" height="1"/><rect x="30" y="32" width="1" height="1"/><rect x="31" y="32" width="1" height="1"/><rect x="32" y="32" width="1" height="1"/><rect x="34" y="32" width="1" height="1"/><rect x="4" y="33" width="1" height="1"/><rect x="6" y="33" width="1" height="1"/><rect x="7" y="33" width="1" height="1"/><rect x="8" y="33" width="1" height="1"/><rect x="10" y="33" width="1" height="1"/><rect x="12" y="33" width="1" height="1"/><rect x="13" y="33" width="1" height="1"/><rect x="14" y="33" width="1" height="1"/><rect x="16" y="33" width="1" height="1"/><rect x="17" y="33" width="1" height="1"/><rect x="18" y="33" width="1" height="1"/><rect x="21" y="33" width="1" height="1"/><rect x="26" y="33" width="1" height="1"/><rect x="27" y="33" width="1" height="1"/><rect x="31" y="33" width="1" height="1"/><rect x="33" y="33" width="1" height="1"/><rect x="34" y="33" width="1" height="1"/><rect x="36" y="33" width="1" height="1"/><rect x="4" y="34" width="1" height="1"/><rect x="6" y="34" width="1" height="1"/><rect x="7" y="34" width="1" height="1"/><rect x="8" y="34" width="1" height="1"/><rect x="10" y="34" width="1" height="1"/><rect x="12" y="34" width="1" height="1"/><rect x="13" y="34" width="1" height="1"/><rect x="15" y="34" width="1" height="1"/><rect x="17" y="34" width="1" height="1"/><rect x="18" y="34" width="1" height="1"/><rect x="22" y="34" width="1" height="1"/><rect x="24" y="34" width="1" height="1"/><rect x="25" y="34" width="1" height="1"/><rect x="26" y="34" width="1" height="1"/><rect x="27" y="34" width="1" height="1"/><rect x="28" y="34" width="1" height="1"/><rect x="30" y="34" width="1" height="1"/><rect x="31" y="34" width="1" height="1"/><rect x="33" y="34" width="1" height="1"/><rect x="34" y="34" width="1" height="1"/><rect x="4" y="35" width="1" height="1"/><rect x="10" y="35" width="1" height="1"/><rect x="13" y="35" width="1" height="1"/><rect x="14" y="35" width="1" height="1"/><rect x="15" y="35" width="1" height="1"/><rect x="16" y="35" width="1" height="1"/><rect x="18" y="35" width="1" height="1"/><rect x="19" y="35" width="1" height="1"/><rect x="20" y="35" width="1" height="1"/><rect x="21" y="35" width="1" height="1"/><rect x="22" y="35" width="1" height="1"/><rect x="26" y="35" width="1" height="1"/><rect x="27" y="35" width="1" height="1"/><rect x="28" y="35" width="1" height="1"/><rect x="29" y="35" width="1" height="1"/><rect x="31" y="35" width="1" height="1"/><rect x="32" y="35" width="1" height="1"/><rect x="36" y="35" width="1" height="1"/><rect x="4" y="36" width="1" height="1"/><rect x="5" y="36" width="1" height="1"/><rect x="6" y="36" width="1" height="1"/><rect x="7" y="36" width="1" height="1"/><rect x="8" y="36" width="1" height="1"/><rect x="9" y="36" width="1" height="1"/><rect x="10" y="36" width="1" height="1"/><rect x="12" y="36" width="1" height="1"/><rect x="13" y="36" width="1" height="1"/><rect x="18" y="36" width="1" height="1"/><rect x="19" y="36" width="1" height="1"/><rect x="21" y="36" width="1" height="1"/><rect x="22" y="36" width="1" height="1"/><rect x="23" y="36" width="1" height="1"/><rect x="24" y="36" width="1" height="1"/><rect x="25" y="36" width="1" height="1"/><rect x="27" y="36" width="1" height="1"/><rect x="29" y="36" width="1" height="1"/><rect x="30" y="36" width="1" height="1"/><rect x="32" y="36" width="1" height="1"/><rect x="34" y="36" width="1" height="1"/></g></svg>';
  const qrBox = document.getElementById("club-qr-box");
  const qrModalBox = document.getElementById("club-qr-modal-box");
  if (qrBox) qrBox.innerHTML = qrSvg;
  if (qrModalBox) qrModalBox.innerHTML = qrSvg;

  const btnPrintQr = document.getElementById("btn-print-qr");
  if (btnPrintQr) {
    btnPrintQr.addEventListener("click", () => window.print());
  }

  /* Provjera obrazaca: obvezni podaci i ispravan kontakt. */
  const cleanText = (v) => String(v == null ? "" : v).replace(/[\u200B-\u200D\u2060\uFEFF]/g, "").trim();
  const fieldValue = (id) => cleanText(document.getElementById(id)?.value);
  const validEmail = (v) => {
    if (v.length > 254) return false;
    const parts = v.split("@");
    if (parts.length !== 2) return false;
    const [local, domain] = parts;
    if (!local || local.length > 64 || !/^[\p{L}\p{N}._%+'-]+$/u.test(local)) return false;
    if (local.startsWith(".") || local.endsWith(".") || local.includes("..")) return false;
    const labels = domain.split(".");
    if (labels.length < 2) return false;
    if (!labels.every((l) => l.length <= 63 && /^[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?$/u.test(l))) return false;
    return /^(?:\p{L}{2,}|xn--[a-z0-9-]{2,})$/iu.test(labels[labels.length - 1]);
  };
  const validPhone = (v) => {
    if (!/^\+?[0-9 ()./-]+$/.test(v)) return false;
    const compact = v.replace(/[ ()./-]/g, "");
    if (compact.startsWith("+385") || compact.startsWith("00385")) {
      const national = compact.startsWith("+") ? compact.slice(4) : compact.slice(5);
      return /^[1-9][0-9]{6,9}$/.test(national);
    }
    if (compact.startsWith("+")) return /^\+[1-9][0-9]{7,14}$/.test(compact);
    if (compact.startsWith("00")) return /^00[1-9][0-9]{7,14}$/.test(compact);
    return /^0[1-9][0-9]{6,9}$/.test(compact);
  };
  const validateFields = (form, errorEl, fields) => {
    if (!form || !errorEl) return false;
    form.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
    const errors = [];
    fields.forEach((f) => {
      const el = document.getElementById(f.id);
      const value = fieldValue(f.id);
      let msg = "";
      if (!value) msg = f.required;
      else if (f.contact && !validEmail(value) && !validPhone(value)) {
        msg = "Unesite ispravan broj telefona (npr. 091 234 5678 ili +385 91 234 5678) ili ispravnu e-mail adresu (npr. ana@primjer.hr).";
      } else if (f.max && value.length > f.max) {
        msg = f.label + " može imati najviše " + f.max + " znakova.";
      }
      if (msg) {
        errors.push({ el, msg });
        if (el) {
          el.setAttribute("aria-invalid", "true");
          el.setAttribute("aria-describedby", errorEl.id);
        }
      }
    });
    if (!errors.length) return true;
    errorEl.replaceChildren();
    errors.forEach((err, i) => {
      if (i) errorEl.appendChild(document.createElement("br"));
      errorEl.appendChild(document.createTextNode(err.msg));
    });
    if (errors[0].el) errors[0].el.focus();
    return false;
  };
  document.querySelectorAll("#booking-form, #club-form, #voucher-form").forEach((form) => {
    form.addEventListener("input", (e) => {
      if (e.target && e.target.removeAttribute) e.target.removeAttribute("aria-invalid");
    });
  });

  /* Vanna Style Club Form (separate unchecked GDPR consent) */
  const clubForm = document.getElementById("club-form");
  const clubError = document.getElementById("club-error");
  const clubConfirm = document.getElementById("club-confirm");
  const clubGdpr = document.getElementById("club-gdpr");
  if (clubGdpr) clubGdpr.checked = false;

  if (clubForm && clubError && clubConfirm) {
    clubForm.addEventListener("submit", (e) => {
      e.preventDefault();
      clubConfirm.hidden = true;
      clubConfirm.replaceChildren();
      if (!validateFields(clubForm, clubError, [
        { id: "club-name", required: "Unesite ime i prezime.", label: "Ime i prezime", max: 100 },
        { id: "club-contact", required: "Unesite broj mobitela ili e-mail adresu.", contact: true },
      ])) return;
      if (!clubGdpr || !clubGdpr.checked) {
        clubError.textContent = "Za učlanjenje u Vanna Style Club i primanje podsjetnika potrebna je vaša izričita GDPR privola.";
        if (clubGdpr) clubGdpr.focus();
        return;
      }
      clubError.textContent = "";
      const name = fieldValue("club-name");
      const code = "VS-CLUB-" + String(1000 + Math.floor(Math.random() * 8999));
      const box = document.createElement("div");
      box.className = "edit-notice";
      box.style.marginTop = "0.9rem";
      box.style.marginBottom = "0";
      const title = document.createElement("strong");
      title.textContent = "DEMO članstvo aktivirano (" + code + ")";
      box.append(title, document.createElement("br"),
        document.createTextNode("Dobrodošli, " + name + "! Vaša digitalna kartica (1 € = 1 bod) je spremna u demo prikazu. Odjava s podsjetnika moguća je u svakom trenutku jednim klikom ili porukom „STOP“."));
      clubConfirm.replaceChildren(box);
      clubConfirm.hidden = false;
    });
  }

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

  const voucherService = (opt) => opt.service || null;
  const updateVoucherPreview = () => {
    const opt = VOUCHER_OPTIONS.find((o) => o.id === vSelect?.value) || VOUCHER_OPTIONS[2];
    const toVal = (vTo?.value || "").trim();
    const fromVal = (vFrom?.value || "").trim();
    const msgVal = (vMsg?.value || "").trim();
    if (vPreviewTo) vPreviewTo.textContent = toVal || "Ime drage osobe";
    if (vPreviewSrv) vPreviewSrv.textContent = opt.label;
    if (vPreviewPrice) {
      vPreviewPrice.textContent = formatEur(opt.price);
      const preview = vPreviewPrice.closest(".voucher-preview");
      let note = document.getElementById("vp-special");
      if (!note && preview) {
        note = document.createElement("div");
        note.id = "vp-special";
        note.className = "voucher-special";
        preview.appendChild(note);
      }
      if (note) {
        note.innerHTML = specialHtml(voucherService(opt));
        note.hidden = !note.innerHTML;
      }
    }
    if (vPreviewMsg) vPreviewMsg.textContent = msgVal ? "„" + msgVal + "“" : "„Malo vremena samo za tebe u salonu Vanna Style.“";
    if (vPreviewFrom) vPreviewFrom.textContent = fromVal ? "Poklanja: " + fromVal : "Vanna Style · Ludbreg";
  };

  [vSelect, vTo, vFrom, vMsg].forEach((el) => {
    if (el) {
      el.addEventListener("input", updateVoucherPreview);
      el.addEventListener("change", updateVoucherPreview);
    }
  });
  updateVoucherPreview();

  if (voucherForm && voucherConfirm) {
    voucherForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const errorEl = document.getElementById("voucher-error");
      voucherConfirm.hidden = true;
      voucherConfirm.replaceChildren();
      if (!validateFields(voucherForm, errorEl, [
        { id: "voucher-to", required: "Unesite ime primatelja poklon-bona.", label: "Ime primatelja", max: 100 },
      ])) return;
      const opt = VOUCHER_OPTIONS.find((o) => o.id === vSelect?.value);
      if (!opt) {
        errorEl.textContent = "Odaberite uslugu za poklon-bon.";
        if (vSelect) vSelect.focus();
        return;
      }
      errorEl.textContent = "";
      const toVal = fieldValue("voucher-to");
      const fromVal = fieldValue("voucher-from");
      const msgVal = fieldValue("voucher-msg");
      const code = "VS-BON-DEMO-" + String(100 + Math.floor(Math.random() * 899));
      const box = document.createElement("div");
      box.className = "edit-notice";
      box.style.marginTop = "1rem";
      box.style.marginBottom = "0";
      const title = document.createElement("strong");
      title.textContent = "DEMO narudžba poklon-bona potvrđena (" + code + ")";
      box.append(title, document.createElement("br"),
        document.createTextNode("Za: " + toVal + " · Usluga: " + opt.label + " (" + formatEur(opt.price) + "). "));
      if (fromVal) box.append(document.createElement("br"), document.createTextNode("Poklanja: " + fromVal));
      if (msgVal) box.append(document.createElement("br"), document.createTextNode("Posveta: " + msgVal));
      const special = document.createElement("template");
      special.innerHTML = specialHtml(voucherService(opt)); // podaci cjenika, svi dijelovi su escapeani
      box.append(special.content, document.createElement("br"),
        document.createTextNode("U ovom demo prikazu nema naplate ni slanja e-maila."));
      voucherConfirm.replaceChildren(box);
      voucherConfirm.hidden = false;
    });
  }

  /* Legal & Utility Modals */
  const openModal = (id) => { const el = document.getElementById(id); if (el) el.classList.add("open"); };
  const closeAllModals = () => { document.querySelectorAll(".modal-backdrop.open").forEach((m) => m.classList.remove("open")); };
  document.querySelectorAll("[data-open-modal]").forEach((btn) => {
    btn.addEventListener("click", () => { const id = btn.getAttribute("data-open-modal"); if (id) openModal(id); });
  });
  document.querySelectorAll("[data-close-modal]").forEach((btn) => btn.addEventListener("click", closeAllModals));
  document.querySelectorAll(".modal-backdrop").forEach((b) => b.addEventListener("click", (e) => { if (e.target === b) b.classList.remove("open"); }));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAllModals();
  });

  /* Opći uvjeti: jedna verzija teksta — prozor prikazuje sadržaj stalne stranice uvjeti/index.html.
     Prozor je samo sloj iznad stranice, pa uneseni podaci obrasca ostaju netaknuti. */
  const TERMS_URL = "uvjeti/index.html";
  const termsBodyEl = document.getElementById("terms-modal-body");
  let termsLoaded = null;
  const loadTerms = () => {
    if (!termsLoaded) {
      termsLoaded = fetch(TERMS_URL, { cache: "no-cache" })
        .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
        .then((html) => {
          const doc = new DOMParser().parseFromString(html, "text/html");
          const article = doc.getElementById("uvjeti-tekst");
          if (!article || !termsBodyEl) throw new Error("Nema teksta uvjeta");
          article.querySelectorAll("h1, .eyebrow").forEach((el) => el.remove());
          termsBodyEl.innerHTML = "";
          termsBodyEl.appendChild(document.importNode(article, true));
          termsBodyEl.dataset.loaded = article.getAttribute("data-verzija") || "1";
          return true;
        })
        .catch((err) => { console.warn("Uvjeti se nisu učitali u prozor:", err); termsLoaded = null; return false; });
    }
    return termsLoaded;
  };
  document.querySelectorAll("[data-terms-modal]").forEach((a) => {
    a.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return; // nova kartica po želji korisnika
      e.preventDefault();
      loadTerms().then((ok) => {
        if (ok) openModal("modal-terms");
        else window.open(a.href, "_blank", "noopener");
      });
    });
  });
  loadTerms();

  /* === Dynamic Data-Driven Price List (63 services) & Anti-Overlap 15-min Calendar === */
  async function initDataDriven() {
    const [cfgRes, uslRes, csvRes] = await Promise.all([
      fetch("data/config.json"),
      fetch("data/usluge.json"),
      fetch("cjenik.csv", { cache: "no-cache" }).catch(() => null),
    ]);
    const config = await cfgRes.json();
    const uslugeData = await uslRes.json();
    const ALL_SERVICES = uslugeData.usluge;

    /* Cijene i oznake posebnog oblika prodaje čitaju se iz javnog CSV-a,
       kako bi se stranica i CSV uvijek podudarali. */
    try {
      if (!csvRes || !csvRes.ok) throw new Error("CSV nije dostupan");
      const lines = (await csvRes.text()).replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim() !== "");
      const rows = new Map();
      lines.slice(1).forEach((line) => {
        const c = line.split(";");
        if (c.length !== 5) throw new Error("Neispravan redak CSV-a");
        rows.set(c[0], c);
      });
      const parsed = ALL_SERVICES.map((u) => {
        const c = rows.get(u.naziv.replace(/;/g, ","));
        if (!c) throw new Error("Usluga nedostaje u CSV-u: " + u.naziv);
        const price = Number(c[1].replace(",", "."));
        const base = Number(c[3].replace(",", "."));
        if (!Number.isFinite(price) || !Number.isFinite(base) || !["DA", "NE"].includes(c[2])) throw new Error("Neispravni podaci u CSV-u: " + u.naziv);
        return { u, price, base, flag: c[2] };
      });
      parsed.forEach(({ u, price, base, flag }) => {
        if (u.cijena_eur !== price || u.bazna_cijena_eur !== base || u.posebni_oblik_prodaje !== flag) {
          console.warn("Upozorenje: podaci usluge razlikuju se od CSV-a, prikazuje se CSV:", u.naziv);
        }
        u.cijena_eur = price;
        u.bazna_cijena_eur = base;
        u.posebni_oblik_prodaje = flag;
      });
    } catch (err) {
      console.warn("Upozorenje: cjenik nije usklađen s CSV-om.", err);
    }
    ALL_SERVICES.filter(isSpecialSale).forEach((u) => {
      if (lowestPrice(u) === null) {
        console.warn("Upozorenje: nedostaje najniža cijena u prethodnih 30 dana za posebni oblik prodaje:", u.naziv);
      }
    });

    VOUCHER_OPTIONS.forEach((opt) => {
      const u = ALL_SERVICES.find((x) => x.naziv === opt.label);
      if (!u) return;
      opt.service = u;
      opt.price = u.cijena_eur;
      const option = vSelect && Array.from(vSelect.options).find((o) => o.value === opt.id);
      if (option) option.textContent = u.naziv + " — " + formatEur(u.cijena_eur) + (isSpecialSale(u) ? " — " + specialLabel(u) : "");
    });
    updateVoucherPreview();
    const MAIN_SERVICES = ALL_SERVICES.filter((u) => !u.isLengthSurcharge);
    const LENGTH_SURCHARGES = [
      { id: "kratka", naziv: "Kratka / standardna kosa", cijena_eur: 0, kalendar_slot_min: 0 },
      ...ALL_SERVICES.filter((u) => u.isLengthSurcharge),
    ];

    /* 1. Social links from config.json (hidden if empty — 0 dead links) */
    const socialEl = document.getElementById("social-links");
    if (socialEl && config.drustveneMreze) {
      const links = [];
      if (config.drustveneMreze.instagram) {
        links.push('<a class="link-btn" href="' + config.drustveneMreze.instagram + '" target="_blank" rel="noopener noreferrer">Instagram</a>');
      }
      if (config.drustveneMreze.facebook) {
        links.push('<a class="link-btn" href="' + config.drustveneMreze.facebook + '" target="_blank" rel="noopener noreferrer">Facebook</a>');
      }
      if (links.length) {
        socialEl.innerHTML = links.join("");
        socialEl.hidden = false;
      }
    }

    /* 2. Top "od" price cards & collapsible/filterable 63-service list */
    const rangesGrid = document.getElementById("ranges-grid");
    const surchargeNote = document.getElementById("surcharge-note");
    const catChipsEl = document.getElementById("cat-chips");
    const priceSearchEl = document.getElementById("price-search");
    const priceListEl = document.getElementById("price-list");
    const priceCountEl = document.getElementById("price-count-label");
    const toggleBarEl = document.getElementById("price-toggle-bar");
    const toggleBtnEl = document.getElementById("btn-toggle-all-prices");
    const jumpFullBtn = document.getElementById("btn-jump-full-price");

    if (surchargeNote && uslugeData.meta?.napomena_cijene) {
      surchargeNote.textContent = uslugeData.meta.napomena_cijene.replace(/^\s*\+\s*doplata za duljinu\/gustoću kose:\s*/i, "");
    }

    const priceState = { category: "Sve", query: "", expanded: false };
    const categories = ["Sve", ...Array.from(new Set(ALL_SERVICES.map((u) => u.kategorija)))];

    if (rangesGrid && Array.isArray(uslugeData.rasponi)) {
      rangesGrid.innerHTML = "";
      uslugeData.rasponi.forEach((r) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "range-card";
        btn.innerHTML =
          '<span class="range-card-group">' + r.grupa + "</span>" +
          '<span class="range-card-price">' + (r.cijenaOd || r.raspon) + "</span>" +
          '<span class="range-card-desc">' + r.opis + "</span>" +
          ALL_SERVICES.filter((u) => u.kategorija === r.kategorijaFilter && isSpecialSale(u)).map((u) => specialHtml(u, true)).join("");
        btn.addEventListener("click", () => {
          priceState.category = r.kategorijaFilter;
          priceState.expanded = true;
          renderPriceChips();
          renderPriceList();
          const target = document.getElementById("puni-cjenik");
          if (target) target.scrollIntoView({ behavior: "smooth" });
        });
        rangesGrid.appendChild(btn);
      });
    }

    const renderPriceChips = () => {
      if (!catChipsEl) return;
      catChipsEl.innerHTML = "";
      categories.forEach((cat) => {
        const count = cat === "Sve" ? ALL_SERVICES.length : ALL_SERVICES.filter((u) => u.kategorija === cat).length;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "cat-chip" + (priceState.category === cat ? " active" : "");
        b.textContent = cat + " (" + count + ")";
        b.addEventListener("click", () => {
          priceState.category = cat;
          priceState.expanded = true;
          renderPriceChips();
          renderPriceList();
        });
        catChipsEl.appendChild(b);
      });
    };

    const mobilePrices = window.matchMedia("(max-width: 760px)");
    const initialPriceLimit = () => mobilePrices.matches ? 5 : 10;
    if (mobilePrices.addEventListener) mobilePrices.addEventListener("change", () => renderPriceList());

    const renderPriceList = () => {
      if (!priceListEl) return;
      const q = priceState.query.trim().toLowerCase();
      const filtered = ALL_SERVICES.filter((u) => {
        const matchCat = priceState.category === "Sve" || u.kategorija === priceState.category;
        const matchQ = !q || u.naziv.toLowerCase().includes(q) || u.kategorija.toLowerCase().includes(q) || (u.napomena || "").toLowerCase().includes(q);
        return matchCat && matchQ;
      });

      const initial = initialPriceLimit();
      const limit = (priceState.expanded || q || priceState.category !== "Sve") ? filtered.length : initial;
      const visible = filtered.slice(0, limit);

      if (priceCountEl) {
        const total = ALL_SERVICES.length;
        const genitive = (n) => {
          const last = n % 10, lastTwo = n % 100;
          return last >= 1 && last <= 4 && !(lastTwo >= 11 && lastTwo <= 14) ? "usluge" : "usluga";
        };
        const isFiltered = Boolean(q) || priceState.category !== "Sve";
        if (isFiltered && filtered.length === 0) {
          priceCountEl.textContent = "Nema pronađenih usluga";
        } else if (isFiltered) {
          priceCountEl.textContent = "Prikazano " + visible.length + " od ukupno " + total + " " + genitive(total);
        } else {
          priceCountEl.textContent = "Prikazano " + visible.length + " od " + total + " " + genitive(total);
        }
      }

      if (toggleBarEl && toggleBtnEl) {
        if (filtered.length > initial && !q && priceState.category === "Sve") {
          toggleBarEl.hidden = false;
          toggleBtnEl.setAttribute("aria-expanded", String(priceState.expanded));
          toggleBtnEl.textContent = priceState.expanded
            ? "Sažmi cjenik (prikaži prvih " + initial + ")"
            : "Prikaži svih " + filtered.length + " usluga";
        } else {
          toggleBarEl.hidden = true;
        }
      }

      priceListEl.innerHTML = "";
      if (!visible.length) {
        priceListEl.innerHTML = '<div style="padding:1.5rem;text-align:center;color:var(--muted);">Nema usluga za zadani pojam pretrage.</div>';
        return;
      }

      visible.forEach((u) => {
        const row = document.createElement("div");
        row.className = "price-row-compact";
        row.setAttribute("role", "row");
        const metaParts = ["Okvirno " + u.okvirno_trajanje_min + " min"];
        if (u.napomena) metaParts.push(u.napomena);
        const actionHtml = u.isLengthSurcharge
          ? '<span class="price-pill">Dodaje se uz glavnu uslugu</span>'
          : '<button type="button" class="btn btn-outline-dark btn-sm" data-pick-service="' + u.id + '">' + (u.requiresSalonApproval ? "Zahtjev" : "Odaberi") + "</button>";
        row.innerHTML =
          '<div class="price-details" role="cell">' +
          '  <h3 class="price-title">' + u.naziv + "</h3>" +
          '  <p class="price-meta"><span class="price-cat-tag">' + u.kategorija + "</span> " + metaParts.join(" · ") + "</p>" +
          "</div>" +
          '<div class="price-amount" role="cell">' +
          '  <span class="price-eur">' + formatEur(u.cijena_eur) + "</span>" +
          '  <span class="price-base">Bazna (10. 9. 2026.): ' + formatEur(u.bazna_cijena_eur) + "</span>" +
          "</div>" +
          '<div class="price-action" role="cell">' + actionHtml + "</div>" +
          (isSpecialSale(u) ? '<div class="price-special" role="cell">' + specialHtml(u) + "</div>" : "");
        priceListEl.appendChild(row);
      });

      priceListEl.querySelectorAll("[data-pick-service]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sid = btn.getAttribute("data-pick-service");
          if (sid) selectServiceInBooking(sid);
        });
      });
    };

    if (priceSearchEl) {
      priceSearchEl.addEventListener("input", () => {
        priceState.query = priceSearchEl.value;
        renderPriceList();
      });
    }
    if (toggleBtnEl) {
      toggleBtnEl.addEventListener("click", () => {
        priceState.expanded = !priceState.expanded;
        renderPriceList();
      });
    }
    if (jumpFullBtn) {
      jumpFullBtn.addEventListener("click", () => {
        priceState.category = "Sve";
        priceState.expanded = true;
        renderPriceChips();
        renderPriceList();
      });
    }

    renderPriceChips();
    renderPriceList();

    /* 3. Kalendar bez preklapanja (15-min mreža). Sve vrijeme računa se prema Europe/Zagreb,
          neovisno o vremenskoj zoni posjetitelja (uključujući ljetno/zimsko vrijeme). */
    const STORAGE_KEY = "vanna-style-demo-v4-blocks";
    const TZ = "Europe/Zagreb";
    const kal = config.kalendar || {};
    const numOr = (v, def) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Number(v) : def);
    const startISO = kal.pocetakRezervacija || "2027-01-04";
    const endISO = kal.zadnjiDatum || "2027-12-31";
    const holidays = kal.blagdaniHR || {};
    const stepMin = numOr(kal.korakMin, 15);
    const minNoticeH = numOr(kal.minNajavaSati, 2);
    const cancelH = numOr(kal.otkazDoSati, 24);
    const minNoticeMs = minNoticeH * 3600000;
    const cancelMs = cancelH * 3600000;
    const longThreshold = numOr(kal.dugaUslugaPragMin, 150);
    const longBanHours = numOr(kal.dugaUslugaZabranaZadnjaSata, 3);
    const obrt = config.obrt || {};
    const phoneHtml =
      '<a class="tel" href="' + (obrt.telefonFiksniHref || "tel:+38542810586") + '">' + (obrt.telefonFiksni || "042 810 586") + "</a>" +
      (obrt.telefonMobitel ? ' ili <a class="tel" href="' + obrt.telefonMobitelHref + '">' + obrt.telefonMobitel + "</a>" : "");
    const hoursWord = (h) => (h % 10 >= 2 && h % 10 <= 4 && (h % 100 < 12 || h % 100 > 14) ? "sata" : "sati");
    const noticeText = minNoticeH + " " + hoursWord(minNoticeH);
    const cancelText = cancelH + " " + hoursWord(cancelH);

    /* --- Vrijeme u Zagrebu --- */
    const zgFmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
    });
    const zgParts = (ms) => {
      const o = {};
      zgFmt.formatToParts(new Date(ms)).forEach((p) => { if (p.type !== "literal") o[p.type] = Number(p.value); });
      if (o.hour === 24) o.hour = 0;
      return o;
    };
    const zgOffsetMs = (ms) => {
      const p = zgParts(ms);
      const whole = ms - (((ms % 1000) + 1000) % 1000);
      return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - whole;
    };
    /* Zidno vrijeme u Zagrebu (datum + minute od ponoći) → apsolutni trenutak (ms). */
    const zgToEpoch = (iso, min) => {
      const p = iso.split("-").map(Number);
      const wall = Date.UTC(p[0], p[1] - 1, p[2], 0, min);
      const t1 = wall - zgOffsetMs(wall);
      return wall - zgOffsetMs(t1);
    };
    const zgNow = () => {
      const ms = Date.now();
      const p = zgParts(ms);
      return { ms, iso: p.year + "-" + pad2(p.month) + "-" + pad2(p.day), min: p.hour * 60 + p.minute };
    };
    const zgDateTimeHr = (ms) => {
      const p = zgParts(ms);
      return pad2(p.day) + ". " + pad2(p.month) + ". " + p.year + ". u " + pad2(p.hour) + ":" + pad2(p.minute);
    };

    /* --- Kalendarski datumi kao ISO nizovi (bez ovisnosti o lokalnoj zoni preglednika) --- */
    const isoNums = (iso) => iso.split("-").map(Number);
    const isoMake = (y, m0, d) => y + "-" + pad2(m0 + 1) + "-" + pad2(d);
    const isoWeekday = (iso) => { const p = isoNums(iso); return new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay(); };
    const isoAddDays = (iso, n) => {
      const p = isoNums(iso);
      const t = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
      return isoMake(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
    };
    const isoHr = (iso) => { const p = isoNums(iso); return pad2(p[2]) + ". " + pad2(p[1]) + ". " + p[0] + "."; };
    const isValidISO = (iso) => /^\d{4}-\d{2}-\d{2}$/.test(iso) && isoAddDays(iso, 0) === iso;
    const maxISO = (a, b) => (a > b ? a : b);
    const firstBookableISO = (now) => maxISO(startISO, now.iso);

    const loadUserBlocks = () => {
      try {
        const raw = window.sessionStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(parsed)) return [];
        /* Postojeći ispravni demo zapisi zadržavaju se. Neispravni se zanemaruju.
           Iz pohrane se preuzimaju samo očekivana polja. */
        return parsed.filter((b) =>
          b && typeof b === "object" &&
          typeof b.dateISO === "string" && isValidISO(b.dateISO) &&
          Number.isInteger(b.startMin) && Number.isInteger(b.endMin) &&
          b.startMin >= 0 && b.endMin <= 1440 && b.startMin < b.endMin &&
          typeof b.code === "string" && b.code.length > 0
        ).map((b) => ({ dateISO: b.dateISO, startMin: b.startMin, endMin: b.endMin, code: b.code }));
      } catch (e) {
        return [];
      }
    };
    let userBlocks = loadUserBlocks();
    const saveUserBlocks = () => {
      try { window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(userBlocks)); } catch (e) {}
    };

    // Bez simuliranih zauzetih termina: zauzeto je samo ono što je stvarno rezervirano (sessionStorage).
    const getWorkingWindow = (iso) => {
      if (!iso || iso < startISO || iso > endISO) return null;
      const wd = isoWeekday(iso);
      if (wd === 0 || holidays[iso]) return null;
      return wd === 6 ? config.radnoVrijeme.sub : config.radnoVrijeme.ponPet;
    };

    const overlaps = (startMin, endMin, blocks) =>
      blocks.some((b) => startMin < b.endMin && endMin > b.startMin);

    const mainCategories = Array.from(new Set(MAIN_SERVICES.map((u) => u.kategorija)));

    const bookState = {
      category: MAIN_SERVICES[0].kategorija,
      serviceId: MAIN_SERVICES[0].id,
      lengthId: "kratka",
      viewYear: isoNums(startISO)[0],
      viewMonth: isoNums(startISO)[1] - 1,
      selectedISO: null,
      selectedStartMin: null,
      editing: null, // { code, booking } dok traje izmjena postojećeg termina
    };
    let currentBooking = null; // posljednja prikazana potvrda (radi izmjene/otkaza)

    const bookCatEl = document.getElementById("book-category");
    const bookSrvEl = document.getElementById("book-service");
    const bookInfoEl = document.getElementById("book-service-info");
    const lengthOptionsEl = document.getElementById("length-options");
    const calendarSectionEl = document.getElementById("calendar-section");
    const approvalSectionEl = document.getElementById("approval-section");
    const calMonthEl = document.getElementById("cal-month");
    const calDaysEl = document.getElementById("cal-days");
    const calPrevBtn = document.getElementById("cal-prev");
    const calNextBtn = document.getElementById("cal-next");
    const slotsDateLabelEl = document.getElementById("slots-date-label");
    const slotsRuleNoteEl = document.getElementById("slots-rule-note");
    const slotsGridEl = document.getElementById("slots-grid");
    const sumServicesEl = document.getElementById("sum-services");
    const sumLengthEl = document.getElementById("sum-length");
    const sumSlotLenEl = document.getElementById("sum-slot-len");
    const sumDateEl = document.getElementById("sum-date");
    const sumSlotEl = document.getElementById("sum-slot");
    const sumTotalEl = document.getElementById("sum-total");
    const bookingFormEl = document.getElementById("booking-form");
    const bookingErrorEl = document.getElementById("booking-error");
    const bookingConfirmEl = document.getElementById("booking-confirm");
    const editNoticeEl = document.getElementById("edit-notice");
    const submitBtnEl = document.getElementById("btn-submit-booking");
    const weddingDateEl = document.getElementById("wedding-date");

    const setError = (text, withPhones = false) => {
      if (!bookingErrorEl) return;
      bookingErrorEl.textContent = text || "";
      if (!withPhones) return;
      const addPhone = (href, label) => {
        const link = document.createElement("a");
        link.className = "tel";
        const target = String(href || "");
        if (/^tel:\+?[0-9]+$/.test(target)) link.setAttribute("href", target);
        link.textContent = String(label || "");
        bookingErrorEl.appendChild(link);
      };
      addPhone(obrt.telefonFiksniHref || "tel:+38542810586", obrt.telefonFiksni || "042 810 586");
      if (obrt.telefonMobitel) {
        bookingErrorEl.appendChild(document.createTextNode(" ili "));
        addPhone(obrt.telefonMobitelHref, obrt.telefonMobitel);
      }
      bookingErrorEl.appendChild(document.createTextNode("."));
    };

    const getCurrentService = () => MAIN_SERVICES.find((u) => u.id === bookState.serviceId) || MAIN_SERVICES[0];
    const getCurrentLength = () => LENGTH_SURCHARGES.find((l) => l.id === bookState.lengthId) || LENGTH_SURCHARGES[0];
    const getTotalSlotMin = () => getCurrentService().kalendar_slot_min + getCurrentLength().kalendar_slot_min;
    const getTotalPrice = () => getCurrentService().cijena_eur + getCurrentLength().cijena_eur;
    const isWeddingSelected = () => Boolean(getCurrentService().requiresSalonApproval);

    /* Svi počeci za dan, s oznakama: busy (preklapanje), tooSoon (prošlo ili < minNajavaSati). */
    const getSlotsFor = (iso, nowMs) => {
      const win = getWorkingWindow(iso);
      if (!win) return [];
      const slotMin = getTotalSlotMin();
      const editingCode = bookState.editing ? bookState.editing.code : null;
      const busy = userBlocks.filter((b) => b.dateISO === iso && b.code !== editingCode);
      const isLong = slotMin >= longThreshold;
      const latestAllowedStart = isLong ? (win.doMin - longBanHours * 60) : (win.doMin - slotMin);
      // Unutar radnog vremena (09–17) nema prijelaza ljetnog/zimskog vremena, pa je pomak dana stalan.
      const dayBase = zgToEpoch(iso, win.odMin);
      const out = [];
      for (let m = win.odMin; m + slotMin <= win.doMin; m += stepMin) {
        if (isLong && m > latestAllowedStart) continue;
        const isBusy = overlaps(m, m + slotMin, busy);
        const tooSoon = dayBase + (m - win.odMin) * 60000 - nowMs < minNoticeMs;
        out.push({ startMin: m, endMin: m + slotMin, time: minToTime(m), busy: isBusy, tooSoon, available: !isBusy && !tooSoon });
      }
      return out;
    };
    const dayHasFree = (iso, nowMs) => getSlotsFor(iso, nowMs).some((s) => s.available);
    const findFirstAvailable = (now) => {
      for (let iso = firstBookableISO(now); iso <= endISO; iso = isoAddDays(iso, 1)) {
        if (dayHasFree(iso, now.ms)) return iso;
      }
      return null;
    };
    const canModifyBooking = (booking, nowMs) => zgToEpoch(booking.dateISO, booking.startMin) - nowMs >= cancelMs;

    const showMonthOf = (iso) => {
      const p = isoNums(iso);
      bookState.viewYear = p[0];
      bookState.viewMonth = p[1] - 1;
    };
    const clampViewMonth = (now) => {
      const minP = isoNums(firstBookableISO(now));
      const maxP = isoNums(endISO);
      const key = bookState.viewYear * 12 + bookState.viewMonth;
      const minKey = minP[0] * 12 + (minP[1] - 1);
      const maxKey = maxP[0] * 12 + (maxP[1] - 1);
      const k = Math.min(Math.max(key, minKey), Math.max(minKey, maxKey));
      bookState.viewYear = Math.floor(k / 12);
      bookState.viewMonth = k % 12;
    };

    /* Ako odabrani dan/termin više nije slobodan, odaberi prvi dan sa slobodnim terminom. */
    const ensureValidSlot = () => {
      const now = zgNow();
      let slots = bookState.selectedISO ? getSlotsFor(bookState.selectedISO, now.ms) : [];
      if (!slots.some((s) => s.available)) {
        const first = findFirstAvailable(now);
        bookState.selectedISO = first;
        if (first) showMonthOf(first);
        slots = first ? getSlotsFor(first, now.ms) : [];
      }
      if (!slots.some((s) => s.available && s.startMin === bookState.selectedStartMin)) {
        const firstFree = slots.find((s) => s.available);
        bookState.selectedStartMin = firstFree ? firstFree.startMin : null;
      }
      clampViewMonth(now);
    };

    const demoNoteEl = document.getElementById("booking-demo-note");
    const updateSubmitLabel = () => {
      const wedding = isWeddingSelected();
      if (demoNoteEl) {
        demoNoteEl.innerHTML = wedding
          ? "<strong>Samo demonstracija:</strong> ovo je demonstracijski zahtjev za vjenčanu frizuru. Salon ga ne prima i neće vam se javiti. Za stvarni dogovor nazovite salon: " + phoneHtml + "."
          : "<strong>Samo demonstracija:</strong> potvrdom se ne stvara stvarna rezervacija i salon ovaj termin ne prima. Za stvarni termin nazovite salon: " + phoneHtml + ".";
      }
      if (!submitBtnEl) return;
      if (wedding) submitBtnEl.textContent = "Pošalji demonstracijski zahtjev (DEMO)";
      else submitBtnEl.textContent = bookState.editing ? "Potvrdi izmjenu termina (DEMO)" : "Potvrdi termin (DEMO)";
    };
    const termsLinksHtml =
      '<p class="confirm-terms">Uvjeti koji bi vrijedili za stvarni termin: ' +
      '<a href="uvjeti/index.html" target="_blank" rel="noopener">Opći uvjeti rezervacije (prijedlog) ↗</a> · ' +
      '<a href="uvjeti/index.html" download="vanna-style-opci-uvjeti-rezervacije-prijedlog-2026-12-27.html">preuzmi kopiju</a></p>';

    const renderServicePickers = () => {
      if (bookCatEl) {
        bookCatEl.innerHTML = mainCategories.map((c) => '<option value="' + c + '"' + (c === bookState.category ? " selected" : "") + ">" + c + "</option>").join("");
      }
      const inCat = MAIN_SERVICES.filter((u) => u.kategorija === bookState.category);
      if (!inCat.some((u) => u.id === bookState.serviceId)) {
        bookState.serviceId = inCat[0].id;
      }
      if (bookSrvEl) {
        bookSrvEl.innerHTML = inCat.map((u) =>
          '<option value="' + u.id + '"' + (u.id === bookState.serviceId ? " selected" : "") + ">" +
          u.naziv + " — " + formatEur(u.cijena_eur) + " (" + u.kalendar_slot_min + " min)" + (isSpecialSale(u) ? " — " + specialLabel(u) : "") + "</option>"
        ).join("");
      }
      const srv = getCurrentService();
      if (bookInfoEl) {
        bookInfoEl.textContent = "Okvirno trajanje: " + srv.okvirno_trajanje_min + " min · Termin s pripremom: " + srv.kalendar_slot_min + " min" + (srv.napomena ? " · " + srv.napomena : "");
        if (isSpecialSale(srv)) bookInfoEl.insertAdjacentHTML("beforeend", specialHtml(srv));
      }
      const isWedding = Boolean(srv.requiresSalonApproval);
      if (calendarSectionEl) calendarSectionEl.hidden = isWedding;
      if (approvalSectionEl) approvalSectionEl.hidden = !isWedding;
      updateSubmitLabel();
    };

    const renderLengthOptions = () => {
      if (!lengthOptionsEl) return;
      lengthOptionsEl.innerHTML = "";
      LENGTH_SURCHARGES.forEach((opt) => {
        const selected = bookState.lengthId === opt.id;
        const label = document.createElement("label");
        label.className = "length-chip" + (selected ? " selected" : "");
        const priceTag = opt.cijena_eur > 0 ? "+" + formatEur(opt.cijena_eur) + " · +" + opt.kalendar_slot_min + " min" : "Bez doplate (+0 min)";
        label.innerHTML =
          '<input type="radio" name="hair-length" value="' + opt.id + '"' + (selected ? " checked" : "") + ">" +
          "<strong>" + opt.naziv + "</strong>" +
          "<span>" + priceTag + "</span>" + specialHtml(opt);
        label.querySelector("input").addEventListener("change", () => {
          bookState.lengthId = opt.id;
          renderLengthOptions();
          refreshBooking();
        });
        lengthOptionsEl.appendChild(label);
      });
    };

    const renderCalendar = () => {
      if (!calDaysEl || !calMonthEl) return;
      const now = zgNow();
      calMonthEl.textContent = MONTHS_HR[bookState.viewMonth] + " " + bookState.viewYear + ".";
      const minP = isoNums(firstBookableISO(now));
      const maxP = isoNums(endISO);
      const key = bookState.viewYear * 12 + bookState.viewMonth;
      if (calPrevBtn) calPrevBtn.disabled = key <= minP[0] * 12 + (minP[1] - 1);
      if (calNextBtn) calNextBtn.disabled = key >= maxP[0] * 12 + (maxP[1] - 1);

      calDaysEl.innerHTML = "";
      const firstISO = isoMake(bookState.viewYear, bookState.viewMonth, 1);
      const offset = (isoWeekday(firstISO) + 6) % 7;
      const daysInMonth = new Date(Date.UTC(bookState.viewYear, bookState.viewMonth + 1, 0)).getUTCDate();

      for (let i = 0; i < offset; i++) {
        const sp = document.createElement("span");
        sp.className = "cal-day empty";
        calDaysEl.appendChild(sp);
      }

      for (let day = 1; day <= daysInMonth; day++) {
        const iso = isoMake(bookState.viewYear, bookState.viewMonth, day);
        const holidayName = holidays[iso];
        const isSunday = isoWeekday(iso) === 0;
        const isPast = iso < now.iso;
        const isBeforeStart = iso < startISO || iso > endISO;
        const isSelected = bookState.selectedISO === iso;
        const closed = isBeforeStart || isSunday || Boolean(holidayName);
        const hasFree = !closed && !isPast && dayHasFree(iso, now.ms);

        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.date = iso;
        btn.className = "cal-day" + (isSelected ? " selected" : "") + (holidayName ? " holiday" : "") + (isPast ? " past" : "");
        btn.textContent = String(day);
        btn.disabled = !hasFree;
        if (holidayName) {
          btn.title = "Državni blagdan RH (" + holidayName + ") — zatvoreno";
          btn.setAttribute("aria-label", isoHr(iso) + " blagdan " + holidayName + ", zatvoreno");
        } else if (isSunday) {
          btn.title = "Nedjelja — zatvoreno";
          btn.setAttribute("aria-label", isoHr(iso) + " nedjelja, zatvoreno");
        } else if (isPast) {
          btn.title = "Prošli datum";
          btn.setAttribute("aria-label", isoHr(iso) + " prošli datum, nije dostupno");
        } else if (!hasFree && !isBeforeStart) {
          btn.title = "Nema slobodnih online termina";
          btn.setAttribute("aria-label", isoHr(iso) + ", nema slobodnih online termina");
        } else {
          btn.setAttribute("aria-label", isoHr(iso));
        }
        btn.addEventListener("click", () => {
          bookState.selectedISO = iso;
          setError("");
          refreshBooking();
        });
        calDaysEl.appendChild(btn);
      }
    };

    const renderSlots = () => {
      if (!slotsGridEl || !slotsDateLabelEl) return;
      const now = zgNow();
      const iso = bookState.selectedISO;
      slotsDateLabelEl.textContent = iso ? isoHr(iso) : "—";
      const slotMin = getTotalSlotMin();
      const isLong = slotMin >= longThreshold;
      const win = getWorkingWindow(iso);
      const all = iso ? getSlotsFor(iso, now.ms) : [];
      const slots = all.filter((s) => !s.tooSoon);

      if (slotsRuleNoteEl) {
        const notes = [];
        if (isLong && win) {
          notes.push("Ovaj termin traje " + slotMin + " min. Dulji termini (" + longThreshold + " min ili više) ne počinju u zadnja " + longBanHours + " sata radnog vremena; najkasniji početak je u " + minToTime(win.doMin - longBanHours * 60) + ".");
        }
        if (all.some((s) => s.tooSoon)) {
          notes.push("Online rezervacija moguća je najmanje " + noticeText + " unaprijed (vrijeme Europe/Zagreb) — raniji današnji počeci nisu prikazani.");
        }
        slotsRuleNoteEl.hidden = !notes.length;
        slotsRuleNoteEl.textContent = notes.join(" ");
      }

      slotsGridEl.innerHTML = "";
      if (!iso) {
        slotsGridEl.innerHTML = '<p class="slots-empty" style="grid-column:1/-1;color:var(--muted);font-size:0.88rem;margin:0;">Trenutačno nema slobodnih online termina za odabranu uslugu do ' + isoHr(endISO) + " Za dogovor termina nazovite salon: " + phoneHtml + ".</p>";
        return;
      }
      if (!slots.length) {
        slotsGridEl.innerHTML = '<p class="slots-empty" style="grid-column:1/-1;color:var(--muted);font-size:0.88rem;margin:0;">Nema slobodnih termina za odabranu uslugu na ovaj dan. Odaberite drugi datum.</p>';
        return;
      }

      slots.forEach((slot) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.startMin = String(slot.startMin);
        btn.className = "slot-btn" + (bookState.selectedStartMin === slot.startMin ? " selected" : "");
        btn.disabled = slot.busy;
        btn.innerHTML = slot.time + (slot.busy ? "<small>Zauzeto</small>" : "");
        btn.setAttribute("aria-label", slot.time + (slot.busy ? ", zauzeto" : ", slobodan termin"));
        btn.setAttribute("aria-pressed", String(!slot.busy && bookState.selectedStartMin === slot.startMin));
        btn.addEventListener("click", () => {
          bookState.selectedStartMin = slot.startMin;
          setError("");
          renderSlots();
          renderSummary();
        });
        slotsGridEl.appendChild(btn);
      });
    };

    const renderSummary = () => {
      const srv = getCurrentService();
      const len = getCurrentLength();
      const totalMin = getTotalSlotMin();

      if (sumServicesEl) sumServicesEl.textContent = srv.naziv;
      if (sumLengthEl) sumLengthEl.textContent = len.cijena_eur > 0 ? len.naziv + " (+" + formatEur(len.cijena_eur) + ")" : len.naziv;
      if (sumSlotLenEl) sumSlotLenEl.textContent = totalMin + " min (okvirno)";
      if (sumTotalEl) sumTotalEl.textContent = formatEur(getTotalPrice());
      const sumSpecialEl = document.getElementById("sum-special");
      if (sumSpecialEl) {
        sumSpecialEl.innerHTML = specialListHtml([srv, len]);
        sumSpecialEl.hidden = !sumSpecialEl.innerHTML;
      }

      if (isWeddingSelected()) {
        const wVal = weddingDateEl?.value || "";
        const wTime = document.getElementById("wedding-time")?.value?.trim() || "Na potvrdu salona";
        if (sumDateEl) sumDateEl.textContent = isValidISO(wVal) ? isoHr(wVal) : "po dogovoru";
        if (sumSlotEl) sumSlotEl.textContent = wTime + " (zahtjev)";
      } else {
        if (sumDateEl) sumDateEl.textContent = bookState.selectedISO ? isoHr(bookState.selectedISO) : "—";
        if (sumSlotEl) {
          sumSlotEl.textContent = bookState.selectedISO && bookState.selectedStartMin !== null
            ? minToTime(bookState.selectedStartMin) + " – " + minToTime(bookState.selectedStartMin + totalMin)
            : "Nema slobodnog termina";
        }
      }
    };

    /* Vjenčane frizure: prošli datumi i datumi prije početka rezervacija nisu dopušteni. */
    const weddingMinISO = () => firstBookableISO(zgNow());
    const updateWeddingMin = () => {
      if (!weddingDateEl) return;
      const min = weddingMinISO();
      weddingDateEl.min = min;
      weddingDateEl.max = endISO;
      if (weddingDateEl.value && isValidISO(weddingDateEl.value) && weddingDateEl.value < min && !weddingDateEl.dataset.touched) {
        weddingDateEl.value = min;
      }
    };

    /* Ponovno izračunaj sve prema trenutnom vremenu (stranica može dugo ostati otvorena). */
    function refreshBooking() {
      const prevISO = bookState.selectedISO;
      const prevStart = bookState.selectedStartMin;
      const formVisible = bookingFormEl && !bookingFormEl.hidden;
      ensureValidSlot();
      const prevSlot = prevISO && prevStart !== null ? getSlotsFor(prevISO, zgNow().ms).find((s) => s.startMin === prevStart) : null;
      if (formVisible && prevSlot && prevSlot.tooSoon && !isWeddingSelected() &&
          (prevISO !== bookState.selectedISO || prevStart !== bookState.selectedStartMin)) {
        setError("Termin " + isoHr(prevISO) + " u " + minToTime(prevStart) + " više nije dostupan online (prošao je ili počinje za manje od " + noticeText + "). Odabran je sljedeći slobodan termin — provjerite ga prije potvrde.");
      }
      updateWeddingMin();
      renderCalendar();
      renderSlots();
      renderSummary();
      updateConfirmActions();
    }

    function selectServiceInBooking(sid) {
      const srv = MAIN_SERVICES.find((u) => u.id === sid);
      if (!srv) return;
      bookState.category = srv.kategorija;
      bookState.serviceId = srv.id;
      renderServicePickers();
      refreshBooking();
      const target = document.getElementById("rezervacija");
      if (target) target.scrollIntoView({ behavior: "smooth" });
    }

    if (bookCatEl) {
      bookCatEl.addEventListener("change", () => {
        bookState.category = bookCatEl.value;
        renderServicePickers();
        refreshBooking();
      });
    }
    if (bookSrvEl) {
      bookSrvEl.addEventListener("change", () => {
        bookState.serviceId = bookSrvEl.value;
        renderServicePickers();
        refreshBooking();
      });
    }
    const moveMonth = (delta) => {
      bookState.viewMonth += delta;
      if (bookState.viewMonth < 0) { bookState.viewMonth = 11; bookState.viewYear -= 1; }
      if (bookState.viewMonth > 11) { bookState.viewMonth = 0; bookState.viewYear += 1; }
      clampViewMonth(zgNow()); // navigacija nikad ne vodi u prošlost
      renderCalendar();
    };
    if (calPrevBtn) calPrevBtn.addEventListener("click", () => moveMonth(-1));
    if (calNextBtn) calNextBtn.addEventListener("click", () => moveMonth(1));
    ["wedding-date", "wedding-time"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("input", () => {
        if (el === weddingDateEl) weddingDateEl.dataset.touched = "1";
        renderSummary();
      });
    });

    const releaseBlockByCode = (code) => {
      userBlocks = userBlocks.filter((b) => b.code !== code);
      saveUserBlocks();
    };

    const showForm = () => {
      if (bookingConfirmEl) bookingConfirmEl.hidden = true;
      if (bookingFormEl) bookingFormEl.hidden = false;
    };
    const exitEditMode = () => {
      bookState.editing = null;
      if (editNoticeEl) { editNoticeEl.hidden = true; editNoticeEl.innerHTML = ""; }
      updateSubmitLabel();
    };

    /* Izmjena/otkaz online samo do otkazDoSati prije termina; nakon toga upućujemo na telefon. */
    function updateConfirmActions() {
      if (!currentBooking || !bookingConfirmEl || bookingConfirmEl.hidden) return;
      const policyEl = document.getElementById("booking-policy");
      const editBtn = document.getElementById("btn-edit-booking");
      const cancelBtn = document.getElementById("btn-cancel-booking");
      if (!policyEl || !editBtn || !cancelBtn) return;
      const nowMs = Date.now();
      const allowed = canModifyBooking(currentBooking, nowMs);
      editBtn.disabled = !allowed;
      cancelBtn.disabled = !allowed;
      const deadline = zgToEpoch(currentBooking.dateISO, currentBooking.startMin) - cancelMs;
      policyEl.className = "booking-policy" + (allowed ? "" : " locked");
      policyEl.innerHTML = allowed
        ? "Besplatna online izmjena ili otkaz mogući su najkasnije " + cancelText + " prije termina, tj. do " + zgDateTimeHr(deadline) + " (Europe/Zagreb)."
        : "<strong>Online izmjena i otkazivanje više nisu mogući</strong> — do termina je manje od " + cancelText + " (rok je istekao " + zgDateTimeHr(deadline) + "). Za izmjenu ili otkaz nazovite salon: " + phoneHtml + ".";
    }

    const showConfirmView = (booking) => {
      if (!bookingFormEl || !bookingConfirmEl) return;
      bookingFormEl.hidden = true;
      bookingConfirmEl.hidden = false;

      if (booking.isWedding) {
        currentBooking = null;
        bookingConfirmEl.innerHTML =
          '<div class="confirm-card">' +
          '  <span class="confirm-code">DEMONSTRACIJSKI ZAHTJEV · ' + escapeHtml(booking.code == null ? "" : booking.code) + "</span>" +
          "  <h3>Demonstracijski zahtjev za vjenčanu frizuru (DEMO)</h3>" +
          '  <div class="confirm-demo" role="note"><strong>Salon ovaj zahtjev nije primio.</strong> Ovo je samo demonstracija: zahtjev nije poslan salonu, nitko vam se neće javiti i termin nije rezerviran. E-mail se ne šalje. Za vjenčanu frizuru nazovite salon: ' + phoneHtml + ".</div>" +
          "  <p>U stvarnoj verziji vjenčane frizure ne zaključavaju se automatski: salon osobno potvrđuje termin i dogovara probnu frizuru.</p>" +
          '  <div class="confirm-details">' +
          "    <div><span>Usluga</span><strong>" + escapeHtml(booking.serviceText == null ? "" : booking.serviceText) + "</strong></div>" +
          "    <div><span>Željeni datum</span><strong>" + escapeHtml(booking.dateText == null ? "" : booking.dateText) + "</strong></div>" +
          "    <div><span>Željeno vrijeme</span><strong>" + escapeHtml(booking.timeText == null ? "" : booking.timeText) + "</strong></div>" +
          "    <div><span>Klijent</span><strong>" + escapeHtml(booking.name == null ? "" : booking.name) + "</strong></div>" +
          (booking.contact ? "<div><span>Kontakt</span><strong>" + escapeHtml(booking.contact) + "</strong></div>" : "") +
          (booking.note ? "<div><span>Napomena</span><strong>" + escapeHtml(booking.note) + "</strong></div>" : "") +
          "    <div><span>Okvirno (plaćanje u salonu)</span><strong>" + escapeHtml(booking.totalText == null ? "" : booking.totalText) + "</strong></div>" +
          (booking.specialHtml ? '<div class="confirm-special">' + booking.specialHtml + "</div>" : "") +
          "  </div>" +
          termsLinksHtml +
          '  <button type="button" class="btn btn-gold btn-sm" id="btn-another-booking">Novi upit / rezervacija</button>' +
          "</div>";
        document.getElementById("btn-another-booking")?.addEventListener("click", () => {
          showForm();
          refreshBooking();
        });
        return;
      }

      currentBooking = booking;
      bookingConfirmEl.innerHTML =
        '<div class="confirm-card">' +
        '  <span class="confirm-code">DEMO · ' + escapeHtml(booking.code == null ? "" : booking.code) + "</span>" +
        "  <h3>" + (booking.wasEdited ? "Demo termin je izmijenjen" : "Demo termin je zabilježen") + "</h3>" +
        '  <div class="confirm-demo" role="note"><strong>Ovo nije stvarna rezervacija.</strong> Termin je zabilježen samo u vašem pregledniku radi demonstracije; salon ga nije primio i ne čuva vam ga. E-mail se ne šalje. Za stvarni termin nazovite salon: ' + phoneHtml + ".</div>" +
        "  <p>Termin od " + minToTime(booking.startMin) + " do " + minToTime(booking.startMin + booking.slotMin) + " (" + booking.slotMin + " min). Ovaj termin zauzet je samo u ovom demo prikazu.</p>" +
        '  <div class="confirm-details">' +
        "    <div><span>Usluga</span><strong>" + escapeHtml(booking.serviceText == null ? "" : booking.serviceText) + "</strong></div>" +
        "    <div><span>Duljina</span><strong>" + escapeHtml(booking.lengthText == null ? "" : booking.lengthText) + "</strong></div>" +
        "    <div><span>Datum i termin</span><strong>" + escapeHtml(booking.dateText == null ? "" : booking.dateText) + " · " + escapeHtml(booking.timeText == null ? "" : booking.timeText) + "</strong></div>" +
        "    <div><span>Klijent</span><strong>" + escapeHtml(booking.name == null ? "" : booking.name) + "</strong></div>" +
          (booking.contact ? "<div><span>Kontakt</span><strong>" + escapeHtml(booking.contact) + "</strong></div>" : "") +
          (booking.note ? "<div><span>Napomena</span><strong>" + escapeHtml(booking.note) + "</strong></div>" : "") +
        "    <div><span>Okvirno (plaćanje u salonu)</span><strong>" + escapeHtml(booking.totalText == null ? "" : booking.totalText) + "</strong></div>" +
          (booking.specialHtml ? '<div class="confirm-special">' + booking.specialHtml + "</div>" : "") +
        "  </div>" +
        '  <p class="booking-policy" id="booking-policy"></p>' +
        termsLinksHtml +
        '  <div class="confirm-actions">' +
        '    <button type="button" class="btn btn-gold btn-sm" id="btn-edit-booking">Izmijeni termin</button>' +
        '    <button type="button" class="btn btn-outline-light btn-sm" id="btn-cancel-booking">Otkaži (demo)</button>' +
        '    <button type="button" class="btn btn-outline-light btn-sm" id="btn-another-booking">Rezerviraj još jedan termin</button>' +
        "  </div>" +
        "</div>";
      updateConfirmActions();

      document.getElementById("btn-edit-booking")?.addEventListener("click", () => {
        if (!canModifyBooking(booking, Date.now())) { updateConfirmActions(); return; }
        // Stari termin ostaje rezerviran dok se izmjena ne potvrdi; za provjeru preklapanja se zanemaruje.
        bookState.editing = { code: booking.code, booking };
        bookState.selectedISO = booking.dateISO;
        bookState.selectedStartMin = booking.startMin;
        showMonthOf(booking.dateISO);
        setError("");
        showForm();
        if (editNoticeEl) {
          editNoticeEl.hidden = false;
          editNoticeEl.innerHTML =
            "Mijenjate DEMO termin (" + escapeHtml(booking.code == null ? "" : booking.code) + "): " + escapeHtml(booking.dateText == null ? "" : booking.dateText) + " " + escapeHtml(booking.timeText == null ? "" : booking.timeText) +
            ". Postojeći termin ostaje rezerviran dok ne potvrdite novi. " +
            '<button type="button" class="link-btn" id="btn-abort-edit" style="background:none;border:none;padding:0;color:inherit;font-weight:700;text-decoration:underline;cursor:pointer;">Odustani od izmjene</button>';
          document.getElementById("btn-abort-edit")?.addEventListener("click", () => {
            exitEditMode();
            setError("");
            showConfirmView(booking);
          });
        }
        updateSubmitLabel();
        refreshBooking();
      });

      document.getElementById("btn-another-booking")?.addEventListener("click", () => {
        exitEditMode();
        setError("");
        showForm();
        refreshBooking();
      });

      document.getElementById("btn-cancel-booking")?.addEventListener("click", () => {
        if (!canModifyBooking(booking, Date.now())) { updateConfirmActions(); return; }
        releaseBlockByCode(booking.code);
        exitEditMode();
        currentBooking = null;
        refreshBooking();
        bookingConfirmEl.innerHTML =
          '<div class="confirm-card">' +
          '  <span class="confirm-code">OTKAZANO (DEMO)</span>' +
          "  <h3>Demo termin je otkazan</h3>" +
          "  <p>Otkazan je samo demonstracijski termin u vašem pregledniku; salon nije primio ni rezervaciju ni otkaz.</p>" +
          "  <p>Blok " + escapeHtml(booking.dateText == null ? "" : booking.dateText) + " " + escapeHtml(booking.timeText == null ? "" : booking.timeText) + " (" + escapeHtml(booking.code == null ? "" : booking.code) + ") je oslobođen i ponovno dostupan u kalendaru.</p>" +
          '  <button type="button" class="btn btn-gold btn-sm" id="btn-new-booking">Nova rezervacija</button>' +
          "</div>";
        document.getElementById("btn-new-booking")?.addEventListener("click", () => {
          showForm();
          refreshBooking();
        });
      });
    };

    if (bookingFormEl) {
      bookingFormEl.addEventListener("submit", (e) => {
        e.preventDefault();
        const now = zgNow(); // svježe vrijeme pri konačnoj potvrdi
        const srv = getCurrentService();
        const len = getCurrentLength();
        const nameVal = fieldValue("book-name");
        const contactVal = fieldValue("book-contact");
        const noteVal = fieldValue("book-note");
        if (!validateFields(bookingFormEl, bookingErrorEl, [
          { id: "book-name", required: "Unesite ime i prezime.", label: "Ime i prezime", max: 100 },
          { id: "book-contact", required: "Unesite broj telefona ili e-mail adresu.", contact: true },
        ])) return;

        if (srv.requiresSalonApproval) {
          const wVal = weddingDateEl?.value || "";
          const minISO = firstBookableISO(now);
          updateWeddingMin();
          if (wVal && !isValidISO(wVal)) {
            setError("Unesite ispravan željeni datum ili ostavite polje prazno (dogovor sa salonom).");
            return;
          }
          if (wVal && wVal < minISO) {
            setError("Željeni datum " + isoHr(wVal) + " je u prošlosti ili prije početka rezervacija. Odaberite datum od " + isoHr(minISO) + " nadalje.");
            return;
          }
          if (wVal && wVal > endISO) {
            setError("Zahtjevi se primaju za datume do " + isoHr(endISO) + " Za kasnije datume nazovite salon: ", true);
            return;
          }
          setError("");
          exitEditMode();
          const wTime = document.getElementById("wedding-time")?.value?.trim() || "Po dogovoru sa salonom";
          showConfirmView({
            isWedding: true,
            code: "VS-ZAHTJEV-" + String(1000 + Math.floor(Math.random() * 8999)),
            serviceText: srv.naziv,
            dateText: wVal ? isoHr(wVal) : "po dogovoru",
            timeText: wTime,
            name: nameVal,
            contact: contactVal,
            note: noteVal,
            totalText: formatEur(getTotalPrice()),
            specialHtml: specialListHtml([srv, len]),
          });
          return;
        }

        const editing = bookState.editing;
        if (editing && !canModifyBooking(editing.booking, now.ms)) {
          setError("Rok za online izmjenu je istekao: do termina " + editing.booking.dateText + " " + editing.booking.timeText + " ostalo je manje od " + cancelText + ". Postojeći termin ostaje rezerviran; za izmjenu nazovite salon: ", true);
          return;
        }

        const iso = bookState.selectedISO;
        const slotMin = getTotalSlotMin();
        const win = getWorkingWindow(iso);
        if (!iso || !win || bookState.selectedStartMin === null) {
          setError("Odaberite slobodan datum i početak termina.");
          return;
        }
        const startMin = bookState.selectedStartMin;
        const endMin = startMin + slotMin;
        if (endMin > win.doMin || (slotMin >= longThreshold && startMin > win.doMin - longBanHours * 60)) {
          setError("Odabrani termin prelazi dopušteno radno vrijeme salona.");
          return;
        }
        if (zgToEpoch(iso, startMin) - now.ms < minNoticeMs) {
          setError("Termin " + isoHr(iso) + " u " + minToTime(startMin) + " više se ne može rezervirati online: rezervacija je moguća najmanje " + noticeText + " unaprijed. Odaberite drugi termin ili nazovite salon: ", true);
          bookState.selectedStartMin = null;
          ensureValidSlot();
          renderCalendar();
          renderSlots();
          renderSummary();
          return;
        }
        const busy = userBlocks.filter((b) => b.dateISO === iso && (!editing || b.code !== editing.code));
        if (overlaps(startMin, endMin, busy)) {
          setError("Termin " + isoHr(iso) + " u " + minToTime(startMin) + " se preklapa s već zauzetim terminom. Odaberite drugi slobodan termin.");
          return;
        }

        setError("");
        const code = editing ? editing.code : "VS-DEMO-" + String(1000 + Math.floor(Math.random() * 8999));
        if (editing) releaseBlockByCode(editing.code);
        userBlocks.push({ dateISO: iso, startMin, endMin, code });
        saveUserBlocks();
        exitEditMode();

        showConfirmView({
          isWedding: false,
          wasEdited: Boolean(editing),
          code,
          dateISO: iso,
          startMin,
          serviceText: srv.naziv,
          lengthText: len.naziv,
          dateText: isoHr(iso),
          timeText: minToTime(startMin) + " – " + minToTime(endMin),
          slotMin,
          name: nameVal,
          contact: contactVal,
          note: noteVal,
          totalText: formatEur(getTotalPrice()),
          specialHtml: specialListHtml([srv, len]),
        });
        bookState.selectedStartMin = null;
        refreshBooking();
      });
    }

    renderServicePickers();
    renderLengthOptions();
    refreshBooking();
    window.setInterval(refreshBooking, 30000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshBooking(); });
  }

  initDataDriven().catch((err) => {
    console.error("Greška učitavanja podataka:", err);
  });
})();
