/* Datos legales de la empresa. Completa los que digan "" y se actualizan en todas las páginas legales. */
const EMPRESA = {
  nombre: "Renta YA",
  titular: "",            // Nombre completo del titular del RUC (razón social)
  ruc: "10418381251",
  direccion: "Calle Chihuampata 345, San Blas, Cusco, Perú",
  correo: "",             // Correo de contacto para derechos de datos y reclamos
  whatsapp: "+51 930 979 269",
  actualizado: "diciembre de 2026"
};
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-e]").forEach(e => {
    const v = EMPRESA[e.dataset.e];
    if (v) e.textContent = v;
    else { e.textContent = "[COMPLETAR " + e.dataset.e + " en legal.js]"; e.style.cssText = "background:#fff3a3;padding:0 4px"; }
  });
});
