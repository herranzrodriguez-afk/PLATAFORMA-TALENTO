// Catálogo de respaldo, igual que la migración 20261130170000.
// Si Supabase responde, se sustituye por las tablas (editables por el administrador).
var CATALOGO_RESPALDO = [
  { id: "hosteleria", nombre: "Hostelería y restauración", icono: "🍽️", subcategorias: [
    { id: "camarero_sala", nombre: "Camarero de sala", alias: "", requisitos: ["manipulador_alimentos"] },
    { id: "camarero_barra", nombre: "Camarero de barra", alias: "", requisitos: ["manipulador_alimentos"] },
    { id: "camarero_banquetes", nombre: "Camarero de banquetes", alias: "", requisitos: ["manipulador_alimentos"] },
    { id: "camarero_eventos", nombre: "Camarero de eventos", alias: "", requisitos: ["manipulador_alimentos"] },
    { id: "barman_cocteleria", nombre: "Barman de coctelería", alias: "barman cocteleria", requisitos: ["manipulador_alimentos"] },
    { id: "barman_discoteca", nombre: "Barman de discoteca", alias: "", requisitos: ["manipulador_alimentos"] },
    { id: "barman_eventos", nombre: "Barman de eventos", alias: "", requisitos: ["manipulador_alimentos"] },
    { id: "cocinero_mediterranea", nombre: "Cocinero de cocina mediterránea", alias: "cocinero mediterraneo", requisitos: ["manipulador_alimentos"] },
    { id: "cocinero_italiano", nombre: "Cocinero de cocina italiana", alias: "cocinero italiano", requisitos: ["manipulador_alimentos"] },
    { id: "cocinero_asiatica", nombre: "Cocinero de cocina asiática", alias: "cocinero asiatico", requisitos: ["manipulador_alimentos"] },
    { id: "cocinero_colectividades", nombre: "Cocinero de colectividades", alias: "", requisitos: ["manipulador_alimentos"] },
    { id: "ayudante_de_cocina", nombre: "Ayudante de cocina", alias: "", requisitos: ["manipulador_alimentos"] },
    { id: "friegaplatos", nombre: "Friegaplatos", alias: "", requisitos: ["manipulador_alimentos"] },
    { id: "sumiller", nombre: "Sumiller", alias: "", requisitos: ["manipulador_alimentos"] },
  ]},
  { id: "promocion", nombre: "Promoción y trade marketing", icono: "📣", subcategorias: [
    { id: "promotor_electronica", nombre: "Promotor de electrónica", alias: "", requisitos: [] },
    { id: "promotor_telefonia", nombre: "Promotor de telefonía", alias: "", requisitos: [] },
    { id: "promotor_alimentacion", nombre: "Promotor de alimentación", alias: "", requisitos: [] },
    { id: "promotor_bebidas", nombre: "Promotor de bebidas", alias: "", requisitos: ["manipulador_alimentos"] },
    { id: "promotor_cosmetica", nombre: "Promotor de cosmética", alias: "", requisitos: [] },
    { id: "promotor_automocion", nombre: "Promotor de automoción", alias: "", requisitos: [] },
    { id: "demostrador_degustaciones", nombre: "Demostrador de degustaciones", alias: "", requisitos: ["manipulador_alimentos"] },
    { id: "demostrador_tecnologico", nombre: "Demostrador de producto tecnológico", alias: "", requisitos: [] },
    { id: "demostrador_electrodomesticos", nombre: "Demostrador de electrodomésticos", alias: "", requisitos: [] },
    { id: "reponedor", nombre: "Reponedor", alias: "", requisitos: [] },
    { id: "merchandiser", nombre: "Merchandiser", alias: "", requisitos: [] },
    { id: "gestor_punto_venta", nombre: "Gestor de punto de venta", alias: "", requisitos: [] },
  ]},
  { id: "eventos", nombre: "Eventos y protocolo", icono: "🎪", subcategorias: [
    { id: "azafata_congresos", nombre: "Azafata/o de congresos", alias: "", requisitos: [] },
    { id: "azafata_ferias", nombre: "Azafata/o de ferias", alias: "", requisitos: [] },
    { id: "azafata_protocolo", nombre: "Azafata/o de protocolo", alias: "", requisitos: [] },
    { id: "azafata_deportivos", nombre: "Azafata/o de eventos deportivos", alias: "", requisitos: [] },
    { id: "auxiliar_eventos", nombre: "Auxiliar de eventos", alias: "", requisitos: [] },
    { id: "control_accesos", nombre: "Control de accesos", alias: "", requisitos: [] },
    { id: "guardarropa", nombre: "Guardarropa", alias: "", requisitos: [] },
    { id: "montaje_desmontaje", nombre: "Montaje y desmontaje", alias: "", requisitos: [] },
  ]},
  { id: "retail", nombre: "Retail y atención al cliente", icono: "🛍️", subcategorias: [
    { id: "dependiente_moda", nombre: "Dependiente de moda", alias: "", requisitos: [] },
    { id: "dependiente_gran_superficie", nombre: "Dependiente de gran superficie", alias: "", requisitos: [] },
    { id: "dependiente_electronica", nombre: "Dependiente de electrónica", alias: "", requisitos: [] },
    { id: "cajero", nombre: "Cajero", alias: "", requisitos: [] },
    { id: "atencion_cliente", nombre: "Atención al cliente", alias: "", requisitos: [] },
    { id: "inventarios", nombre: "Inventarios", alias: "", requisitos: [] },
  ]},
  { id: "logistica", nombre: "Logística y almacén", icono: "📦", subcategorias: [
    { id: "mozo_almacen", nombre: "Mozo de almacén", alias: "", requisitos: [] },
    { id: "carretillero", nombre: "Carretillero", alias: "", requisitos: ["carne_carretillero"] },
    { id: "preparador_pedidos", nombre: "Preparador de pedidos (picking)", alias: "picking preparador", requisitos: [] },
    { id: "repartidor", nombre: "Repartidor", alias: "", requisitos: [] },
    { id: "conductor_furgoneta", nombre: "Conductor de furgoneta", alias: "", requisitos: [] },
    { id: "conductor_c", nombre: "Conductor con carné C", alias: "carne c camion", requisitos: ["carne_c"] },
  ]},
  { id: "limpieza_mant", nombre: "Limpieza y mantenimiento", icono: "🧹", subcategorias: [
    { id: "limpieza_oficinas", nombre: "Limpieza de oficinas", alias: "", requisitos: [] },
    { id: "limpieza_hoteles", nombre: "Limpieza de hoteles", alias: "", requisitos: [] },
    { id: "limpieza_fin_obra", nombre: "Limpieza de fin de obra", alias: "", requisitos: [] },
    { id: "limpieza_eventos", nombre: "Limpieza de eventos", alias: "", requisitos: [] },
    { id: "camarera_pisos", nombre: "Camarera/o de pisos", alias: "", requisitos: [] },
    { id: "mantenimiento_general", nombre: "Mantenimiento general", alias: "", requisitos: [] },
    { id: "electricista", nombre: "Electricista", alias: "", requisitos: [] },
    { id: "fontanero", nombre: "Fontanero", alias: "", requisitos: [] },
    { id: "jardinero", nombre: "Jardinero", alias: "", requisitos: [] },
  ]},
  { id: "recepcion_admin", nombre: "Recepción y administración", icono: "🛎️", subcategorias: [
    { id: "recepcionista_hotel", nombre: "Recepcionista de hotel", alias: "", requisitos: [] },
    { id: "recepcionista_oficina", nombre: "Recepcionista de oficina", alias: "", requisitos: [] },
    { id: "recepcionista_eventos", nombre: "Recepcionista de eventos", alias: "", requisitos: [] },
    { id: "teleoperador", nombre: "Teleoperador", alias: "", requisitos: [] },
    { id: "administrativo", nombre: "Administrativo", alias: "", requisitos: [] },
    { id: "grabador_datos", nombre: "Grabador de datos", alias: "", requisitos: [] },
  ]},
  { id: "seguridad", nombre: "Seguridad y servicios auxiliares", icono: "🛡️", subcategorias: [
    { id: "auxiliar_servicios", nombre: "Auxiliar de servicios", alias: "", requisitos: [] },
    { id: "conserje", nombre: "Conserje", alias: "", requisitos: [] },
    { id: "vigilante_seguridad", nombre: "Vigilante de seguridad (requiere TIP)", alias: "vigilante tip", requisitos: ["tip"] },
  ]},
  { id: "industria", nombre: "Industria y producción", icono: "🏭", subcategorias: [
    { id: "operario_produccion", nombre: "Operario de producción", alias: "", requisitos: [] },
    { id: "envasado_etiquetado", nombre: "Envasado y etiquetado", alias: "", requisitos: [] },
    { id: "control_calidad", nombre: "Control de calidad", alias: "", requisitos: [] },
  ]},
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

function buscarEnCatalogo(consulta) {
  var q = normalizarTexto(consulta).trim();
  var tokens = q.split(/\s+/).filter(Boolean);
  var salida = [];
  if (!tokens.length) return salida;
  (catalogo || []).forEach(function (cat) {
    var textoCat = normalizarTexto(cat.nombre + " " + cat.id);
    if (tokens.every(function (t) { return textoCat.indexOf(t) !== -1; })) {
      salida.push({ tipo: "categoria", id: cat.id, nombre: cat.nombre, categoria: cat.nombre });
    }
    (cat.subcategorias || []).forEach(function (sub) {
      var texto = normalizarTexto([sub.nombre, sub.alias, sub.id, cat.nombre].join(" "));
      if (tokens.every(function (t) { return texto.indexOf(t) !== -1; })) {
        salida.push({ tipo: "subcategoria", id: sub.id, nombre: sub.nombre, categoriaId: cat.id, categoria: cat.nombre });
      }
    });
  });
  return salida.slice(0, 8);
}

function requisitoPorId(id) {
  var lista = (typeof requisitosCatalogo !== "undefined" && requisitosCatalogo.length) ? requisitosCatalogo : REQUISITOS_RESPALDO;
  for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i];
  return { id: id, nombre: id };
}

