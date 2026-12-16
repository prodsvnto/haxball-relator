// Relator 2: relata el partido con gritos descargables y la voz sintetizada de tu computadora.
// Dos personajes inventados: "El Tano" (se vuelve loco) y "El Profe" (tranqui e irónico).
// El paquete de voces (~450 KB) no viene en el archivo: se descarga una vez y se verifica con SHA-256.
// Voces generadas con Piper, modelo es_MX "ald" (dataset de licencia Unlicense).
const VOCES_URL = "https://raw.githubusercontent.com/prodsvnto/haxball-relator/main/voces.json";
const VOCES_SHA256 = "2e1e7f4b02eb963577d87a78ceca3dc3258795c4f422b8b4665b75f113df6f74";

module.exports = function (API) {
  const { Plugin, AllowFlags, VariableType } = API;
  Object.setPrototypeOf(this, Plugin.prototype);
  Plugin.call(this, "Relator", false, {
    version: "2.0",
    author: "prodsvnto",
    description: "Relata goles, pases, remates, atajadas, palos, posesión y estadísticas. Dos relatores. Comandos: #relator, #voces, #datos, #stats",
    allowFlags: AllowFlags.CreateRoom | AllowFlags.JoinRoom,
  });

  const that = this;
  const def = (name, description, type, value, range) => that.defineVariable({ name, description, type, value, range });
  def("relator", "1 = El Tano (eufórico), 2 = El Profe (tranqui).", VariableType.Integer, 1, { min: 1, max: 2, step: 1 });
  def("volumen", "Volumen del relato (0 a 100).", VariableType.Integer, 90, { min: 0, max: 100, step: 5 });
  def("pases", "Nombrar los pases y robos.", VariableType.Boolean, true);
  def("palos", "Relatar los tiros en el palo.", VariableType.Boolean, true);
  def("datosCada", "Cada cuántos segundos tira datos de posesión (0 = nunca).", VariableType.Integer, 45, { min: 0, max: 180, step: 5 });
  def("textoEnSala", "Si sos el host, escribir el relato en el chat para que lo vean todos.", VariableType.Boolean, false);
  def("descargarVoces", "Descargar los gritos del relator (una sola vez).", VariableType.Void, () => descargar());

  // ---------- textos ----------
  const F = (s) => s.split("|");
  const R = {
    1: {
      nombre: "El Tano", rate: 1.3, pitch: 1.2,
      inicio: F("¡Arrancó, arrancó, agárrense!|¡Se mueve la pelota, señores!|¡Empezó la fiesta, que nadie se vaya!"),
      gol: F("¡Gol de {n}! ¡Qué locura, por favor!|¡{n} rompió el arco!|¡Está adentro! ¡{n}, te quiero, {n}!|¡Apareció {n} y la mandó a guardar!|¡{n}! ¡{n}! ¡Cómo le pegaste, animal!|¡Se cae la cancha con el gol de {n}!"),
      asistencia: F(" ¡Y qué pase de {a}!| ¡Medio gol es de {a}!| ¡{a} la puso con moño!"),
      enContra: F("¡{n} la metió en su propio arco!|¡En contra! ¡{n}, para el otro lado era!|¡Qué desgracia la de {n}, me quiero morir!"),
      palo: F("¡En el fierro! ¡Me muero!|¡El palo, no lo puedo creer!|¡Temblaron los postes, señores!"),
      atajada: F("¡Sacó {n}, qué monstruo!|¡{n} le dijo que no!|¡Voló {n}, voló!"),
      remate: F("¡Remata {n}!|¡Probó {n}!|¡{n} saca el zapatazo!"),
      pase: F("Toca {a} para {b}.|{a}, para {b}.|Juega {a} con {b}.|La recibe {b}.|{a} abre para {b}.|Se asocian {a} y {b}.|¡Qué linda, {a} para {b}!"),
      robo: F("¡La robó {n}!|Corta {n}.|¡Se la sacó {n}!|Recupera {n}."),
      lleva: F("¡La lleva {n}, la lleva!|{n} la tiene atada.|¡Soltala, {n}, que hay compañeros!"),
      final: F("¡Se terminó! ¡Ganó el {e}! ¡Qué partidazo!|¡Final, final! ¡El {e} se lo lleva!"),
      tiempo: F("¡Se cumplió el tiempo! ¡Nadie se mueve!|¡Estamos en la última, señores!"),
      empate: F(" ¡Y lo empata, está para cualquiera!| ¡Empate, no apto para cardíacos!"),
      ventaja: F(" ¡Y pasa al frente el {e}!| ¡El {e} arriba en el marcador!"),
      goleada: F(" ¡Esto ya es un baile!| ¡Paren la mano, por favor!"),
      descuento: F(" ¡Descuenta el {e}, hay partido!| ¡El {e} no está muerto!"),
      doblete: F(" ¡Doblete de {n}!"), triplete: F(" ¡Tres de {n}! ¡Se lleva la pelota a la casa!"),
    },
    2: {
      nombre: "El Profe", rate: 0.98, pitch: 0.8,
      inicio: F("Comienza el encuentro. Esperemos algo de fútbol.|Pelota en juego. A ver qué nos ofrecen.|Arranca. Sin expectativas, así no sufrimos."),
      gol: F("Gol de {n}. Correcto, muy correcto.|Convierte {n}. El arquero, bien gracias.|Gol de {n}. Alguien tenía que hacerlo.|{n} define con la frialdad de una heladera.|Anota {n}. Se veía venir."),
      asistencia: F(" Buen pase de {a}, hay que decirlo.| La jugada la pensó {a}.| {a} hizo el trabajo serio."),
      enContra: F("Gol en contra de {n}. Definición exquisita, arco equivocado.|{n} anota para el rival. Un gesto muy generoso."),
      palo: F("El mejor defensor de la cancha, el poste.|Palo. Casi, que no sirve para nada."),
      atajada: F("Ataja {n}. Cumple con su trabajo.|Bien {n}, atento.|{n} la saca sin despeinarse."),
      remate: F("Remata {n}.|Prueba {n} desde ahí.|Lo intenta {n}."),
      pase: F("{a} para {b}.|Toque de {a} para {b}.|Sigue {b}.|{a} descarga en {b}."),
      robo: F("Intercepta {n}.|Pérdida. Ahora {n}.|{n} recupera, sin esfuerzo."),
      lleva: F("{n} sigue con la pelota. No la comparte.|{n} descubrió que la pelota es suya."),
      final: F("Final. Gana el {e}. Se pueden ir a descansar.|Terminó. El {e} hizo lo justo."),
      tiempo: F("Tiempo cumplido. Ya era hora."),
      empate: F(" Empate. Volvemos a empezar.| Igualados, como era de esperar."),
      ventaja: F(" Arriba el {e}.| El {e} toma la delantera."),
      goleada: F(" Esto ya es un trámite.| Alguien que apague el marcador."),
      descuento: F(" Descuenta el {e}. Maquillaje, por ahora."),
      doblete: F(" Segundo de {n}."), triplete: F(" Tercero de {n}. Ya es abuso."),
    },
  };
  const personaje = () => R[that.relator] || R[1];
  const EQUIPO = { 1: "rojo", 2: "azul" };
  const azar = (l) => l[Math.floor(Math.random() * l.length)];
  const frase = (clave, datos = {}) => azar(personaje()[clave]).replace(/\{(\w)\}/g, (m, k) => datos[k] ?? m);

  // ---------- voces descargables ----------
  let paquete = null;
  const db = () => new Promise((ok, mal) => {
    const q = indexedDB.open("plugin-relator", 1);
    q.onupgradeneeded = () => q.result.createObjectStore("v");
    q.onsuccess = () => ok(q.result);
    q.onerror = () => mal(q.error);
  });
  async function guardado(valor) {
    const d = await db();
    return new Promise((ok, mal) => {
      const t = d.transaction("v", valor ? "readwrite" : "readonly");
      const q = valor ? t.objectStore("v").put(valor, "voces") : t.objectStore("v").get("voces");
      t.oncomplete = () => { d.close(); ok(q.result); };
      t.onerror = () => { d.close(); mal(t.error); };
    });
  }
  async function abrir(bytes) {
    const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
    if (hash !== VOCES_SHA256) throw new Error("el archivo no coincide con el esperado");
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  async function descargar() {
    if (paquete) return decir("Las voces ya están cargadas.", 2);
    try {
      const r = await fetch(VOCES_URL);
      if (!r.ok) throw new Error("HTTP " + r.status);
      const bytes = await r.arrayBuffer();
      paquete = await abrir(bytes);
      await guardado(bytes).catch(() => {});
      decir("Voces listas.", 3);
    } catch (e) {
      console.warn("[Relator] no pude descargar las voces:", e);
      decir("No pude descargar las voces.", 2);
    }
  }

  // ---------- locución ----------
  // Prioridades: 1 = pases y color, 2 = remates, palos y atajadas, 3 = goles y final.
  let turno = 0, ocupado = 0, audio = null, reloj = null;

  function vozDelSistema() {
    const voces = window.speechSynthesis.getVoices();
    for (const lang of ["es-AR", "es-419", "es-US", "es-MX", "es"]) {
      const v = voces.find((x) => x.lang.replace("_", "-").startsWith(lang));
      if (v) return v;
    }
    return null;
  }
  function callar() {
    turno++;
    ocupado = 0;
    clearTimeout(reloj);
    audio?.pause();
    audio = null;
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
  }
  function hablar(texto, mio) {
    if (mio !== turno) return;
    if (typeof window === "undefined" || !window.speechSynthesis) { ocupado = 0; return; }
    const u = new window.SpeechSynthesisUtterance(texto);
    const v = vozDelSistema();
    if (v) u.voice = v;
    u.lang = v ? v.lang : "es-AR";
    u.rate = personaje().rate;
    u.pitch = personaje().pitch;
    u.volume = Math.max(0, Math.min(100, that.volumen)) / 100;
    const fin = () => { if (mio === turno) ocupado = 0; };
    u.onend = fin;
    u.onerror = fin;
    clearTimeout(reloj);
    reloj = setTimeout(fin, 2000 + texto.length * 110); // por si la voz nunca avisa que terminó
    window.speechSynthesis.speak(u);
  }
  function decir(texto, prio, clip) {
    if (ocupado && (prio < ocupado || (prio === ocupado && prio < 3))) return false;
    callar();
    const mio = turno;
    ocupado = prio;
    if (that.textoEnSala && that.room.isHost) that.room.sendAnnouncement("🎙️ " + personaje().nombre + ": " + texto, null, 0xffd166, prio === 3 ? "bold" : "normal", 0);
    const lista = clip && paquete?.voces?.[that.relator]?.[clip];
    if (!lista || typeof Audio === "undefined") { hablar(texto, mio); return true; }
    audio = new Audio("data:audio/mpeg;base64," + azar(lista));
    audio.volume = Math.max(0, Math.min(100, that.volumen)) / 100;
    let seguido = false;
    const seguir = () => { if (!seguido) { seguido = true; hablar(texto, mio); } };
    audio.onended = seguir;
    audio.onerror = seguir;
    audio.play()?.catch(seguir);
    return true;
  }

  // ---------- estado del partido ----------
  let ultimo = null; // { id, nombre, equipo }
  let previo = null;
  let remate = null; // { id, nombre, equipo, tick }
  let jugando = false;
  let stats = {}, posesion = { 1: 0, 2: 0 }, marcador = { 1: 0, 2: 0 };
  let tick = 0, desde = 0, ultimoLleva = 0, ultimoPalo = -999, ultimoDato = 0;

  const ficha = (j) => (stats[j.id] ||= { nombre: j.nombre, goles: 0, asist: 0, pases: 0, remates: 0, atajadas: 0, robos: 0 });

  function reiniciarJugada() {
    ultimo = previo = remate = null;
    jugando = true;
  }
  function reiniciarPartido() {
    reiniciarJugada();
    stats = {};
    posesion = { 1: 0, 2: 0 };
    marcador = { 1: 0, 2: 0 };
    tick = desde = ultimoLleva = ultimoDato = 0;
    ultimoPalo = -999;
  }

  // Devuelve true si la pelota, tal como va, entra en el arco que defiende el rival.
  function vaAlArco(equipo) {
    const b = that.room.getBall?.();
    if (!b?.pos || !b.speed) return false;
    const { x, y } = b.pos, vx = b.speed.x, vy = b.speed.y;
    return (that.room.stadium?.goals || []).some((g) => {
      if (g.team?.id === equipo) return false;
      const dx = g.p1.x - g.p0.x, dy = g.p1.y - g.p0.y, den = vx * dy - vy * dx;
      if (Math.abs(den) < 1e-9) return false;
      const t = ((g.p0.x - x) * dy - (g.p0.y - y) * dx) / den; // ticks hasta la línea
      const u = ((g.p0.x - x) * vy - (g.p0.y - y) * vx) / den; // posición dentro del arco
      return t > 0 && t < 90 && u >= 0 && u <= 1;
    });
  }

  function tocar(id) {
    if (!jugando) return;
    const p = that.room.getPlayer(id);
    if (!p || !p.team || !EQUIPO[p.team.id]) return;
    const j = { id, nombre: p.name, equipo: p.team.id };
    if (ultimo?.id === id) return;
    ficha(j);
    if (remate && remate.equipo !== j.equipo) {
      ficha(j).atajadas++;
      decir(frase("atajada", { n: j.nombre }), 2, "atajada");
    } else if (ultimo && ultimo.equipo === j.equipo) {
      ficha(ultimo).pases++;
      if (that.pases) decir(frase("pase", { a: ultimo.nombre, b: j.nombre }), 1);
    } else if (ultimo) {
      ficha(j).robos++;
      if (that.pases) decir(frase("robo", { n: j.nombre }), 1);
    }
    remate = null;
    previo = ultimo;
    ultimo = j;
    desde = tick;
  }

  this.onPlayerBallKick = (id) => {
    tocar(id);
    if (!jugando || ultimo?.id !== id || !vaAlArco(ultimo.equipo)) return;
    remate = { ...ultimo, tick };
    ficha(remate).remates++;
    decir(frase("remate", { n: remate.nombre }), 2, "remate");
  };

  // El disco 0 es la pelota.
  this.onCollisionDiscVsDisc = (d1, p1, d2, p2) => {
    if (!jugando || (d1 !== 0 && d2 !== 0)) return;
    const jugador = d1 === 0 ? p2 : p1;
    if (jugador != null) return tocar(jugador);
    if (!that.palos || tick - ultimoPalo < 240) return;
    // Chocó contra un disco que no es un jugador: es palo si está junto a un extremo de un arco.
    const pelota = that.room.getBall?.();
    if (!pelota?.pos) return;
    const cerca = (that.room.stadium?.goals || []).some((g) => [g.p0, g.p1].some((p) => Math.hypot(pelota.pos.x - p.x, pelota.pos.y - p.y) < 30));
    if (cerca) {
      ultimoPalo = tick;
      remate = null;
      decir(frase("palo"), 2, "palo");
    }
  };

  function textoPosesion() {
    const total = posesion[1] + posesion[2];
    if (!total) return "Todavía no hay datos de posesión.";
    const rojo = Math.round((posesion[1] * 100) / total);
    return "Posesión: rojo " + rojo + " por ciento, azul " + (100 - rojo) + " por ciento.";
  }
  function mejor(campo) {
    return Object.values(stats).sort((a, b) => b[campo] - a[campo]).find((f) => f[campo] > 0);
  }
  function textoDato() {
    const datos = [textoPosesion()];
    const p = mejor("pases"), r = mejor("remates"), a = mejor("atajadas"), q = mejor("robos");
    if (p) datos.push(p.nombre + " es el que más pases dio: " + p.pases + ".");
    if (r) datos.push(r.nombre + " ya probó " + r.remates + (r.remates === 1 ? " vez" : " veces") + " al arco.");
    if (a) datos.push(a.nombre + " lleva " + a.atajadas + (a.atajadas === 1 ? " atajada." : " atajadas."));
    if (q) datos.push(q.nombre + " recuperó " + q.robos + (q.robos === 1 ? " pelota." : " pelotas."));
    datos.push("Van " + marcador[1] + " a " + marcador[2] + ", rojo y azul.");
    return azar(datos);
  }
  const figura = () => Object.values(stats).sort((a, b) => puntos(b) - puntos(a))[0];
  const puntos = (f) => f.goles * 10 + f.asist * 6 + f.atajadas * 3 + f.remates * 2 + f.robos + f.pases;

  this.onGameTick = () => {
    if (!jugando || !ultimo) return;
    tick++;
    posesion[ultimo.equipo]++;
    if (remate && tick - remate.tick > 120) remate = null;
    if (that.pases && tick - desde > 300 && tick - ultimoLleva > 900) {
      // Solo si sigue pegado a la pelota.
      const b = that.room.getBall?.(), d = that.room.getPlayer(ultimo.id)?.disc;
      if (b?.pos && d?.pos && Math.hypot(b.pos.x - d.pos.x, b.pos.y - d.pos.y) < 45) {
        ultimoLleva = tick;
        decir(frase("lleva", { n: ultimo.nombre }), 1);
      }
    }
    if (that.datosCada > 0 && tick - ultimoDato > that.datosCada * 60 && !ocupado) {
      ultimoDato = tick;
      decir(textoDato(), 1);
    }
  };

  // teamId es el equipo que convirtió.
  this.onTeamGoal = (teamId) => {
    jugando = false;
    const rival = teamId === 1 ? 2 : 1;
    marcador[teamId]++;
    const e = EQUIPO[teamId];
    let texto, clip = "gol";
    if (!ultimo) texto = "¡Gol del " + e + "!";
    else if (ultimo.equipo !== teamId) {
      texto = frase("enContra", { n: ultimo.nombre });
      clip = "enContra";
    } else {
      const f = ficha(ultimo);
      f.goles++;
      texto = frase("gol", { n: ultimo.nombre });
      if (previo && previo.equipo === teamId) {
        ficha(previo).asist++;
        texto += frase("asistencia", { a: previo.nombre });
      }
      if (f.goles === 2) texto += frase("doblete", { n: f.nombre });
      if (f.goles === 3) texto += frase("triplete", { n: f.nombre });
    }
    const dif = marcador[teamId] - marcador[rival];
    if (dif === 0) texto += frase("empate");
    else if (dif === 1) texto += frase("ventaja", { e });
    else if (dif >= 3) texto += frase("goleada");
    else if (dif < 0) texto += frase("descuento", { e });
    ultimo = previo = remate = null;
    decir(texto, 3, clip);
  };

  this.onPositionsReset = reiniciarJugada;
  this.onGameStart = () => {
    reiniciarPartido();
    decir(frase("inicio"), 3, "inicio");
  };
  this.onGameEnd = (teamId) => {
    jugando = false;
    const f = figura();
    let texto = frase("final", { e: EQUIPO[teamId] || "mejor" }) + " " + textoPosesion();
    if (f) texto += " La figura: " + f.nombre + ".";
    // Espera a que termine el relato del último gol.
    let intentos = 0;
    const cerrar = () => {
      if (ocupado && ++intentos < 20) espera = setTimeout(cerrar, 500);
      else decir(texto, 3, "final");
    };
    let espera = setTimeout(cerrar, 1500);
    that.esperaFinal = () => clearTimeout(espera);
  };
  this.onGameStop = () => { jugando = false; };
  this.onTimeIsUp = () => decir(frase("tiempo"), 2);

  function mostrarStats() {
    const filas = Object.values(stats).sort((a, b) => puntos(b) - puntos(a));
    if (!filas.length) return decir("Todavía no hay estadísticas.", 3);
    if (that.room.isHost) {
      const yo = that.room.currentPlayerId;
      const linea = (t) => that.room.sendAnnouncement(t, that.textoEnSala ? null : yo, 0xffd166, "small", 0);
      linea(textoPosesion());
      for (const f of filas) linea(f.nombre + ": " + f.goles + " goles, " + f.asist + " asist, " + f.pases + " pases, " + f.remates + " remates, " + f.atajadas + " atajadas, " + f.robos + " robos");
    } else {
      const f = filas[0];
      decir(textoPosesion() + " La figura hasta ahora: " + f.nombre + ". Goles: " + f.goles + ", asistencias: " + f.asist + ", pases: " + f.pases + ".", 3);
    }
  }

  this.onPlayerChat = (id, mensaje) => {
    if (id !== that.room.currentPlayerId) return;
    const [cmd, arg] = String(mensaje).trim().toLowerCase().split(/\s+/);
    if (cmd === "#voces") descargar();
    else if (cmd === "#datos") decir(textoDato(), 3);
    else if (cmd === "#stats") mostrarStats();
    else if (cmd === "#relator") {
      if (arg === "tano" || arg === "1") that.relator = 1;
      else if (arg === "profe" || arg === "2") that.relator = 2;
      else that.relator = that.relator === 1 ? 2 : 1;
      decir("Acá " + personaje().nombre + ", tomo el micrófono.", 3);
    }
  };

  this.initialize = () => {
    if (typeof indexedDB === "undefined") return;
    guardado().then(async (bytes) => { if (bytes) paquete = await abrir(bytes); }).catch(() => {});
  };
  this.finalize = () => {
    that.esperaFinal?.();
    callar();
  };
};
