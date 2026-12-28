/* Cuentas de Renta YA (modo local: los datos se guardan solo en este navegador) */
(function () {
  const K = "ry_usuarios", S = "ry_sesion";
  const leer = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } };
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
  async function hash(clave, sal) {
    if (!window.crypto || !crypto.subtle) throw new Error("Tu navegador no permite crear cuentas de forma segura.");
    const enc = new TextEncoder();
    const k = await crypto.subtle.importKey("raw", enc.encode(clave), "PBKDF2", false, ["deriveBits"]);
    return hex(await crypto.subtle.deriveBits({name: "PBKDF2", salt: enc.encode(sal), iterations: 150000, hash: "SHA-256"}, k, 256));
  }
  const sesion = () => localStorage.getItem(S) || sessionStorage.getItem(S);
  const RY = window.RY = {
    usuario() { const e = sesion(), u = leer()[e]; return u ? {email: e, nombre: u.nombre, tel: u.tel} : null; },
    async registrar(d) {
      const email = d.email.trim().toLowerCase(), us = leer();
      if (us[email]) throw new Error("Ya existe una cuenta con ese correo. Inicia sesión.");
      const sal = crypto.randomUUID();
      us[email] = {nombre: d.nombre.trim(), tel: d.tel.trim(), sal, hash: await hash(d.clave, sal)};
      localStorage.setItem(K, JSON.stringify(us));
      sessionStorage.setItem(S, email);
    },
    async entrar(email, clave, recordar) {
      email = email.trim().toLowerCase();
      const u = leer()[email];
      if (!u || await hash(clave, u.sal) !== u.hash) throw new Error("Correo o contraseña incorrectos.");
      (recordar ? localStorage : sessionStorage).setItem(S, email);
    },
    salir() { localStorage.removeItem(S); sessionStorage.removeItem(S); location.href = "renta-ya.html"; }
  };
  const css = document.createElement("style");
  css.textContent = `.acceso{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.acceso a{white-space:nowrap;text-decoration:none;font-weight:600;border-radius:99px;padding:9px 18px;border:2px solid #d7141a;color:#b50f15}
.acceso .ayuda{border-color:transparent;padding:9px 6px}
.acceso .unirse{background:#d7141a;color:#fff}
.acceso .hola{font-weight:600;color:#8e0b12}
header nav{gap:14px;font-size:.95rem}
@media(max-width:700px){.acceso .ayuda,.acceso .hola{display:none}.acceso a{padding:7px 12px;font-size:.9rem}}`;
  document.head.appendChild(css);
  document.addEventListener("DOMContentLoaded", () => {
    const caja = document.getElementById("acceso"), u = RY.usuario();
    if (!caja || !u) return;
    caja.innerHTML = '<span class="hola"></span><a href="cuenta.html#cuenta">Mi cuenta</a><a href="#" class="unirse" id="salir">Salir</a>';
    caja.querySelector(".hola").textContent = "Hola, " + u.nombre.split(" ")[0];
    document.getElementById("salir").onclick = e => { e.preventDefault(); RY.salir(); };
  });
})();
