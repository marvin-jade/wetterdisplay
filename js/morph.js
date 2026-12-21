// Aktualisiert die Seite, ohne unveränderte Elemente zu ersetzen.
// So laufen CSS-Animationen (Wolken, Regen, Wasser) einfach weiter,
// statt bei jeder kleinen Änderung neu zu starten.

export function morph(ziel, html) {
  const vorlage = document.createElement('template');
  vorlage.innerHTML = html;
  kinderAbgleichen(ziel, vorlage.content);
}

function kinderAbgleichen(alt, neu) {
  const a = Array.from(alt.childNodes);
  const n = Array.from(neu.childNodes);
  for (let i = 0; i < n.length; i++) {
    const nk = n[i], ak = a[i];
    if (!ak) { alt.appendChild(nk); continue; }
    if (!gleicheArt(ak, nk)) { alt.replaceChild(nk, ak); continue; }
    // Anderer Inhalt an derselben Stelle (Kachelwechsel, neues Foto, Idar):
    // ersetzen und sanft einblenden
    if (nk.nodeType === Node.ELEMENT_NODE && nk.getAttribute('data-k') !== ak.getAttribute('data-k')) {
      if (ak.hasAttribute('data-k')) nk.classList.add('einblenden');
      alt.replaceChild(nk, ak);
      continue;
    }
    if (nk.nodeType === Node.TEXT_NODE || nk.nodeType === Node.COMMENT_NODE) {
      if (ak.nodeValue !== nk.nodeValue) ak.nodeValue = nk.nodeValue;
      continue;
    }
    attributeAbgleichen(ak, nk);
    kinderAbgleichen(ak, nk);
  }
  for (let i = a.length - 1; i >= n.length; i--) alt.removeChild(a[i]);
}

function gleicheArt(a, b) {
  return a.nodeType === b.nodeType && a.nodeName === b.nodeName;
}

function attributeAbgleichen(alt, neu) {
  for (const { name, value } of Array.from(neu.attributes)) {
    if (alt.getAttribute(name) !== value) alt.setAttribute(name, value);
  }
  for (const { name } of Array.from(alt.attributes)) {
    if (!neu.hasAttribute(name)) alt.removeAttribute(name);
  }
}
