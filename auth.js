/* Cuentas de Renta YA.
   1) Crea tu proyecto en supabase.com y pega abajo la URL y la clave "anon public".
   2) Mientras estén vacías, las cuentas funcionan en modo local (solo en este navegador).
   NUNCA pegues aquí la clave "service_role". */
const CONFIG = { url: "", key: "" };

(function () {
  const nube = !!(CONFIG.url && CONFIG.key), SDK = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";
  const K = "ry_usuarios", S = "ry_sesion", CK = "ry_cache";
  const base = location.protocol.startsWith("http") ? location.origin + location.pathname.replace(/[^/]*$/, "") : "";
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
  const leer = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } };
  const sesion = () => localStorage.getItem(S) || sessionStorage.getItem(S);
  async function hash(clave, sal) {
    if (!window.crypto || !crypto.subtle) throw new Error("Tu navegador no permite crear cuentas de forma segura.");
    const enc = new TextEncoder();
    const k = await crypto.subtle.importKey("raw", enc.encode(clave), "PBKDF2", false, ["deriveBits"]);
    return hex(await crypto.subtle.deriveBits({name: "PBKDF2", salt: enc.encode(sal), iterations: 150000, hash: "SHA-256"}, k, 256));
  }
  /* ---- modo nube (Supabase) ---- */
  let cli = null, cache = null, recup = [];
  try { cache = JSON.parse(localStorage.getItem(CK)); } catch (e) {}
  const store = {
    getItem: k => localStorage.getItem(k) ?? sessionStorage.getItem(k),
    setItem: (k, v) => (localStorage.getItem("ry_rec") === "0" ? sessionStorage : localStorage).setItem(k, v),
    removeItem: k => { localStorage.removeItem(k); sessionStorage.removeItem(k); }
  };
  const perfil = u => u ? {email: u.email, nombre: (u.user_metadata && u.user_metadata.nombre) || u.email, tel: (u.user_metadata && u.user_metadata.telefono) || ""} : null;
  function fijar(u) {
    cache = perfil(u);
    cache ? localStorage.setItem(CK, JSON.stringify(cache)) : localStorage.removeItem(CK);
    pintar();
  }
  const msg = e => {
    const t = (e && e.message) || "";
    if (/Invalid login/i.test(t)) return "Correo o contraseña incorrectos.";
    if (/not confirmed/i.test(t)) return "Confirma tu correo: te enviamos un enlace de verificación.";
    if (/already (been )?registered/i.test(t)) return "Ya existe una cuenta con ese correo. Inicia sesión.";
    if (/rate limit|too many/i.test(t)) return "Demasiados intentos. Espera unos minutos e inténtalo de nuevo.";
    if (/Password should/i.test(t)) return "La contraseña debe tener al menos 8 caracteres.";
    return "No pudimos completar la acción. Inténtalo de nuevo.";
  };
  const listo = !nube ? Promise.resolve() : new Promise((ok, fallo) => {
    const s = document.createElement("script"); s.src = SDK; s.onload = ok; s.onerror = fallo; document.head.appendChild(s);
  }).then(() => {
    cli = supabase.createClient(CONFIG.url, CONFIG.key, {auth: {storage: store, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true}});
    cli.auth.onAuthStateChange((ev, ses) => { fijar(ses && ses.user); if (ev === "PASSWORD_RECOVERY") recup.forEach(f => f()); });
    return cli.auth.getSession().then(r => fijar(r.data.session && r.data.session.user));
  }).catch(() => {});
  const conectar = async () => { await listo; if (!cli) throw new Error("No hay conexión con el servidor. Inténtalo de nuevo."); };
  /* ---- API pública ---- */
  const RY = window.RY = {
    modo: nube ? "nube" : "local",
    listo,
    alRecuperar: f => recup.push(f),
    usuario() {
      if (nube) return cache;
      const e = sesion(), u = leer()[e];
      return u ? {email: e, nombre: u.nombre, tel: u.tel} : null;
    },
    async registrar(d) {
      const email = d.email.trim().toLowerCase();
      if (nube) {
        await conectar(); localStorage.setItem("ry_rec", "1");
        const o = {data: {nombre: d.nombre.trim(), telefono: d.tel.trim()}};
        if (base) o.emailRedirectTo = base + "cuenta.html#login";
        const r = await cli.auth.signUp({email, password: d.clave, options: o});
        if (r.error) throw new Error(msg(r.error));
        if (r.data.user && r.data.user.identities && !r.data.user.identities.length) throw new Error(msg({message: "already registered"}));
        return {confirmar: !r.data.session};
      }
      const us = leer();
      if (us[email]) throw new Error("Ya existe una cuenta con ese correo. Inicia sesión.");
      const sal = crypto.randomUUID();
      us[email] = {nombre: d.nombre.trim(), tel: d.tel.trim(), sal, hash: await hash(d.clave, sal)};
      localStorage.setItem(K, JSON.stringify(us));
      sessionStorage.setItem(S, email);
      return {confirmar: false};
    },
    async entrar(email, clave, recordar) {
      email = email.trim().toLowerCase();
      if (nube) {
        await conectar(); localStorage.setItem("ry_rec", recordar ? "1" : "0");
        const r = await cli.auth.signInWithPassword({email, password: clave});
        if (r.error) throw new Error(msg(r.error));
        return;
      }
      const u = leer()[email];
      if (!u || await hash(clave, u.sal) !== u.hash) throw new Error("Correo o contraseña incorrectos.");
      (recordar ? localStorage : sessionStorage).setItem(S, email);
    },
    async recuperar(email) {
      await conectar();
      const r = await cli.auth.resetPasswordForEmail(email.trim().toLowerCase(), base ? {redirectTo: base + "cuenta.html"} : {});
      if (r.error) throw new Error(msg(r.error));
    },
    async cambiarClave(clave) {
      await conectar();
      const r = await cli.auth.updateUser({password: clave});
      if (r.error) throw new Error(msg(r.error));
    },
    async salir() {
      if (nube) { try { await conectar(); await cli.auth.signOut(); } catch (e) {} localStorage.removeItem(CK); }
      localStorage.removeItem(S); sessionStorage.removeItem(S); location.href = "renta-ya.html";
    }
  };
  /* ---- cabecera ---- */
  const css = document.createElement("style");
  css.textContent = `.acceso{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.acceso a{white-space:nowrap;text-decoration:none;font-weight:600;border-radius:99px;padding:9px 18px;border:2px solid #d7141a;color:#b50f15}
.acceso .ayuda{border-color:transparent;padding:9px 6px}
.acceso .unirse{background:#d7141a;color:#fff}
.acceso .hola{font-weight:600;color:#8e0b12}
header nav{gap:14px;font-size:.95rem}
@media(max-width:700px){.acceso .ayuda,.acceso .hola{display:none}.acceso a{padding:7px 12px;font-size:.9rem}}`;
  document.head.appendChild(css);
  let inicial = null;
  function pintar() {
    const caja = document.getElementById("acceso");
    if (!caja) return;
    if (inicial === null) inicial = caja.innerHTML;
    const u = RY.usuario();
    if (!u) { caja.innerHTML = inicial; return; }
    caja.innerHTML = '<span class="hola"></span><a href="cuenta.html#cuenta">Mi cuenta</a><a href="#" class="unirse" id="salir">Salir</a>';
    caja.querySelector(".hola").textContent = "Hola, " + u.nombre.split(" ")[0];
    document.getElementById("salir").onclick = e => { e.preventDefault(); RY.salir(); };
  }
  document.addEventListener("DOMContentLoaded", pintar);
})();
