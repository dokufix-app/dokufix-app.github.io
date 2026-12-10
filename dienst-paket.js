/* Doku-Fix · Dienst-Paket (v307): Tagesübergabe zwischen privatem Gerät und Dienst-iPad per QR-Code.
   Hin: Dienstplan eines Tages plus die Patienten daraus mit letztem Stand. Zurück: alles aus dem Dienst-Modus.
   Nichts geht übers Netz. Zusammenführen wie bei der Sicherung (T0, neuerer Stand gewinnt). */
(function () { try { var s = document.createElement('style'); s.id = 'pk-panel-css'; s.textContent = '.pk-h{margin:22px 0 4px;font-size:.8125rem;font-weight:700;letter-spacing:.02em;text-transform:uppercase;color:var(--schrift2,#8e8e93)}.pk-ersatz summary{cursor:pointer;font-size:.875rem;color:var(--schrift2,#8e8e93)}'; (document.head || document.documentElement).appendChild(s); } catch (e) { } })();
window.PK = (function () {
  var PRE = 'DFP1', TEIL = 850;
  function b64(u) { var s = ''; for (var i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }
  function ub(t) { return Uint8Array.from(atob(t), function (c) { return c.charCodeAt(0); }); }
  async function packen(o) {
    var s = new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('deflate'));
    return b64(new Uint8Array(await new Response(s).arrayBuffer()));
  }
  async function entpacken(t) {
    var s = new Blob([ub(t)]).stream().pipeThrough(new DecompressionStream('deflate'));
    return JSON.parse(await new Response(s).text());
  }
  function rohPlan(p) { var r = {}; Object.keys(p || {}).forEach(function (k) { if (k !== 'vorher') r[k] = p[k]; }); return r; }
  function tage() {
    var d = DP_lesen(), h = dt(), m = DP_tagPlus(h, 1), a = [];
    if (d[h] && Array.isArray(d[h].eintraege)) a.push({ k: h, t: 'Heute' });
    if (d[m] && Array.isArray(d[m].eintraege)) a.push({ k: m, t: 'Morgen' });
    return a;
  }
  function namen(plan) {
    var s = new Set();
    (plan && plan.eintraege || []).forEach(function (q) { if (q && !q.frei && q.name) { var k = DP_schluessel(q.name); if (k) s.add(k); } });
    return s;
  }
  // Anfrage vom iPad: die Namen aus dem eingelesenen Plan (kurz, passt in einen Code)
  function anfrage(tag) {
    var plan = DP_lesen()[tag], n = [];
    (plan && plan.eintraege || []).forEach(function (q) { if (q && !q.frei && q.name && n.indexOf(q.name) < 0) n.push(q.name); });
    return { dienstPaket: 'anfrage', tag: tag, namen: n };
  }
  // Antwort vom privaten Gerät: alle Patienten zu diesen Namen mit letztem Stand
  function hin(z, namenListe) {
    var ks = new Set(); (namenListe || []).forEach(function (x) { var k = DP_schluessel(x); if (k) ks.add(k); });
    var P = z.patienten.filter(function (x) { return ks.has(DP_schluessel(x.name)); });
    var st = {}; try { st = window.DFS.lesen(); } catch (e) { }
    var sub = { p: {}, dp: {} };
    P.forEach(function (x) { if (st.p && st.p[x.id]) sub.p[x.id] = st.p[x.id]; });
    var na = {}; try { na = NA_map(); } catch (e) { }
    return { format: M0, version: 1, exportiert: new Date().toISOString(), dienstPaket: 'hin', stand: sub, patienten: structuredClone(P), namen: na, gesucht: ks.size };
  }
  function zurueck(z) {
    var d = DP_lesen(), dp = {};
    Object.keys(d).forEach(function (k) { if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(d[k] && d[k].eintraege)) dp[k] = rohPlan(d[k]); });
    var st = {}; try { st = window.DFS.lesen(); } catch (e) { }
    return { format: M0, version: 1, exportiert: new Date().toISOString(), dienstPaket: 'zurueck', stand: st, patienten: structuredClone(z.patienten), dienstplan: dp };
  }
  function einlesen(o, z, mutiere) {
    if (!o || o.format !== M0) throw new Error('Das ist kein Dienst-Paket.');
    if (o.namen && typeof o.namen === 'object') {
      var na = {}; try { na = JSON.parse(TRESOR.getItem(NA_KEY) || '{}') || {}; } catch (e) { }
      Object.keys(o.namen).forEach(function (k) { if (!(k in na)) na[k] = o.namen[k]; });
      try { TRESOR.setItem(NA_KEY, JSON.stringify(na)); NA_c = null; } catch (e) { }
    }
    var r = T0(JSON.stringify(o), z);
    if (!r.ok || !r.zustand) throw new Error(r.fehler || 'Einlesen nicht möglich.');
    try { window.DFS && window.DFS.ruhe(r.zustand, r.stand); } catch (e) { }
    var K = r.zustand.patienten; mutiere(function (m) { m.patienten = K; });
    return [r.neu ? r.neu + (r.neu === 1 ? ' Patient neu' : ' Patienten neu') : '',
      r.akt ? r.akt + (r.akt === 1 ? ' Patient aktualisiert' : ' Patienten aktualisiert') + (r.eNeu ? ' (' + r.eNeu + (r.eNeu === 1 ? ' neue Einheit)' : ' neue Einheiten)') : '') : '',
      r.vorhanden - r.akt > 0 ? (r.vorhanden - r.akt) + ' schon gleich' : '',
      r.dpTage ? 'Dienstplan ' + r.dpTage + (r.dpTage === 1 ? ' Tag neu' : ' Tage neu') : '',
      r.dpAkt ? 'Dienstplan aktualisiert' : ''].filter(Boolean).join(', ') || 'Alles schon auf dem gleichen Stand';
  }
  function rahmen(t) { var id = Math.random().toString(36).slice(2, 6), n = Math.max(1, Math.ceil(t.length / TEIL)), a = []; for (var i = 0; i < n; i++) a.push(PRE + '|' + id + '|' + (i + 1) + '|' + n + '|' + t.slice(i * TEIL, (i + 1) * TEIL)); return a; }
  function ebene(html) {
    var e = document.createElement('div'); e.className = 'pk-ebene'; e.innerHTML = html; document.body.appendChild(e);
    if (!document.getElementById('pk-css')) {
      var s = document.createElement('style'); s.id = 'pk-css';
      s.textContent = '.pk-ebene{position:fixed;inset:0;z-index:9600;background:#fff;color:#111;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:calc(env(safe-area-inset-top,0px) + 16px) 16px calc(env(safe-area-inset-bottom,0px) + 16px);font:16px -apple-system,sans-serif;text-align:center}.pk-ebene h2{margin:0;font-size:22px}.pk-ebene p{margin:0;color:#555;max-width:520px}.pk-qr{width:min(78vw,62vh,520px);aspect-ratio:1}.pk-qr svg{width:100%;height:100%;display:block}.pk-ebene video{width:min(92vw,640px);max-height:60vh;border-radius:16px;background:#000;object-fit:cover}.pk-ebene button{border:0;border-radius:14px;background:#146c99;color:#fff;font:600 17px -apple-system,sans-serif;padding:13px 26px;width:auto;min-height:0;margin:0}.pk-balken{width:min(80vw,420px);height:8px;border-radius:4px;background:#e6e6e6;overflow:hidden}.pk-balken i{display:block;height:100%;width:0;background:#3a9a52;transition:width .2s}';
      document.head.appendChild(s);
    }
    return e;
  }
  async function zeigen(o, titel, hinweis, knopf) {
    var fr = rahmen(await packen(o)), i = 0;
    var e = ebene('<h2>' + esc(titel) + '</h2><p>' + esc(hinweis || 'Mit dem anderen Gerät unter Mehr › Dienst-Paket scannen. Die Codes wechseln von selbst.') + '</p><div class="pk-qr"></div><p class="pk-nr"></p><button type="button">' + esc(knopf || 'Fertig') + '</button>');
    var box = e.querySelector('.pk-qr'), nr = e.querySelector('.pk-nr');
    function malen() { var q = qrcode(0, 'M'); q.addData(fr[i], 'Byte'); q.make(); box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 4, scalable: true }); nr.textContent = fr.length > 1 ? 'Code ' + (i + 1) + ' von ' + fr.length : 'Ein Code'; i = (i + 1) % fr.length; }
    malen(); var uhr = fr.length > 1 ? setInterval(malen, 700) : null;
    return new Promise(function (ok) { e.querySelector('button').onclick = function () { clearInterval(uhr); e.remove(); ok(fr.length); }; });
  }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ladeJsQR() {
    if (window.jsQR) return Promise.resolve();
    return new Promise(function (ok, nein) { var s = document.createElement('script'); s.src = 'vendor/qr/jsQR.js'; s.onload = ok; s.onerror = function () { nein(new Error('Scanner nicht geladen')); }; document.head.appendChild(s); });
  }
  // Teile sammeln, bis ein Paket vollständig ist; liefert den gepackten Text
  function sammler() {
    var id = null, n = 0, teile = {};
    return function (txt) {
      var m = /^DFP1\|([a-z0-9]+)\|(\d+)\|(\d+)\|(.*)$/s.exec(txt || ''); if (!m) return { fremd: true };
      if (id !== m[1]) { id = m[1]; n = +m[3]; teile = {}; }
      teile[m[2]] = m[4];
      var k = Object.keys(teile).length;
      if (k < n) return { k: k, n: n };
      var t = ''; for (var i = 1; i <= n; i++) t += teile[i];
      return { k: k, n: n, fertig: t };
    };
  }
  function scannen() {
    return new Promise(function (ok, nein) {
      var e = ebene('<h2>QR-Code scannen</h2><p class="pk-st">Kamera startet …</p><video playsinline muted></video><div class="pk-balken"><i></i></div><button type="button">Abbrechen</button>');
      var v = e.querySelector('video'), st = e.querySelector('.pk-st'), bal = e.querySelector('.pk-balken i'), strom = null, aus = false;
      var c = document.createElement('canvas'), cx = c.getContext('2d', { willReadFrequently: true }), nimm = sammler();
      function ende(f, x) { aus = true; try { strom && strom.getTracks().forEach(function (t) { t.stop(); }); } catch (er) { } e.remove(); f(x); }
      e.querySelector('button').onclick = function () { ende(nein, new Error('abgebrochen')); };
      ladeJsQR().then(function () { return navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }); }).then(function (s) {
        strom = s; v.srcObject = s; return v.play();
      }).then(function () {
        st.textContent = 'Kamera auf den Code am anderen Gerät richten.';
        (function schleife() {
          if (aus) return;
          if (v.videoWidth) {
            var w = Math.min(960, v.videoWidth), h = Math.round(v.videoHeight * w / v.videoWidth); c.width = w; c.height = h; cx.drawImage(v, 0, 0, w, h);
            var r = window.jsQR(cx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
            if (r && r.data) { var s = nimm(r.data); if (s.n) { bal.style.width = Math.round(100 * s.k / s.n) + '%'; st.textContent = s.k + ' von ' + s.n + ' Codes gelesen'; } if (s.fertig) { ende(ok, s.fertig); return; } }
          }
          setTimeout(schleife, 120);
        })();
      }).catch(function (er) { ende(nein, er); });
    });
  }
  return { tage: tage, anfrage: anfrage, hin: hin, zurueck: zurueck, packen: packen, entpacken: entpacken, einlesen: einlesen, zeigen: zeigen, scannen: scannen };
})();

function PK_Panel({ z, mutiere }) {
  let dienst = !!window.TRESOR?.dienst, tage = window.PK.tage(), tag = tage[0]?.k ?? null, plan = tag ? DP_lesen()[tag] : null,
    [msg, setMsg] = H(null), [text, setText] = H(""), [ersatz, setErsatz] = H("");
  let anzahl = (n, e, m) => `${n} ${n === 1 ? e : m}`;
  // Ein Paket verarbeiten: Anfrage (am privaten Gerät) beantworten oder Patienten/Stand einlesen
  let verarbeite = async (pk) => {
    let o = await window.PK.entpacken(pk.trim());
    if (o?.dienstPaket === "anfrage") {
      if (dienst) throw new Error("Das ist eine Anfrage. Sie gehört ans private Gerät.");
      let a = window.PK.hin(z, o.namen);
      setMsg({ t: `Anfrage für ${anzahl(o.namen?.length ?? 0, "Termin", "Termine")}: ${anzahl(a.patienten.length, "Patient", "Patienten")} mit Doku gefunden.` });
      await window.PK.zeigen(a, "Patienten fürs Dienst-iPad", `${anzahl(a.patienten.length, "Patient", "Patienten")} mit letztem Stand. Am iPad „Antwort scannen“.`);
      return;
    }
    setMsg({ t: window.PK.einlesen(o, z, mutiere) + "." });
  };
  let lies = async (pk) => { try { await verarbeite(pk) } catch (e) { setMsg({ t: "Nicht lesbar: " + (e?.message ?? e), f: 1 }) } };
  let scan = async () => { setMsg(null); let pk; try { pk = await window.PK.scannen() } catch (e) { if (e?.message !== "abgebrochen") setMsg({ t: e?.name === "NotAllowedError" ? "Kamera nicht erlaubt. In Safari auf „aA“ › Website-Einstellungen › Kamera erlauben." : "Scannen ging nicht (" + (e?.message ?? e) + "). Ersatzweg unten nutzen.", f: 1 }); return } await lies(pk) };
  let holen = async () => { setMsg(null); await window.PK.zeigen(window.PK.anfrage(tag), "Anfrage ans private Gerät", "Am privaten Gerät unter Mehr › Dienst-Paket „QR-Code scannen“. Danach zeigt es die Antwort.", "Weiter: Antwort scannen"); await scan() };
  let zurueck = async () => { await window.PK.zeigen(window.PK.zurueck(z), "Stand zurück aufs private Gerät", "Am privaten Gerät unter Mehr › Dienst-Paket „QR-Code scannen“. Danach diesen Tab schließen.") };
  let alsText = async (o) => { let t = await window.PK.packen(o); setErsatz(t); try { await navigator.clipboard.writeText(t); setMsg({ t: "Als Text kopiert." }) } catch { } };
  let knopf = (t, fn, zwei, aus) => u("button", { type: "button", className: "mh2-knopf" + (zwei ? " zwei" : ""), disabled: !!aus, style: { marginTop: 10 }, onClick: fn, children: t });
  let schritt = (n, t, oben) => u("h4", { className: "pk-h", style: { marginTop: oben ? 0 : 22 }, children: `${n} · ${t}` });
  let termine = (plan?.eintraege ?? []).filter((q) => q && !q.frei && q.name).length;
  return f(J, { children: [
    MH_Kopf("dp", "Dienst-Paket", dienst ? "Plan per Screenshot, Patienten per QR vom privaten Gerät, abends alles zurück. Auf diesem iPad bleibt nichts." : "Verläufe aufs Dienst-iPad und abends zurück, per QR-Code"),
    dienst ? f(J, { children: [
      schritt(1, "Plan einlesen", 1),
      u("p", { className: "mh2-hinw", children: plan ? `Plan ${tage[0].t.toLowerCase()}: ${anzahl(termine, "Termin", "Termine")}.` : "In praxxo einen Screenshot vom Tagesplan machen und im Dienstplan einlesen. Den Screenshot danach in Fotos löschen." }),
      knopf(plan ? "Zum Dienstplan" : "Plan per Screenshot einlesen", () => mutiere((Q) => { Q.tab = "dienst" }), !!plan),
      schritt(2, "Patienten holen"),
      u("p", { className: "mh2-hinw", children: "Das iPad zeigt die Namen des Tages als Code, das private Gerät antwortet mit den Verläufen. Dann die Antwort hier scannen." }),
      knopf("Anfrage zeigen", holen, 0, !plan),
      knopf("Nur Antwort scannen", scan, 1, !plan),
      schritt(3, "Nach dem Dienst: Stand zurückgeben"),
      u("p", { className: "mh2-hinw", children: `${anzahl(z.patienten.length, "Patient", "Patienten")} und der Plan gehen zurück. Danach den Tab schließen.` }),
      knopf("QR-Code zeigen", zurueck, 1, !z.patienten.length && !plan)] }) : f(J, { children: [
      u("p", { className: "mh2-hinw", children: "Morgens zeigt das iPad eine Anfrage mit den Namen aus dem Plan. Abends zeigt es den Stand des Tages. Beides hier scannen: Doku-Fix erkennt selbst, was es ist." }),
      knopf("QR-Code scannen", scan),
      u("p", { className: "mh2-hinw", style: { marginTop: 14 }, children: "Abends gilt: Neue Einheiten kommen dazu, bei Änderungen gilt der neuere Stand. Gelöscht wird nichts." })] }),
    msg && u("p", { className: `hinweis-box${msg.f ? " warn" : ""}`, role: "status", style: { marginTop: 14 }, children: msg.t }),
    f("details", { className: "pk-ersatz", style: { marginTop: 18 }, children: [u("summary", { children: "Ersatzweg ohne Kamera" }),
      u("p", { className: "mh2-hinw", children: "Paket als Text kopieren und auf dem anderen Gerät einfügen. Nur wenn die Kamera nicht geht." }),
      dienst && knopf("Anfrage als Text", () => alsText(window.PK.anfrage(tag)), 1, !plan),
      dienst && knopf("Stand als Text", () => alsText(window.PK.zurueck(z)), 1),
      ersatz && u("textarea", { className: "eingabe", readOnly: !0, style: { width: "100%", minHeight: 60, marginTop: 8 }, value: ersatz }),
      u("textarea", { className: "eingabe", style: { width: "100%", minHeight: 60, marginTop: 10 }, value: text, placeholder: "Text vom anderen Gerät hier einfügen", onChange: (e) => setText(e.target.value) }),
      knopf("Text einlesen", async () => { let t = text; setText(""); setErsatz(""); if (!dienst) { try { let o = await window.PK.entpacken(t.trim()); if (o?.dienstPaket === "anfrage") { let a = window.PK.hin(z, o.namen); await alsText(a); setMsg({ t: `Antwort mit ${anzahl(a.patienten.length, "Patient", "Patienten")} kopiert. Am iPad einfügen.` }); return } } catch { } } lies(t) }, 1, !text.trim())] })] });
}
