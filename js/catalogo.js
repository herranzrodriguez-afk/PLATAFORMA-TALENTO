// Catálogo de respaldo de tres niveles: familia > puesto > especialidad.
// Los ids de especialidad y de puesto sin especialidad son los de subcategorias.
// Si Supabase todavía no tiene la tabla puestos, la web usa esta lista.
var CATALOGO_RESPALDO = [
  { id: "hosteleria", nombre: "Hostelería y restauración", icono: "🍽️", puestos: [
    { id: "camarero", nombre: "Camarero/a", icono: "🧑‍🍽️", alias: "camarero camarera", especialidades: [
      { id: "camarero_sala", nombre: "de sala", alias: "camarero de sala", requisitos: ["manipulador_alimentos"] },
      { id: "camarero_barra", nombre: "de barra", alias: "camarero de barra", requisitos: ["manipulador_alimentos"] },
      { id: "camarero_banquetes", nombre: "de banquetes", alias: "camarero de banquetes", requisitos: ["manipulador_alimentos"] },
      { id: "camarero_eventos", nombre: "de eventos", alias: "camarero de eventos", requisitos: ["manipulador_alimentos"] }
    ]},
    { id: "barman", nombre: "Barman", icono: "🍸", alias: "barman coctelero", especialidades: [
      { id: "barman_cocteleria", nombre: "de coctelería", alias: "barman cocteleria", requisitos: ["manipulador_alimentos"] },
      { id: "barman_discoteca", nombre: "de discoteca", alias: "barman de discoteca", requisitos: ["manipulador_alimentos"] },
      { id: "barman_eventos", nombre: "de eventos", alias: "barman de eventos", requisitos: ["manipulador_alimentos"] }
    ]},
    { id: "cocinero", nombre: "Cocinero/a", icono: "👨‍🍳", alias: "cocinero cocinera", especialidades: [
      { id: "cocinero_mediterranea", nombre: "cocina mediterránea", alias: "cocinero mediterraneo", requisitos: ["manipulador_alimentos"] },
      { id: "cocinero_italiano", nombre: "italiana", alias: "cocinero italiano", requisitos: ["manipulador_alimentos"] },
      { id: "cocinero_asiatica", nombre: "asiática", alias: "cocinero asiatico", requisitos: ["manipulador_alimentos"] },
      { id: "cocinero_colectividades", nombre: "de colectividades", alias: "cocinero de colectividades", requisitos: ["manipulador_alimentos"] }
    ]},
    { id: "ayudante_de_cocina", nombre: "Ayudante de cocina", icono: "🔪", alias: "", especialidades: [], requisitos: ["manipulador_alimentos"] },
    { id: "jefe_sala", nombre: "Jefe de sala", icono: "🎩", alias: "maitre jefe de sala", especialidades: [], requisitos: ["manipulador_alimentos"] },
    { id: "sumiller", nombre: "Sumiller", icono: "🍷", alias: "", especialidades: [], requisitos: ["manipulador_alimentos"] }
  ]},
  { id: "promocion", nombre: "Promoción y trade marketing", icono: "📣", puestos: [
    { id: "promotor", nombre: "Promotor/a", icono: "📣", alias: "promotor promotora", especialidades: [
      { id: "promotor_electronica", nombre: "electrónica", alias: "", requisitos: [] },
      { id: "promotor_telefonia", nombre: "telefonía", alias: "", requisitos: [] },
      { id: "promotor_alimentacion", nombre: "alimentación", alias: "", requisitos: [] },
      { id: "promotor_bebidas", nombre: "bebidas", alias: "", requisitos: ["manipulador_alimentos"] },
      { id: "promotor_cosmetica", nombre: "cosmética", alias: "", requisitos: [] },
      { id: "promotor_automocion", nombre: "automoción", alias: "", requisitos: [] }
    ]},
    { id: "demostrador", nombre: "Demostrador/a", icono: "🖥️", alias: "demostrador demostradora", especialidades: [
      { id: "demostrador_degustaciones", nombre: "degustaciones", alias: "", requisitos: ["manipulador_alimentos"] },
      { id: "demostrador_tecnologico", nombre: "producto tecnológico", alias: "", requisitos: [] },
      { id: "demostrador_electrodomesticos", nombre: "electrodomésticos", alias: "", requisitos: [] }
    ]},
    { id: "merchandiser", nombre: "Merchandiser", icono: "🛒", alias: "", especialidades: [], requisitos: [] },
    { id: "reponedor", nombre: "Reponedor/a", icono: "📥", alias: "reponedor reponedora", especialidades: [], requisitos: [] },
    { id: "gestor_punto_venta", nombre: "GPV - gestor de punto de venta", icono: "📍", alias: "gpv gestor punto de venta", especialidades: [], requisitos: [] }
  ]},
  { id: "eventos", nombre: "Eventos y protocolo", icono: "🎪", puestos: [
    { id: "azafata", nombre: "Azafata/o", icono: "🎗️", alias: "azafata azafato", especialidades: [
      { id: "azafata_congresos", nombre: "congresos", alias: "", requisitos: [] },
      { id: "azafata_ferias", nombre: "ferias", alias: "", requisitos: [] },
      { id: "azafata_protocolo", nombre: "protocolo", alias: "", requisitos: [] },
      { id: "azafata_deportivos", nombre: "eventos deportivos", alias: "", requisitos: [] }
    ]},
    { id: "auxiliar_eventos", nombre: "Auxiliar de eventos", icono: "🎫", alias: "", especialidades: [], requisitos: [] },
    { id: "control_accesos", nombre: "Control de accesos", icono: "🛂", alias: "", especialidades: [], requisitos: [] },
    { id: "guardarropa", nombre: "Guardarropa", icono: "🧥", alias: "", especialidades: [], requisitos: [] },
    { id: "montaje_desmontaje", nombre: "Montaje y desmontaje", icono: "🔧", alias: "", especialidades: [], requisitos: [] }
  ]},
  { id: "retail", nombre: "Retail y atención al cliente", icono: "🛍️", puestos: [
    { id: "dependiente", nombre: "Dependiente/a", icono: "🛍️", alias: "dependiente dependienta", especialidades: [
      { id: "dependiente_moda", nombre: "moda", alias: "", requisitos: [] },
      { id: "dependiente_gran_superficie", nombre: "gran superficie", alias: "", requisitos: [] },
      { id: "dependiente_electronica", nombre: "electrónica", alias: "", requisitos: [] }
    ]},
    { id: "cajero", nombre: "Cajero/a", icono: "💳", alias: "cajero cajera", especialidades: [], requisitos: [] },
    { id: "atencion_cliente", nombre: "Atención al cliente", icono: "🎧", alias: "", especialidades: [], requisitos: [] },
    { id: "inventarios", nombre: "Inventarios", icono: "📋", alias: "", especialidades: [], requisitos: [] }
  ]},
  { id: "logistica", nombre: "Logística y almacén", icono: "📦", puestos: [
    { id: "mozo_almacen", nombre: "Mozo de almacén", icono: "📦", alias: "", especialidades: [], requisitos: [] },
    { id: "carretillero", nombre: "Carretillero/a", icono: "🚜", alias: "carretillero carretillera", especialidades: [], requisitos: ["carne_carretillero"] },
    { id: "preparador_pedidos", nombre: "Preparador/a de pedidos (picking)", icono: "📝", alias: "picking preparador", especialidades: [], requisitos: [] },
    { id: "repartidor", nombre: "Repartidor/a", icono: "🛵", alias: "repartidor repartidora", especialidades: [], requisitos: [] },
    { id: "conductor", nombre: "Conductor/a", icono: "🚚", alias: "conductor conductora", especialidades: [
      { id: "conductor_furgoneta", nombre: "furgoneta", alias: "conductor de furgoneta", requisitos: [] },
      { id: "conductor_c", nombre: "camión con carné C", alias: "carne c camion", requisitos: ["carne_c"] }
    ]}
  ]},
  { id: "limpieza_mant", nombre: "Limpieza y mantenimiento", icono: "🧹", puestos: [
    { id: "limpieza", nombre: "Limpieza", icono: "🧹", alias: "limpieza limpiador", especialidades: [
      { id: "limpieza_oficinas", nombre: "oficinas", alias: "limpieza de oficinas", requisitos: [] },
      { id: "limpieza_hoteles", nombre: "hoteles", alias: "limpieza de hoteles", requisitos: [] },
      { id: "limpieza_fin_obra", nombre: "fin de obra", alias: "limpieza de fin de obra", requisitos: [] },
      { id: "limpieza_eventos", nombre: "eventos", alias: "limpieza de eventos", requisitos: [] }
    ]},
    { id: "mantenimiento", nombre: "Mantenimiento", icono: "🛠️", alias: "", especialidades: [
      { id: "mantenimiento_general", nombre: "general", alias: "mantenimiento general", requisitos: [] },
      { id: "electricista", nombre: "electricista", alias: "", requisitos: [] },
      { id: "fontanero", nombre: "fontanero", alias: "", requisitos: [] },
      { id: "jardinero", nombre: "jardinero", alias: "", requisitos: [] }
    ]}
  ]},
  { id: "recepcion_admin", nombre: "Recepción y administración", icono: "🛎️", puestos: [
    { id: "recepcionista", nombre: "Recepcionista", icono: "🛎️", alias: "", especialidades: [
      { id: "recepcionista_hotel", nombre: "hotel", alias: "recepcionista de hotel", requisitos: [] },
      { id: "recepcionista_oficina", nombre: "oficina", alias: "recepcionista de oficina", requisitos: [] },
      { id: "recepcionista_eventos", nombre: "eventos", alias: "recepcionista de eventos", requisitos: [] }
    ]},
    { id: "teleoperador", nombre: "Teleoperador/a", icono: "📞", alias: "teleoperador teleoperadora", especialidades: [], requisitos: [] },
    { id: "administrativo", nombre: "Administrativo/a", icono: "🗂️", alias: "administrativo administrativa", especialidades: [], requisitos: [] },
    { id: "grabador_datos", nombre: "Grabador/a de datos", icono: "⌨️", alias: "grabador grabadora de datos", especialidades: [], requisitos: [] }
  ]},
  { id: "seguridad", nombre: "Seguridad y servicios auxiliares", icono: "🛡️", puestos: [
    { id: "auxiliar_servicios", nombre: "Auxiliar de servicios", icono: "🧰", alias: "", especialidades: [], requisitos: [] },
    { id: "conserje", nombre: "Conserje", icono: "🔑", alias: "", especialidades: [], requisitos: [] },
    { id: "vigilante_seguridad", nombre: "Vigilante de seguridad (requiere TIP)", icono: "🛡️", alias: "vigilante tip", especialidades: [], requisitos: ["tip"] }
  ]},
  { id: "industria", nombre: "Industria y producción", icono: "🏭", puestos: [
    { id: "operario_produccion", nombre: "Operario/a de producción", icono: "🏭", alias: "operario operaria de produccion", especialidades: [], requisitos: [] },
    { id: "envasado_etiquetado", nombre: "Envasado y etiquetado", icono: "🏷️", alias: "", especialidades: [], requisitos: [] },
    { id: "control_calidad", nombre: "Control de calidad", icono: "✅", alias: "", especialidades: [], requisitos: [] }
  ]}
];

var REQUISITOS_RESPALDO = [
  { id: "manipulador_alimentos", nombre: "Carné de manipulador de alimentos" },
  { id: "tip", nombre: "Tarjeta de identificación profesional (TIP)" },
  { id: "carne_c", nombre: "Carné de conducir C" },
  { id: "carne_carretillero", nombre: "Carné de carretillero" },
];

var ET_EXPERIENCIA = [
  { id: "menos_1", nombre: "Menos de 1 año" },
  { id: "de_1_a_3", nombre: "De 1 a 3 años" },
  { id: "mas_3", nombre: "Más de 3 años" }
];

var OFICIOS_RETIRADOS = { friegaplatos: true, camarera_pisos: true };

function normalizarTexto(valor) {
  return String(valor == null ? "" : valor)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function nombreExperiencia(id) {
  for (var i = 0; i < ET_EXPERIENCIA.length; i++) {
    if (ET_EXPERIENCIA[i].id === id) return ET_EXPERIENCIA[i].nombre;
  }
  return "";
}

function experienciaCubre(declarada, minima) {
  var orden = { menos_1: 1, de_1_a_3: 2, mas_3: 3 };
  if (!minima) return true;
  return (orden[declarada] || 0) >= (orden[minima] || 0);
}

function copiarHojaCatalogo(hoja) {
  return {
    id: hoja.id,
    nombre: hoja.nombre,
    alias: hoja.alias || "",
    requisitos: (hoja.requisitos || []).slice()
  };
}

function hojasDePuesto(puesto) {
  var hojas = [];
  if ((puesto.especialidades || []).length) {
    (puesto.especialidades || []).forEach(function (esp) {
      if (!OFICIOS_RETIRADOS[esp.id]) hojas.push(copiarHojaCatalogo(esp));
    });
    return hojas;
  }
  if (puesto.id && !OFICIOS_RETIRADOS[puesto.id]) {
    hojas.push({
      id: puesto.id,
      nombre: puesto.nombre,
      alias: puesto.alias || "",
      requisitos: (puesto.requisitos || []).slice()
    });
  }
  return hojas;
}

function normalizarCatalogo(lista) {
  return (lista || []).map(function (cat) {
    var puestos = (cat.puestos || []).map(function (puesto) {
      var especialidades = (puesto.especialidades || []).filter(function (esp) {
        return esp && esp.id && !OFICIOS_RETIRADOS[esp.id];
      }).map(copiarHojaCatalogo);
      return {
        id: puesto.id,
        nombre: puesto.nombre,
        icono: puesto.icono || "•",
        alias: puesto.alias || "",
        especialidades: especialidades,
        requisitos: (puesto.requisitos || []).slice()
      };
    }).filter(function (puesto) {
      return puesto.id && !OFICIOS_RETIRADOS[puesto.id];
    });
    if (!puestos.length && (cat.subcategorias || []).length) {
      puestos = (cat.subcategorias || []).filter(function (sub) {
        return sub && sub.id && !OFICIOS_RETIRADOS[sub.id];
      }).map(function (sub) {
        return {
          id: sub.id,
          nombre: sub.nombre,
          icono: "•",
          alias: sub.alias || "",
          especialidades: [],
          requisitos: (sub.requisitos || []).slice()
        };
      });
    }
    var subcategorias = [];
    puestos.forEach(function (puesto) {
      hojasDePuesto(puesto).forEach(function (hoja) { subcategorias.push(hoja); });
    });
    return {
      id: cat.id,
      nombre: cat.nombre,
      icono: cat.icono || "",
      puestos: puestos,
      subcategorias: subcategorias
    };
  }).filter(function (cat) { return cat.id && (cat.puestos || []).length; });
}

function catalogoTieneNivelPuesto(lista) {
  return (lista || []).some(function (cat) {
    return (cat.puestos || []).some(function (puesto) {
      return (puesto.especialidades || []).length > 0;
    });
  });
}

function fichaOficio(id) {
  var hallada = null;
  (typeof catalogo !== "undefined" ? catalogo : CATALOGO_RESPALDO).some(function (cat) {
    return (cat.puestos || []).some(function (puesto) {
      if (!(puesto.especialidades || []).length && puesto.id === id) {
        hallada = { categoria: cat, puesto: puesto, especialidad: null, hojaId: puesto.id };
        return true;
      }
      return (puesto.especialidades || []).some(function (esp) {
        if (esp.id !== id) return false;
        hallada = { categoria: cat, puesto: puesto, especialidad: esp, hojaId: esp.id };
        return true;
      });
    });
  });
  return hallada;
}

function nombreVisibleOficio(id) {
  var ficha = fichaOficio(id);
  if (!ficha) return id || "";
  if (ficha.especialidad) return ficha.puesto.nombre + " · " + ficha.especialidad.nombre;
  return ficha.puesto.nombre;
}

function buscarEnCatalogo(consulta) {
  var q = normalizarTexto(consulta).trim();
  var tokens = q.split(/\s+/).filter(Boolean);
  var salida = [];
  if (!tokens.length) return salida;
  var fuente = (typeof catalogo !== "undefined" && catalogo && catalogo.length) ? catalogo : CATALOGO_RESPALDO;
  (fuente || []).forEach(function (cat) {
    var textoCat = normalizarTexto(cat.nombre + " " + cat.id);
    if (tokens.every(function (t) { return textoCat.indexOf(t) !== -1; })) {
      salida.push({ tipo: "categoria", id: cat.id, nombre: cat.nombre, categoria: cat.nombre });
    }
    (cat.puestos || []).forEach(function (puesto) {
      var textoPuesto = normalizarTexto([puesto.nombre, puesto.alias, puesto.id, cat.nombre].join(" "));
      if (tokens.every(function (t) { return textoPuesto.indexOf(t) !== -1; })) {
        salida.push({
          tipo: "puesto",
          id: puesto.id,
          nombre: puesto.nombre,
          categoriaId: cat.id,
          categoria: cat.nombre,
          icono: puesto.icono || ""
        });
      }
      (puesto.especialidades || []).forEach(function (esp) {
        var texto = normalizarTexto([esp.nombre, esp.alias, esp.id, puesto.nombre, puesto.alias, cat.nombre].join(" "));
        if (tokens.every(function (t) { return texto.indexOf(t) !== -1; })) {
          salida.push({
            tipo: "subcategoria",
            id: esp.id,
            nombre: puesto.nombre + " · " + esp.nombre,
            categoriaId: cat.id,
            categoria: cat.nombre,
            puestoId: puesto.id
          });
        }
      });
    });
  });
  return salida.slice(0, 12);
}

function svgCatalogo(cuerpo) {
  return '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">' + cuerpo + "</svg>";
}

var ICONOS_CATALOGO = {
  hosteleria: svgCatalogo('<circle cx="24" cy="24" r="16" fill="#eef2ff" stroke="#6366f1" stroke-width="2.4"/><path d="M18 14v20M18 14c0 6 6 6 6 0M30 14v20" fill="none" stroke="#4338ca" stroke-width="2.4" stroke-linecap="round"/>'),
  promocion: svgCatalogo('<path d="M10 28l22-10v20L10 28z" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.2" stroke-linejoin="round"/><path d="M32 20h6v8h-6" fill="#38bdf8"/><circle cx="16" cy="34" r="3" fill="#6366f1"/>'),
  eventos: svgCatalogo('<path d="M8 34V20l16-8 16 8v14" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M8 20h32" stroke="#38bdf8" stroke-width="2.2"/><circle cx="24" cy="28" r="3" fill="#6366f1"/>'),
  retail: svgCatalogo('<path d="M14 18h20l-2 18H16L14 18z" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M18 18c0-5 12-5 12 0" fill="none" stroke="#4338ca" stroke-width="2.2"/>'),
  logistica: svgCatalogo('<path d="M8 18h22v16H8z" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.2"/><path d="M30 24h8l4 6v4h-12" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><circle cx="16" cy="36" r="3" fill="#4338ca"/><circle cx="34" cy="36" r="3" fill="#4338ca"/>'),
  limpieza_mant: svgCatalogo('<path d="M16 34l8-20 4 2-8 20z" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/><path d="M14 36h16" stroke="#6366f1" stroke-width="2.4" stroke-linecap="round"/><path d="M30 16l6 4" stroke="#38bdf8" stroke-width="2.4" stroke-linecap="round"/>'),
  recepcion_admin: svgCatalogo('<rect x="10" y="14" width="28" height="20" rx="3" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M10 22h28" stroke="#38bdf8" stroke-width="2.2"/><circle cx="24" cy="28" r="2.5" fill="#4338ca"/>'),
  seguridad: svgCatalogo('<path d="M24 8l14 6v10c0 9-6 14-14 16-8-2-14-7-14-16V14z" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M18 24l4 4 8-8" fill="none" stroke="#4338ca" stroke-width="2.4" stroke-linecap="round"/>'),
  industria: svgCatalogo('<path d="M8 36V20l8 6V20l8 6V16h16v20z" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2" stroke-linejoin="round"/><path d="M32 16v-4h4v4" stroke="#38bdf8" stroke-width="2.2"/>'),
  camarero: svgCatalogo('<circle cx="20" cy="12" r="5.5" fill="#6366f1"/><path d="M10 38c1.2-9 5.5-13 10-13s8.8 4 10 13" fill="#c7d2fe" stroke="#4338ca" stroke-width="2"/><rect x="28" y="20" width="14" height="3.2" rx="1.2" fill="#0f172a"/><path d="M31 20c0-4 8-4 8 0" fill="none" stroke="#38bdf8" stroke-width="2"/><rect x="34" y="14" width="2.2" height="6" rx="1" fill="#38bdf8"/>'),
  barman: svgCatalogo('<path d="M16 12h16l-3 12H19L16 12z" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.2"/><path d="M24 24v10M18 36h12" stroke="#6366f1" stroke-width="2.4" stroke-linecap="round"/><circle cx="30" cy="16" r="2" fill="#38bdf8"/>'),
  cocinero: svgCatalogo('<path d="M14 22c0-8 20-8 20 0v4H14v-4z" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M12 28h24v4H12z" fill="#c7d2fe"/><path d="M18 36h12" stroke="#4338ca" stroke-width="2.4" stroke-linecap="round"/>'),
  ayudante_de_cocina: svgCatalogo('<path d="M14 30l16-16 4 4-16 16H14v-4z" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.2" stroke-linejoin="round"/><path d="M28 16l4 4" stroke="#6366f1" stroke-width="2.2"/>'),
  jefe_sala: svgCatalogo('<rect x="12" y="18" width="24" height="16" rx="2" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M18 18v-3h12v3" fill="none" stroke="#4338ca" stroke-width="2.2"/><circle cx="24" cy="26" r="2.5" fill="#38bdf8"/>'),
  sumiller: svgCatalogo('<path d="M20 10h8v8c0 5-2 7-4 8-2-1-4-3-4-8v-8z" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M24 26v8M18 36h12" stroke="#4338ca" stroke-width="2.4" stroke-linecap="round"/>'),
  promotor: svgCatalogo('<circle cx="18" cy="16" r="5" fill="#c7d2fe"/><path d="M10 36c1-7 5-10 8-10s7 3 8 10" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M28 18h10v8H28z" fill="#38bdf8"/>'),
  demostrador: svgCatalogo('<rect x="10" y="12" width="28" height="18" rx="2" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.2"/><path d="M18 36h12M24 30v6" stroke="#6366f1" stroke-width="2.2" stroke-linecap="round"/>'),
  merchandiser: svgCatalogo('<path d="M12 16h24l-2 6H14l-2-6z" fill="#38bdf8"/><path d="M14 22h20v14H14z" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M20 28h8" stroke="#4338ca" stroke-width="2.2"/>'),
  reponedor: svgCatalogo('<path d="M10 30h28v6H10z" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/><path d="M14 30V16h8v14M26 30V20h8v10" fill="#eef2ff" stroke="#6366f1" stroke-width="2"/>'),
  gestor_punto_venta: svgCatalogo('<path d="M24 8c6 0 10 4 10 10 0 8-10 18-10 18S14 26 14 18c0-6 4-10 10-10z" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><circle cx="24" cy="18" r="3.5" fill="#38bdf8"/>'),
  azafata: svgCatalogo('<circle cx="24" cy="14" r="5" fill="#c7d2fe"/><path d="M15 36c1-8 5-12 9-12s8 4 9 12" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M30 20l6 2-6 2" fill="#38bdf8"/>'),
  auxiliar_eventos: svgCatalogo('<rect x="12" y="14" width="24" height="20" rx="3" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M18 22h12M18 28h8" stroke="#4338ca" stroke-width="2.2" stroke-linecap="round"/>'),
  control_accesos: svgCatalogo('<rect x="14" y="10" width="20" height="28" rx="3" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><circle cx="24" cy="22" r="3" fill="#38bdf8"/><path d="M20 32h8" stroke="#4338ca" stroke-width="2.2" stroke-linecap="round"/>'),
  guardarropa: svgCatalogo('<path d="M16 14h16l4 8v14H12V22l4-8z" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M24 14v22" stroke="#38bdf8" stroke-width="2.2"/>'),
  montaje_desmontaje: svgCatalogo('<path d="M14 30l8-8 4 4 8-10" fill="none" stroke="#6366f1" stroke-width="2.4" stroke-linecap="round"/><rect x="12" y="32" width="24" height="4" rx="1" fill="#38bdf8"/>'),
  dependiente: svgCatalogo('<path d="M16 14h16v6l-3 16H19L16 20v-6z" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M20 14c0-3 8-3 8 0" fill="none" stroke="#4338ca" stroke-width="2.2"/>'),
  cajero: svgCatalogo('<rect x="10" y="16" width="28" height="18" rx="3" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M10 22h28" stroke="#38bdf8" stroke-width="2.2"/><rect x="16" y="26" width="8" height="4" rx="1" fill="#4338ca"/>'),
  atencion_cliente: svgCatalogo('<path d="M14 22a10 10 0 0120 0v6a4 4 0 01-4 4h-2" fill="none" stroke="#6366f1" stroke-width="2.4"/><rect x="12" y="22" width="6" height="10" rx="2" fill="#38bdf8"/><rect x="30" y="22" width="6" height="10" rx="2" fill="#38bdf8"/>'),
  inventarios: svgCatalogo('<rect x="12" y="10" width="24" height="28" rx="2" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M18 18h12M18 24h12M18 30h8" stroke="#4338ca" stroke-width="2.2" stroke-linecap="round"/>'),
  mozo_almacen: svgCatalogo('<path d="M10 20h20v16H10z" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.2"/><path d="M30 26h8v10h-8" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M16 20v-4h8v4" stroke="#38bdf8" stroke-width="2.2"/>'),
  carretillero: svgCatalogo('<path d="M10 30h16l4-10h6" fill="none" stroke="#6366f1" stroke-width="2.4" stroke-linecap="round"/><path d="M14 22h10v8H14z" fill="#38bdf8"/><circle cx="16" cy="34" r="3" fill="#4338ca"/><circle cx="28" cy="34" r="3" fill="#4338ca"/>'),
  preparador_pedidos: svgCatalogo('<rect x="12" y="10" width="24" height="28" rx="2" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M18 18h12M18 24h12M18 30h7" stroke="#4338ca" stroke-width="2.2" stroke-linecap="round"/><path d="M28 30l3 3 5-6" fill="none" stroke="#38bdf8" stroke-width="2.2"/>'),
  repartidor: svgCatalogo('<circle cx="16" cy="32" r="4" fill="none" stroke="#6366f1" stroke-width="2.2"/><circle cx="34" cy="32" r="4" fill="none" stroke="#6366f1" stroke-width="2.2"/><path d="M16 32h8l4-10h6l4 10" fill="none" stroke="#0284c7" stroke-width="2.2"/><path d="M22 18h8" stroke="#38bdf8" stroke-width="2.2"/>'),
  conductor: svgCatalogo('<path d="M8 28h32v6H8z" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M12 28l4-8h16l4 8" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.2"/><circle cx="16" cy="36" r="3" fill="#4338ca"/><circle cx="32" cy="36" r="3" fill="#4338ca"/>'),
  limpieza: svgCatalogo('<path d="M18 12h6l2 8h10l-2 16H16L18 12z" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.2"/><path d="M16 28h18" stroke="#38bdf8" stroke-width="2.2"/>'),
  mantenimiento: svgCatalogo('<path d="M18 30l12-12 4 4-12 12H18v-4z" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><circle cx="32" cy="16" r="4" fill="none" stroke="#38bdf8" stroke-width="2.2"/>'),
  recepcionista: svgCatalogo('<circle cx="24" cy="15" r="5" fill="#c7d2fe"/><path d="M14 36c1-8 6-12 10-12s9 4 10 12" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M16 28h16" stroke="#38bdf8" stroke-width="2.2"/>'),
  teleoperador: svgCatalogo('<path d="M16 14h6l2 6-3 2a14 14 0 006 6l2-3 6 2v6c-10 1-20-9-19-19z" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2" stroke-linejoin="round"/>'),
  administrativo: svgCatalogo('<path d="M14 12h14l6 6v18H14z" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M28 12v6h6" fill="none" stroke="#38bdf8" stroke-width="2.2"/><path d="M18 24h12M18 30h8" stroke="#4338ca" stroke-width="2.2"/>'),
  grabador_datos: svgCatalogo('<rect x="8" y="16" width="32" height="18" rx="3" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M14 22h4M22 22h4M30 22h4M14 28h20" stroke="#4338ca" stroke-width="2.2" stroke-linecap="round"/>'),
  auxiliar_servicios: svgCatalogo('<rect x="12" y="18" width="24" height="16" rx="2" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M18 18v-4h12v4" fill="none" stroke="#4338ca" stroke-width="2.2"/><path d="M20 26h8" stroke="#38bdf8" stroke-width="2.2"/>'),
  conserje: svgCatalogo('<circle cx="20" cy="20" r="6" fill="none" stroke="#6366f1" stroke-width="2.4"/><path d="M24 24l10 10" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round"/><circle cx="20" cy="20" r="2" fill="#4338ca"/>'),
  vigilante_seguridad: svgCatalogo('<path d="M24 8l13 5v9c0 8-5 13-13 16-8-3-13-8-13-16v-9z" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><circle cx="24" cy="22" r="4" fill="#38bdf8"/>'),
  operario_produccion: svgCatalogo('<circle cx="24" cy="24" r="8" fill="none" stroke="#6366f1" stroke-width="2.4"/><circle cx="24" cy="24" r="3" fill="#38bdf8"/><path d="M24 10v4M24 34v4M10 24h4M34 24h4" stroke="#4338ca" stroke-width="2.4" stroke-linecap="round"/>'),
  envasado_etiquetado: svgCatalogo('<path d="M12 18h24v18H12z" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M12 18l12-6 12 6" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.2"/><path d="M18 26h12" stroke="#38bdf8" stroke-width="2.2"/>'),
  control_calidad: svgCatalogo('<circle cx="22" cy="22" r="10" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/><path d="M18 22l3 3 6-7" fill="none" stroke="#4338ca" stroke-width="2.4" stroke-linecap="round"/><path d="M30 30l8 8" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round"/>')
};

function iconoCatalogoSvg(id) {
  return ICONOS_CATALOGO[id] || svgCatalogo('<circle cx="24" cy="24" r="12" fill="#eef2ff" stroke="#6366f1" stroke-width="2.2"/>');
}

function requisitoPorId(id) {
  var lista = (typeof requisitosCatalogo !== "undefined" && requisitosCatalogo.length) ? requisitosCatalogo : REQUISITOS_RESPALDO;
  for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i];
  return { id: id, nombre: id };
}

CATALOGO_RESPALDO = normalizarCatalogo(CATALOGO_RESPALDO);
