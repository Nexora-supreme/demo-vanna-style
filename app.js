(() => {
  "use strict";

  const VOUCHER_OPTIONS = [
    { id: "v-sisanje", label: "Šišanje (pranje)", price: 15 },
    { id: "v-frizura", label: "Frizura, pranje, (šišanje)", price: 20 },
    { id: "v-bojanje", label: "Bojanje, (šišanje), frizura, njega", price: 60 },
    { id: "v-pramenovi", label: "Dvije vrste pramenova, (šišanje), frizura", price: 65 },
    { id: "v-minival", label: "Minival, frizura, (šišanje)", price: 60 },
  ];

  const GALLERY_ITEMS = [
    { src: "assets/img/01-salon-pregled.webp", title: "Pregled salona", desc: "Svijetao, miran prostor s radnim mjestima, recepcijom i zonom pranja." },
    { src: "assets/img/02-salon-radna-mjesta.webp", title: "Lijeva radna zona", desc: "Ogledalo, uredna radna ploha i udobna frizerska stolica." },
    { src: "assets/img/03-salon-stolice-prozor.webp", title: "Radna mjesta uz prozor", desc: "Prirodno dnevno svjetlo za precizno nijansiranje i završni izgled kose." },
    { src: "assets/img/04-salon-pranje-kose.webp", title: "Zona za pranje kose", desc: "Odvojen kutak za opuštanje, pranje i njegu kose." },
    { src: "assets/img/05-salon-recepcija.webp", title: "Recepcija i pult", desc: "Doček gostiju, savjetovanje i preuzimanje poklon-bonova." },
    { src: "assets/img/06-salon-dolazak-ulaz.webp", title: "Dolazak u salon", desc: "Pogled pri ulasku — topao i uredan ambijent od prvog koraka." },
    { src: "assets/img/07-salon-vanjski-ulaz.webp", title: "Vanjski ulaz", desc: "Koprivnička 28, 42230 Ludbreg — jednostavan dolazak i jasan ulaz." },
  ];

  const MONTHS_HR = [
    "siječanj", "veljača", "ožujak", "travanj", "svibanj", "lipanj",
    "srpanj", "kolovoz", "rujan", "listopad", "studeni", "prosinac",
  ];

  const formatEur = (n) => Number(n).toFixed(2).replace(".", ",") + " EUR";
  const pad2 = (n) => String(n).padStart(2, "0");
  const toISO = (d) => d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  const formatDateHr = (d) => pad2(d.getDate()) + ". " + pad2(d.getMonth() + 1) + ". " + d.getFullYear() + ".";
  const minToTime = (m) => pad2(Math.floor(m / 60)) + ":" + pad2(m % 60);
  const parseISO = (iso) => {
    const p = iso.split("-").map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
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

  /* Vanna Style Club Form (separate unchecked GDPR consent) */
  const clubForm = document.getElementById("club-form");
  const clubError = document.getElementById("club-error");
  const clubConfirm = document.getElementById("club-confirm");
  const clubGdpr = document.getElementById("club-gdpr");
  if (clubGdpr) clubGdpr.checked = false;

  if (clubForm && clubError && clubConfirm) {
    clubForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!clubGdpr || !clubGdpr.checked) {
        clubError.textContent = "Za učlanjenje u Vanna Style Club i primanje podsjetnika potrebna je vaša izričita GDPR privola.";
        return;
      }
      clubError.textContent = "";
      const name = (document.getElementById("club-name")?.value || "").trim() || "Članica kluba";
      const code = "VS-CLUB-" + String(1000 + Math.floor(Math.random() * 8999));
      clubConfirm.hidden = false;
      clubConfirm.innerHTML =
        '<div class="edit-notice" style="margin-top:0.9rem;margin-bottom:0;">' +
        "<strong>DEMO članstvo aktivirano (" + code + ")</strong><br>" +
        "Dobrodošli, " + name + "! Vaša digitalna kartica (1 € = 1 bod) je spremna u demo prikazu. Odjava s podsjetnika moguća je u svakom trenutku jednim klikom ili porukom „STOP“." +
        "</div>";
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

  const updateVoucherPreview = () => {
    const opt = VOUCHER_OPTIONS.find((o) => o.id === vSelect?.value) || VOUCHER_OPTIONS[2];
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
    if (el) {
      el.addEventListener("input", updateVoucherPreview);
      el.addEventListener("change", updateVoucherPreview);
    }
  });
  updateVoucherPreview();

  if (voucherForm && voucherConfirm) {
    voucherForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const opt = VOUCHER_OPTIONS.find((o) => o.id === vSelect?.value) || VOUCHER_OPTIONS[2];
      const toVal = (vTo?.value || "").trim() || "Draga osoba";
      const code = "VS-BON-DEMO-" + String(100 + Math.floor(Math.random() * 899));
      voucherConfirm.hidden = false;
      voucherConfirm.innerHTML =
        '<div class="edit-notice" style="margin-top:1rem;margin-bottom:0;">' +
        "<strong>DEMO narudžba poklon-bona potvrđena (" + code + ")</strong><br>" +
        "Za: " + toVal + " · Usluga: " + opt.label + " (" + formatEur(opt.price) + "). " +
        "U ovom demo prikazu nema naplate ni slanja e-maila." +
        "</div>";
    });
  }

  /* Lightbox */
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
    if (lightboxCap) lightboxCap.textContent = (lightboxIdx + 1) + "/7 · " + item.title + " — " + item.desc;
    if (lightboxEl) lightboxEl.classList.add("open");
  };
  const closeLightbox = () => { if (lightboxEl) lightboxEl.classList.remove("open"); };

  document.querySelectorAll("[data-gallery-idx]").forEach((el) => {
    el.addEventListener("click", () => openLightbox(Number(el.getAttribute("data-gallery-idx") || "0")));
  });
  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightboxPrev) lightboxPrev.addEventListener("click", () => openLightbox(lightboxIdx - 1));
  if (lightboxNext) lightboxNext.addEventListener("click", () => openLightbox(lightboxIdx + 1));
  if (lightboxEl) lightboxEl.addEventListener("click", (e) => { if (e.target === lightboxEl) closeLightbox(); });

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
    if (lightboxEl && lightboxEl.classList.contains("open")) {
      if (e.key === "ArrowLeft") openLightbox(lightboxIdx - 1);
      if (e.key === "ArrowRight") openLightbox(lightboxIdx + 1);
    }
  });

  /* === Dynamic Data-Driven Price List (63 services) & Anti-Overlap 15-min Calendar === */
  async function initDataDriven() {
    const [cfgRes, uslRes] = await Promise.all([
      fetch("data/config.json"),
      fetch("data/usluge.json"),
    ]);
    const config = await cfgRes.json();
    const uslugeData = await uslRes.json();
    const ALL_SERVICES = uslugeData.usluge;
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
      surchargeNote.textContent = uslugeData.meta.napomena_cijene;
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
          '<span class="range-card-desc">' + r.opis + "</span>";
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

    const renderPriceList = () => {
      if (!priceListEl) return;
      const q = priceState.query.trim().toLowerCase();
      const filtered = ALL_SERVICES.filter((u) => {
        const matchCat = priceState.category === "Sve" || u.kategorija === priceState.category;
        const matchQ = !q || u.naziv.toLowerCase().includes(q) || u.kategorija.toLowerCase().includes(q) || (u.napomena || "").toLowerCase().includes(q);
        return matchCat && matchQ;
      });

      const limit = (priceState.expanded || q || priceState.category !== "Sve") ? filtered.length : 10;
      const visible = filtered.slice(0, limit);

      if (priceCountEl) {
        priceCountEl.textContent = "Prikazano " + visible.length + " od " + filtered.length + " usluga (ukupno " + ALL_SERVICES.length + ")";
      }

      if (toggleBarEl && toggleBtnEl) {
        if (filtered.length > 10 && !q && priceState.category === "Sve") {
          toggleBarEl.hidden = false;
          toggleBtnEl.textContent = priceState.expanded
            ? "Sažmi cjenik (prikaži prvih 10)"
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
          '<div role="cell">' +
          '  <span class="price-cat-tag">' + u.kategorija + "</span>" +
          '  <h3 class="price-title">' + u.naziv + "</h3>" +
          '  <p class="price-meta">' + metaParts.join(" · ") + "</p>" +
          "</div>" +
          '<div role="cell"><span class="price-pill">Posebni oblik prodaje: ' + u.posebni_oblik_prodaje + "</span></div>" +
          '<div class="price-amount" role="cell">' +
          '  <span class="price-eur">' + formatEur(u.cijena_eur) + "</span>" +
          '  <span class="price-base">Bazna (10. 9. 2026.): ' + formatEur(u.bazna_cijena_eur) + "</span>" +
          "</div>" +
          '<div role="cell">' + actionHtml + "</div>";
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

    /* 3. Smart Anti-Overlap 15-min Calendar (starts 2027-01-04) */
    const STORAGE_KEY = "vanna-style-demo-v4-blocks";
    const startMinDate = parseISO(config.kalendar.pocetakRezervacija || "2027-01-04");
    const holidays = config.kalendar.blagdaniHR || {};
    const stepMin = config.kalendar.korakMin || 15;
    const longThreshold = config.kalendar.dugaUslugaPragMin || 150;
    const longBanHours = config.kalendar.dugaUslugaZabranaZadnjaSata || 3;

    const loadUserBlocks = () => {
      try {
        const raw = window.sessionStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        return [];
      }
    };
    let userBlocks = loadUserBlocks();
    const saveUserBlocks = () => {
      try { window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(userBlocks)); } catch (e) {}
    };

    const getDemoBusyBlocks = (dateObj) => {
      const dow = dateObj.getDay();
      if (dow === 0) return [];
      // Deterministic sample demo busy blocks (1 frizer = 1 klijent)
      const d = dateObj.getDate();
      if (dow === 6) return [{ startMin: 600, endMin: 660, demo: true }]; // Sub 10:00-11:00
      return d % 2 === 0
        ? [{ startMin: 660, endMin: 735, demo: true }, { startMin: 870, endMin: 915, demo: true }] // 11:00-12:15, 14:30-15:15
        : [{ startMin: 630, endMin: 690, demo: true }, { startMin: 840, endMin: 900, demo: true }]; // 10:30-11:30, 14:00-15:00
    };

    const getWorkingWindow = (dateObj) => {
      const iso = toISO(dateObj);
      if (dateObj < startMinDate) return null;
      if (dateObj.getDay() === 0) return null;
      if (holidays[iso]) return null;
      return dateObj.getDay() === 6 ? config.radnoVrijeme.sub : config.radnoVrijeme.ponPet;
    };

    const getAllBusyForDate = (dateObj) => {
      const iso = toISO(dateObj);
      return [...getDemoBusyBlocks(dateObj), ...userBlocks.filter((b) => b.dateISO === iso)];
    };

    const overlaps = (startMin, endMin, blocks) =>
      blocks.some((b) => startMin < b.endMin && endMin > b.startMin);

    const mainCategories = Array.from(new Set(MAIN_SERVICES.map((u) => u.kategorija)));

    const bookState = {
      category: MAIN_SERVICES[0].kategorija,
      serviceId: MAIN_SERVICES[0].id,
      lengthId: "kratka",
      viewYear: startMinDate.getFullYear(),
      viewMonth: startMinDate.getMonth(),
      selectedDate: new Date(startMinDate),
      selectedStartMin: null,
      editingCode: null,
    };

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

    const getCurrentService = () => MAIN_SERVICES.find((u) => u.id === bookState.serviceId) || MAIN_SERVICES[0];
    const getCurrentLength = () => LENGTH_SURCHARGES.find((l) => l.id === bookState.lengthId) || LENGTH_SURCHARGES[0];
    const getTotalSlotMin = () => getCurrentService().kalendar_slot_min + getCurrentLength().kalendar_slot_min;
    const getTotalPrice = () => getCurrentService().cijena_eur + getCurrentLength().cijena_eur;

    const getSlotsForSelected = () => {
      const win = getWorkingWindow(bookState.selectedDate);
      if (!win) return [];
      const slotMin = getTotalSlotMin();
      const busy = getAllBusyForDate(bookState.selectedDate);
      const isLong = slotMin >= longThreshold;
      const latestAllowedStart = isLong ? (win.doMin - longBanHours * 60) : (win.doMin - slotMin);
      const out = [];
      for (let m = win.odMin; m + slotMin <= win.doMin; m += stepMin) {
        if (isLong && m > latestAllowedStart) continue;
        out.push({
          startMin: m,
          endMin: m + slotMin,
          time: minToTime(m),
          busy: overlaps(m, m + slotMin, busy),
        });
      }
      return out;
    };

    const ensureValidSlot = () => {
      const slots = getSlotsForSelected();
      const stillFree = slots.find((s) => s.startMin === bookState.selectedStartMin && !s.busy);
      if (stillFree) return;
      const firstFree = slots.find((s) => !s.busy);
      bookState.selectedStartMin = firstFree ? firstFree.startMin : null;
    };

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
          u.naziv + " — " + formatEur(u.cijena_eur) + " (slot " + u.kalendar_slot_min + " min)</option>"
        ).join("");
      }
      const srv = getCurrentService();
      if (bookInfoEl) {
        bookInfoEl.textContent = "Okvirno trajanje: " + srv.okvirno_trajanje_min + " min · Kalendarski slot s pripremom: " + srv.kalendar_slot_min + " min" + (srv.napomena ? " · " + srv.napomena : "");
      }
      const isWedding = Boolean(srv.requiresSalonApproval);
      if (calendarSectionEl) calendarSectionEl.hidden = isWedding;
      if (approvalSectionEl) approvalSectionEl.hidden = !isWedding;
      if (submitBtnEl) submitBtnEl.textContent = isWedding ? "Pošalji zahtjev na potvrdu salona (DEMO)" : "Potvrdi termin (DEMO)";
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
          "<span>" + priceTag + "</span>";
        label.querySelector("input").addEventListener("change", () => {
          bookState.lengthId = opt.id;
          renderLengthOptions();
          ensureValidSlot();
          renderSlots();
          renderSummary();
        });
        lengthOptionsEl.appendChild(label);
      });
    };

    const renderCalendar = () => {
      if (!calDaysEl || !calMonthEl) return;
      calMonthEl.textContent = MONTHS_HR[bookState.viewMonth] + " " + bookState.viewYear + ".";
      const isMinMonth = bookState.viewYear === startMinDate.getFullYear() && bookState.viewMonth === startMinDate.getMonth();
      const isMaxMonth = bookState.viewYear === 2027 && bookState.viewMonth === 11;
      if (calPrevBtn) calPrevBtn.disabled = isMinMonth;
      if (calNextBtn) calNextBtn.disabled = isMaxMonth;

      calDaysEl.innerHTML = "";
      const firstOfMonth = new Date(bookState.viewYear, bookState.viewMonth, 1);
      const offset = (firstOfMonth.getDay() + 6) % 7;
      const daysInMonth = new Date(bookState.viewYear, bookState.viewMonth + 1, 0).getDate();

      for (let i = 0; i < offset; i++) {
        const sp = document.createElement("span");
        sp.className = "cal-day empty";
        calDaysEl.appendChild(sp);
      }

      for (let day = 1; day <= daysInMonth; day++) {
        const d = new Date(bookState.viewYear, bookState.viewMonth, day);
        const iso = toISO(d);
        const holidayName = holidays[iso];
        const isBeforeStart = d < startMinDate;
        const isSunday = d.getDay() === 0;
        const isSelected = toISO(bookState.selectedDate) === iso;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.date = iso;
        btn.className = "cal-day" + (isSelected ? " selected" : "") + (holidayName ? " holiday" : "");
        btn.textContent = String(day);
        btn.disabled = isBeforeStart || isSunday || Boolean(holidayName);
        if (holidayName) {
          btn.title = "Državni blagdan RH (" + holidayName + ") — zatvoreno";
          btn.setAttribute("aria-label", formatDateHr(d) + " blagdan " + holidayName + ", zatvoreno");
        } else if (isSunday) {
          btn.title = "Nedjelja — zatvoreno";
          btn.setAttribute("aria-label", formatDateHr(d) + " nedjelja, zatvoreno");
        } else {
          btn.setAttribute("aria-label", formatDateHr(d));
        }
        btn.addEventListener("click", () => {
          bookState.selectedDate = d;
          ensureValidSlot();
          renderCalendar();
          renderSlots();
          renderSummary();
        });
        calDaysEl.appendChild(btn);
      }
    };

    const renderSlots = () => {
      if (!slotsGridEl || !slotsDateLabelEl) return;
      slotsDateLabelEl.textContent = formatDateHr(bookState.selectedDate);
      const slotMin = getTotalSlotMin();
      const isLong = slotMin >= longThreshold;
      const win = getWorkingWindow(bookState.selectedDate);

      if (slotsRuleNoteEl) {
        if (isLong && win) {
          const cutoff = minToTime(win.doMin - longBanHours * 60);
          slotsRuleNoteEl.hidden = false;
          slotsRuleNoteEl.textContent =
            "Ukupni slot je " + slotMin + " min (≥ 150 min): po pravilu salona ne nudi se u zadnja 3 sata radnog dana (najkasniji početak u " + cutoff + ").";
        } else {
          slotsRuleNoteEl.hidden = true;
        }
      }

      const slots = getSlotsForSelected();
      slotsGridEl.innerHTML = "";
      if (!slots.length) {
        slotsGridEl.innerHTML = '<p style="grid-column:1/-1;color:var(--muted);font-size:0.88rem;margin:0;">Nema slobodnih termina za odabranu uslugu na ovaj dan. Odaberite drugi datum.</p>';
        return;
      }

      slots.forEach((slot) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.startMin = String(slot.startMin);
        btn.className = "slot-btn" + (bookState.selectedStartMin === slot.startMin ? " selected" : "");
        btn.disabled = slot.busy;
        btn.innerHTML = slot.time + (slot.busy ? "<small>Zauzeto</small>" : "<small>Slobodno</small>");
        btn.addEventListener("click", () => {
          bookState.selectedStartMin = slot.startMin;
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
      const isWedding = Boolean(srv.requiresSalonApproval);

      if (sumServicesEl) sumServicesEl.textContent = srv.naziv;
      if (sumLengthEl) sumLengthEl.textContent = len.cijena_eur > 0 ? len.naziv + " (+" + formatEur(len.cijena_eur) + ")" : len.naziv;
      if (sumSlotLenEl) sumSlotLenEl.textContent = totalMin + " min (okvirno)";
      if (sumTotalEl) sumTotalEl.textContent = formatEur(getTotalPrice());

      if (isWedding) {
        const wDate = document.getElementById("wedding-date")?.value || "po dogovoru";
        const wTime = document.getElementById("wedding-time")?.value?.trim() || "Na potvrdu salona";
        if (sumDateEl) sumDateEl.textContent = wDate;
        if (sumSlotEl) sumSlotEl.textContent = wTime + " (zahtjev)";
      } else {
        if (sumDateEl) sumDateEl.textContent = formatDateHr(bookState.selectedDate);
        if (sumSlotEl) {
          sumSlotEl.textContent = bookState.selectedStartMin !== null
            ? minToTime(bookState.selectedStartMin) + " – " + minToTime(bookState.selectedStartMin + totalMin)
            : "Nema slobodnog termina";
        }
      }
    };

    function selectServiceInBooking(sid) {
      const srv = MAIN_SERVICES.find((u) => u.id === sid);
      if (!srv) return;
      bookState.category = srv.kategorija;
      bookState.serviceId = srv.id;
      renderServicePickers();
      ensureValidSlot();
      renderSlots();
      renderSummary();
      const target = document.getElementById("rezervacija");
      if (target) target.scrollIntoView({ behavior: "smooth" });
    }

    if (bookCatEl) {
      bookCatEl.addEventListener("change", () => {
        bookState.category = bookCatEl.value;
        renderServicePickers();
        ensureValidSlot();
        renderSlots();
        renderSummary();
      });
    }
    if (bookSrvEl) {
      bookSrvEl.addEventListener("change", () => {
        bookState.serviceId = bookSrvEl.value;
        renderServicePickers();
        ensureValidSlot();
        renderSlots();
        renderSummary();
      });
    }
    if (calPrevBtn) {
      calPrevBtn.addEventListener("click", () => {
        bookState.viewMonth -= 1;
        if (bookState.viewMonth < 0) { bookState.viewMonth = 11; bookState.viewYear -= 1; }
        renderCalendar();
      });
    }
    if (calNextBtn) {
      calNextBtn.addEventListener("click", () => {
        bookState.viewMonth += 1;
        if (bookState.viewMonth > 11) { bookState.viewMonth = 0; bookState.viewYear += 1; }
        renderCalendar();
      });
    }
    ["wedding-date", "wedding-time"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("input", renderSummary);
    });

    const releaseBlockByCode = (code) => {
      userBlocks = userBlocks.filter((b) => b.code !== code);
      saveUserBlocks();
    };

    const showConfirmView = (booking) => {
      if (!bookingFormEl || !bookingConfirmEl) return;
      bookingFormEl.hidden = true;
      bookingConfirmEl.hidden = false;

      if (booking.isWedding) {
        bookingConfirmEl.innerHTML =
          '<div class="confirm-card">' +
          '  <span class="confirm-code">ZAHTJEV NA POTVRDU SALONA · ' + booking.code + "</span>" +
          "  <h3>Zahtjev za vjenčanu frizuru zaprimljen (DEMO)</h3>" +
          "  <p>Vjenčane frizure ne zaključavaju se automatski. U live verziji salon osobno potvrđuje termin i dogovara probnu frizuru.</p>" +
          '  <div class="confirm-details">' +
          "    <div><span>Usluga</span><strong>" + booking.serviceText + "</strong></div>" +
          "    <div><span>Željeni datum</span><strong>" + booking.dateText + "</strong></div>" +
          "    <div><span>Željeno vrijeme</span><strong>" + booking.timeText + "</strong></div>" +
          "    <div><span>Klijent</span><strong>" + booking.name + "</strong></div>" +
          "    <div><span>Okvirno (plaćanje u salonu)</span><strong>" + booking.totalText + "</strong></div>" +
          "  </div>" +
          '  <button type="button" class="btn btn-gold btn-sm" id="btn-another-booking">Novi upit / rezervacija</button>' +
          "</div>";
        const anotherBtn = document.getElementById("btn-another-booking");
        if (anotherBtn) {
          anotherBtn.addEventListener("click", () => {
            bookingConfirmEl.hidden = true;
            bookingFormEl.hidden = false;
          });
        }
        return;
      }

      bookingConfirmEl.innerHTML =
        '<div class="confirm-card">' +
        '  <span class="confirm-code">DEMO POTVRDA · ' + booking.code + "</span>" +
        "  <h3>Termin je rezerviran (DEMO)</h3>" +
        "  <p>Slot " + booking.timeText + " (" + booking.slotMin + " min) je zaključan bez preklapanja u ovom demo prikazu. Stvarni e-mailovi nisu poslani, a plaćanje je tek u salonu.</p>" +
        '  <div class="confirm-details">' +
        "    <div><span>Usluga</span><strong>" + booking.serviceText + "</strong></div>" +
        "    <div><span>Duljina</span><strong>" + booking.lengthText + "</strong></div>" +
        "    <div><span>Datum i termin</span><strong>" + booking.dateText + " · " + booking.timeText + "</strong></div>" +
        "    <div><span>Klijent</span><strong>" + booking.name + "</strong></div>" +
        "    <div><span>Okvirno (plaćanje u salonu)</span><strong>" + booking.totalText + "</strong></div>" +
        "  </div>" +
        '  <div class="confirm-actions">' +
        '    <button type="button" class="btn btn-gold btn-sm" id="btn-edit-booking">Izmijeni termin</button>' +
        '    <button type="button" class="btn btn-outline-light btn-sm" id="btn-cancel-booking">Otkaži (demo)</button>' +
        '    <button type="button" class="btn btn-outline-light btn-sm" id="btn-another-booking">Rezerviraj još jedan termin</button>' +
        "  </div>" +
        "</div>";

      document.getElementById("btn-edit-booking")?.addEventListener("click", () => {
        releaseBlockByCode(booking.code);
        bookState.editingCode = booking.code;
        bookingConfirmEl.hidden = true;
        bookingFormEl.hidden = false;
        if (editNoticeEl) {
          editNoticeEl.hidden = false;
          editNoticeEl.textContent = "Mijenjate DEMO termin (" + booking.code + "). Prethodni blok (" + booking.dateText + " " + booking.timeText + ") je oslobođen.";
        }
        renderSlots();
        renderSummary();
      });

      document.getElementById("btn-another-booking")?.addEventListener("click", () => {
        bookingConfirmEl.hidden = true;
        bookingFormEl.hidden = false;
        if (editNoticeEl) editNoticeEl.hidden = true;
        if (bookingErrorEl) bookingErrorEl.textContent = "";
        ensureValidSlot();
        renderSlots();
        renderSummary();
      });

      document.getElementById("btn-cancel-booking")?.addEventListener("click", () => {
        releaseBlockByCode(booking.code);
        bookState.editingCode = null;
        ensureValidSlot();
        renderSlots();
        renderSummary();
        bookingConfirmEl.innerHTML =
          '<div class="confirm-card">' +
          '  <span class="confirm-code">OTKAZANO (DEMO)</span>' +
          "  <h3>Demo termin je otkazan</h3>" +
          "  <p>Blok " + booking.timeText + " (" + booking.code + ") je oslobođen i ponovno dostupan u kalendaru.</p>" +
          '  <button type="button" class="btn btn-gold btn-sm" id="btn-new-booking">Nova rezervacija</button>' +
          "</div>";
        document.getElementById("btn-new-booking")?.addEventListener("click", () => {
          bookingConfirmEl.hidden = true;
          bookingFormEl.hidden = false;
          if (editNoticeEl) editNoticeEl.hidden = true;
        });
      });
    };

    if (bookingFormEl) {
      bookingFormEl.addEventListener("submit", (e) => {
        e.preventDefault();
        const srv = getCurrentService();
        const len = getCurrentLength();
        const nameVal = (document.getElementById("book-name")?.value || "").trim() || "Demo klijent";
        const code = bookState.editingCode || "VS-DEMO-" + String(1000 + Math.floor(Math.random() * 8999));

        if (srv.requiresSalonApproval) {
          if (bookingErrorEl) bookingErrorEl.textContent = "";
          const wDate = document.getElementById("wedding-date")?.value || "po dogovoru";
          const wTime = document.getElementById("wedding-time")?.value?.trim() || "Po dogovoru sa salonom";
          showConfirmView({
            isWedding: true,
            code,
            serviceText: srv.naziv,
            dateText: wDate,
            timeText: wTime,
            name: nameVal,
            totalText: formatEur(getTotalPrice()),
          });
          return;
        }

        const slotMin = getTotalSlotMin();
        const win = getWorkingWindow(bookState.selectedDate);
        if (!win || bookState.selectedStartMin === null) {
          if (bookingErrorEl) bookingErrorEl.textContent = "Odaberite slobodan datum i početak termina.";
          return;
        }
        const startMin = bookState.selectedStartMin;
        const endMin = startMin + slotMin;
        if (endMin > win.doMin || (slotMin >= longThreshold && startMin > win.doMin - longBanHours * 60)) {
          if (bookingErrorEl) bookingErrorEl.textContent = "Odabrani termin prelazi dopušteno radno vrijeme salona.";
          return;
        }
        const busy = getAllBusyForDate(bookState.selectedDate);
        if (overlaps(startMin, endMin, busy)) {
          if (bookingErrorEl) {
            bookingErrorEl.textContent = "Termin " + formatDateHr(bookState.selectedDate) + " u " + minToTime(startMin) + " se preklapa s već zauzetim terminom. Odaberite drugi slobodan termin.";
          }
          return;
        }

        if (bookingErrorEl) bookingErrorEl.textContent = "";
        userBlocks.push({ dateISO: toISO(bookState.selectedDate), startMin, endMin, code });
        saveUserBlocks();
        bookState.editingCode = null;
        if (editNoticeEl) editNoticeEl.hidden = true;
        renderSlots();
        renderSummary();

        showConfirmView({
          isWedding: false,
          code,
          serviceText: srv.naziv,
          lengthText: len.naziv,
          dateText: formatDateHr(bookState.selectedDate),
          timeText: minToTime(startMin) + " – " + minToTime(endMin),
          slotMin,
          name: nameVal,
          totalText: formatEur(getTotalPrice()),
        });
      });
    }

    renderServicePickers();
    renderLengthOptions();
    renderCalendar();
    ensureValidSlot();
    renderSlots();
    renderSummary();
  }

  initDataDriven().catch((err) => {
    console.error("Greška učitavanja podataka:", err);
  });
})();
