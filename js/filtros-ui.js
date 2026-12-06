// Interfaz de filtros: panel lateral (escritorio) y hoja inferior (celular).
// Los <select> e <input> de index.html siguen siendo la fuente de verdad: app.js
// los lee y escucha. Aquí solo se dibujan las opciones, los contadores y los chips,
// y se disparan los mismos eventos "change"/"input" cuando el usuario toca algo.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var movil = window.matchMedia("(max-width: 899px)");

  function disparar(el, tipo) { el.dispatchEvent(new Event(tipo, { bubbles: true })); }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function etiquetaOpcion(opt) {
    return opt.value === "" ? "Todos" : opt.textContent;
  }

  function dibujarOpciones(sec, sel) {
    var firma = Array.prototype.map.call(sel.options, function (o) { return o.value + "|" + o.textContent; }).join("¦");
    var cont = sec.querySelector(".fl-opts");
    if (cont.getAttribute("data-firma") !== firma) {
      cont.setAttribute("data-firma", firma);
      cont.innerHTML = Array.prototype.map.call(sel.options, function (o) {
        return '<button type="button" class="fl-opt" role="radio" data-v="' + esc(o.value) + '"><span class="fl-radio"></span>' + esc(etiquetaOpcion(o)) + "</button>";
      }).join("");
    }
    Array.prototype.forEach.call(cont.children, function (b) {
      var on = b.getAttribute("data-v") === sel.value;
      b.classList.toggle("on", on);
      b.setAttribute("aria-checked", on ? "true" : "false");
    });
  }

  function valorRango(a, b) {
    var x = $(a).value, y = $(b).value;
    return x !== "" || y !== "";
  }

  function sync() {
    var chips = [];
    var activos = 0;

    // Búsqueda (también en el campo del celular)
    var q = $("f-search").value;
    var m = $("m-search");
    if (m && document.activeElement !== m && m.value !== q) m.value = q;
    if (q.trim() !== "") {
      activos++;
      chips.push({ t: "“" + q.trim() + "”", quitar: function () { $("f-search").value = ""; disparar($("f-search"), "input"); } });
    }

    // Venta / Arriendo
    var srv = $("f-servicio");
    Array.prototype.forEach.call($("fl-servicio").children, function (b) {
      var on = b.getAttribute("data-v") === srv.value;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (srv.value !== "") {
      activos++;
      chips.push({ t: srv.value === "venta" ? "Venta" : "Arriendo", quitar: function () { srv.value = ""; disparar(srv, "change"); } });
    }

    // Listas de opciones
    document.querySelectorAll(".fl-sec[data-sel]").forEach(function (sec) {
      var sel = $(sec.getAttribute("data-sel"));
      sec.hidden = !!sel.hidden;
      if (sel.hidden) return;
      dibujarOpciones(sec, sel);
      var activo = sel.value !== "";
      sec.querySelector(".fl-n").textContent = activo ? "1" : "0";
      sec.classList.toggle("tiene", activo);
      if (activo) {
        activos++;
        var texto = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].textContent : sel.value;
        chips.push({ t: texto, quitar: function () { sel.value = ""; disparar(sel, "change"); } });
      }
    });

    // Rangos de precio y piso
    [["precio", "f-precio-min", "f-precio-max", function (a, b) { return "$" + (a || "0") + "M – " + (b ? "$" + b + "M" : "sin tope"); }],
     ["piso", "f-piso-min", "f-piso-max", function (a, b) { return "Piso " + (a || "0") + " – " + (b || "sin tope"); }]].forEach(function (r) {
      var sec = document.querySelector('.fl-sec[data-rango="' + r[0] + '"]');
      var activo = valorRango(r[1], r[2]);
      sec.querySelector(".fl-n").textContent = activo ? "1" : "0";
      sec.classList.toggle("tiene", activo);
      if (activo) {
        activos++;
        chips.push({ t: r[3]($(r[1]).value, $(r[2]).value), quitar: function () {
          $(r[1]).value = ""; $(r[2]).value = ""; disparar($(r[1]), "input"); disparar($(r[2]), "input");
        } });
      }
    });

    // Chips activos
    var cc = $("chips-activos");
    cc.innerHTML = "";
    chips.forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "chip-activo"; b.setAttribute("aria-label", "Quitar filtro " + c.t);
      b.innerHTML = esc(c.t) + " <span aria-hidden=\"true\">✕</span>";
      b.addEventListener("click", c.quitar);
      cc.appendChild(b);
    });
    if (chips.length > 1) {
      var t = document.createElement("button");
      t.type = "button"; t.className = "chip-limpiar"; t.textContent = "Limpiar todo";
      t.addEventListener("click", function () { $("btn-reset").click(); });
      cc.appendChild(t);
    }
    cc.hidden = chips.length === 0;

    // Contador en el botón del celular y botón de limpiar
    var n = $("btn-filtros-n");
    n.textContent = activos; n.hidden = activos === 0;
    $("btn-reset").hidden = activos === 0;
    actualizarAplicar();
  }

  function actualizarAplicar() {
    var txt = ($("filters-count").textContent || "").trim();
    var num = txt.split(" ")[0];
    $("fl-aplicar").textContent = /^\d+$/.test(num) ? "Ver " + num + (num === "1" ? " inmueble" : " inmuebles") : "Ver inmuebles";
  }

  function abrir() {
    document.body.classList.add("filtros-abiertos", "no-scroll");
    $("filtros-shade").hidden = false;
  }
  function cerrar() {
    document.body.classList.remove("filtros-abiertos", "no-scroll");
    $("filtros-shade").hidden = true;
  }

  function iniciar() {
    $("filters").addEventListener("click", function (e) {
      var head = e.target.closest(".fl-head");
      if (head) {
        var sec = head.parentNode;
        var abierta = !sec.classList.contains("open");
        sec.classList.toggle("open", abierta);
        head.setAttribute("aria-expanded", abierta ? "true" : "false");
        return;
      }
      var opt = e.target.closest(".fl-opt");
      if (opt) {
        var sel = $(opt.closest(".fl-sec").getAttribute("data-sel"));
        sel.value = opt.getAttribute("data-v");
        disparar(sel, "change");
        return;
      }
      var seg = e.target.closest("#fl-servicio button");
      if (seg) { $("f-servicio").value = seg.getAttribute("data-v"); disparar($("f-servicio"), "change"); }
    });

    $("m-search").addEventListener("input", function (e) { $("f-search").value = e.target.value; disparar($("f-search"), "input"); });
    $("btn-filtros").addEventListener("click", abrir);
    $("fl-cerrar").addEventListener("click", cerrar);
    $("fl-aplicar").addEventListener("click", cerrar);
    $("filtros-shade").addEventListener("click", cerrar);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && document.body.classList.contains("filtros-abiertos")) cerrar(); });
    movil.addEventListener ? movil.addEventListener("change", function () { if (!movil.matches) cerrar(); }) : null;

    new MutationObserver(actualizarAplicar).observe($("filters-count"), { childList: true, characterData: true, subtree: true });
    sync();
  }

  window.filtrosUI = { sync: sync, abrir: abrir, cerrar: cerrar };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
