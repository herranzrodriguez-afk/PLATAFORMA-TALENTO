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

function requisitoPorId(id) {
  var lista = (typeof requisitosCatalogo !== "undefined" && requisitosCatalogo.length) ? requisitosCatalogo : REQUISITOS_RESPALDO;
  for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i];
  return { id: id, nombre: id };
}

CATALOGO_RESPALDO = normalizarCatalogo(CATALOGO_RESPALDO);
