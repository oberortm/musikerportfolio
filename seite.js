// Menü am Handy
const knopf = document.querySelector('.menue');
const menueZu = () => knopf.setAttribute('aria-expanded', 'false');
knopf.addEventListener('click', () =>
  knopf.setAttribute('aria-expanded', String(knopf.getAttribute('aria-expanded') !== 'true')));
document.addEventListener('click', (e) => {
  if (!e.target.closest('.kopf') || e.target.closest('.kopf a')) menueZu();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && knopf.getAttribute('aria-expanded') === 'true') {
    menueZu();
    knopf.focus();
  }
});

// Fotoreihe, nur auf der Startseite
const reihe = document.querySelector('.fotos');
if (reihe) {
  const texte = [...document.querySelectorAll('.musiker')];
  const namen = texte.map((t) => t.id);
  // Sonst springt der Browser bei …#elton-john am Foto vorbei zum Text
  texte.forEach((t) => { t.id = `text-${t.id}`; });
  const bilder = [...reihe.children];
  const wenigBewegung = matchMedia('(prefers-reduced-motion: reduce)');
  const titel = document.title;
  const anzahl = texte.length;
  let aktiv = -1;
  let ziel = null; // Stelle, zu der die Reihe gerade von selbst rollt
  let ruhe;
  let umbau = false; // Fenster ändert gerade seine Größe

  // Kopien an beiden Enden, damit nach dem fünften wieder der erste kommt
  const kopie = (bild) => {
    const k = bild.cloneNode(true);
    k.inert = true;
    k.setAttribute('aria-hidden', 'true');
    k.querySelector('img').loading = 'eager';
    return k;
  };
  reihe.prepend(kopie(bilder[anzahl - 1]));
  reihe.append(kopie(bilder[0]));
  const stellen = [...reihe.children];

  const lage = (stelle) => {
    const bild = stellen[stelle];
    const links = parseFloat(getComputedStyle(reihe).paddingLeft);
    return bild.offsetLeft - links;
  };
  const rolle = (stelle, sofort) =>
    reihe.scrollTo({ left: lage(stelle), behavior: sofort || wenigBewegung.matches ? 'instant' : 'smooth' });
  const naechste = () => {
    let beste = 0;
    stellen.forEach((_, s) => {
      if (Math.abs(lage(s) - reihe.scrollLeft) < Math.abs(lage(beste) - reihe.scrollLeft)) beste = s;
    });
    return beste;
  };
  const nummer = (stelle) => (stelle - 1 + anzahl) % anzahl;

  function zeige(i, adresse = true) {
    if (i === aktiv) return;
    aktiv = i;
    texte.forEach((t, n) => {
      t.classList.toggle('aktiv', n === i);
      t.inert = n !== i;
    });
    bilder.forEach((b, n) => {
      b.classList.toggle('aktiv', n === i);
      b.inert = n !== i;
    });
    document.querySelectorAll('.kopf ul a').forEach((a, n) => {
      if (n === i) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    document.title = `${texte[i].querySelector('h2').textContent} · ${titel}`;
    if (adresse) history.replaceState(null, '', `#${namen[i]}`);
  }

  function gehe(i, richtung = 0) {
    let stelle = i + 1;
    if (richtung > 0 && i === 0) stelle = anzahl + 1;
    if (richtung < 0 && i === anzahl - 1) stelle = 0;
    ziel = stelle;
    zeige(i);
    rolle(stelle);
    warte();
  }
  const schritt = (r) => gehe((aktiv + r + anzahl) % anzahl, r);

  // Kurz nach dem letzten Rollen: von einer Kopie unbemerkt zum echten Bild springen
  function warte() {
    clearTimeout(ruhe);
    ruhe = setTimeout(() => {
      ziel = null;
      if (umbau) {
        umbau = false;
        rolle(aktiv + 1, true);
        return;
      }
      const stelle = naechste();
      const i = nummer(stelle);
      zeige(i);
      if (stelle !== i + 1) rolle(i + 1, true);
    }, 160);
  }
  reihe.addEventListener('scroll', () => {
    if (ziel === null && !umbau) zeige(nummer(naechste()));
    warte();
  }, { passive: true });

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (link) {
      const i = namen.indexOf(link.hash.slice(1));
      if (i < 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      const taste = ['zurueck', 'weiter'].find((k) => link.classList.contains(k));
      gehe(i, taste === 'weiter' ? 1 : taste === 'zurueck' ? -1 : 0);
      // Die gedrückte Taste gehört zum alten Text, der Fokus wandert mit
      if (taste) texte[i].querySelector(`.${taste}`).focus({ preventScroll: true });
      else if (e.detail === 0) texte[i].querySelector('h2').focus({ preventScroll: true });
    }
  });
  // inert schluckt Klicks auf Nachbarbilder, darum hier über die Position
  reihe.addEventListener('click', (e) => {
    const mitte = stellen[aktiv + 1].getBoundingClientRect();
    if (e.clientX > mitte.right) schritt(1);
    else if (e.clientX < mitte.left) schritt(-1);
  });
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const r = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!r) return;
    e.preventDefault();
    const taste = document.activeElement.closest?.('.tasten a')?.className;
    schritt(r);
    if (taste) texte[aktiv].querySelector(`.${taste}`).focus({ preventScroll: true });
  });
  addEventListener('hashchange', () => {
    const i = namen.indexOf(location.hash.slice(1));
    if (i >= 0) gehe(i);
  });
  // Beim Drehen oder Vergrößern bleibt derselbe Musiker in der Mitte
  addEventListener('resize', () => {
    umbau = true;
    rolle(aktiv + 1, true);
    warte();
  });

  const start = Math.max(0, namen.indexOf(location.hash.slice(1)));
  zeige(start, false);
  rolle(start + 1, true);
  scrollTo(0, 0);
}
