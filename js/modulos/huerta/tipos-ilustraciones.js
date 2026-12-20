/* js/modulos/huerta/tipos-ilustraciones.js
   Dibujos SVG de los tipos y subtipos de huerto, con los colores de css/base.css. Son decorativos: el nombre siempre va al lado. */
(function (Raiz) {
  "use strict";

  /* ---------- Piezas ---------- */

  // Todas las piezas se apoyan en (x, y), el punto de abajo en el centro
  const planta = (x, y, tamano = 1) => `
    <g transform="translate(${x} ${y}) scale(${tamano})">
      <path d="M0 0V-16" fill="none" stroke="var(--hoja)" stroke-width="2.5"/>
      <path d="M0-6C-4-16-12-18-17-16C-15-8-8-3 0-6ZM0-6C4-16 12-18 17-16C15-8 8-3 0-6Z" fill="var(--hoja)"/>
      <path d="M0-12C-7-18-6-26 0-31C6-26 7-18 0-12Z" fill="var(--oliva)"/>
    </g>`;

  const plantas = (equis, y, tamano) => equis.map((x) => planta(x, y, tamano)).join("");

  const rect = (x, y, ancho, alto, color, radio = 0) =>
    `<rect x="${x}" y="${y}" width="${ancho}" height="${alto}" rx="${radio}" fill="var(--${color})"/>`;

  const linea = (d, color, grosor = 2) =>
    `<path d="${d}" fill="none" stroke="var(--${color})" stroke-width="${grosor}" stroke-linecap="round"/>`;

  const forma = (d, color) => `<path d="${d}" fill="var(--${color})"/>`;

  const SOL = `<circle cx="208" cy="28" r="12" fill="var(--ambar)"/>`;
  const PISO = rect(0, 118, 240, 22, "oliva");

  /* ---------- Dibujos: clave del catálogo → contenido sobre un fondo de 240 × 140 ---------- */

  const DIBUJOS = {
    // Un cajón en el suelo y una mesa con patas
    elevado: `${SOL}${PISO}
      ${plantas([42, 72, 102], 86)}
      ${rect(24, 84, 96, 6, "cafe")}${rect(20, 88, 104, 32, "tierra", 2)}
      ${linea("M22 104H122", "cafe")}
      ${plantas([160, 190], 66, .8)}
      ${rect(144, 64, 62, 5, "cafe")}${rect(140, 68, 70, 16, "tierra", 2)}
      ${rect(145, 84, 6, 36, "tierra")}${rect(199, 84, 6, 36, "tierra")}`,

    // Corte del terreno: montones con plantas y una zanahoria bajo tierra
    suelo: `${SOL}
      ${plantas([44, 196], 86)}${planta(120, 88, 1.1)}
      ${forma("M0 96Q20 96 28 88Q44 78 60 88Q70 96 82 96Q96 96 104 88Q120 78 136 88Q146 96 158 96Q172 96 180 88Q196 78 212 88Q220 96 240 96V140H0Z", "tierra")}
      ${rect(0, 122, 240, 18, "cafe")}
      ${forma("M112 88Q120 84 128 88Q127 106 120 116Q113 106 112 88Z", "ambar")}
      ${linea("M44 88V104M44 94L36 102M44 94L52 102M196 88V104M196 94L188 102M196 94L204 102", "crema", 1.5)}`,

    // Una matera, una caneca y un costal
    recipientes: `${SOL}${PISO}
      ${planta(50, 84)}
      ${forma("M30 88H70L64 122H36Z", "terracota")}${rect(26, 82, 48, 9, "terracota", 2)}${linea("M30 92H70", "cafe", 1.5)}
      ${planta(118, 72, 1.2)}
      ${forma("M96 74H140L135 122H101Z", "cat-fit")}${rect(93, 70, 50, 6, "cat-des", 3)}${linea("M99 92H137", "cat-des")}
      ${plantas([176, 198], 88, .9)}
      ${forma("M162 86Q187 80 212 86Q220 106 212 122H162Q154 106 162 86Z", "cat-ali")}${linea("M164 92Q187 87 210 92", "tierra")}`,

    // Tres repisas con materas sobre un muro
    vertical: `${rect(48, 10, 144, 110, "crema", 3)}
      ${linea("M48 46H192M48 82H192M96 10V46M144 46V82M96 82V118", "borde")}
      ${SOL}${PISO}
      ${[44, 78, 112].map((y) => `
        ${plantas([78, 120, 162], y - 12, .6)}
        ${[78, 120, 162].map((x) => forma(`M${x - 11} ${y - 13}H${x + 11}L${x + 8} ${y}H${x - 8}Z`, "terracota")).join("")}
        ${rect(58, y, 124, 4, "tierra", 1)}`).join("")}`,

    // Arco cubierto, con las plantas adentro
    protegido: `${SOL}${PISO}
      <path d="M36 120V78Q36 22 120 22Q204 22 204 78V120Z" fill="var(--superficie)" opacity=".8"/>
      ${rect(50, 108, 140, 12, "cafe", 3)}
      ${plantas([70, 120, 170], 110, 1.1)}
      ${linea("M36 120V78Q36 22 120 22Q204 22 204 78V120", "cat-des", 4)}
      ${linea("M78 120V34M162 120V34M36 78H204", "cat-des", 1.5)}`,

    /* ---------- Subtipos de Huerto elevado ---------- */

    // Cajón de tablas visto un poco desde arriba, con postes en las esquinas
    "bancal-madera": `${SOL}${PISO}
      ${forma("M52 66H188L214 84H26Z", "cafe")}
      ${linea("M52 66H188", "tierra", 4)}
      ${plantas([70, 108, 146, 178], 76, .9)}${plantas([56, 96, 138, 182], 86)}
      ${rect(26, 84, 188, 42, "tierra", 2)}
      ${linea("M28 98H212M28 112H212", "cafe")}
      ${rect(22, 78, 10, 50, "cat-fer", 2)}${rect(115, 82, 10, 46, "cat-fer", 2)}${rect(208, 78, 10, 50, "cat-fer", 2)}`,

    // Cajón con patas y un travesaño
    "mesa-cultivo": `${SOL}${PISO}
      ${plantas([68, 102, 136, 170], 56)}
      ${rect(46, 53, 148, 6, "cafe")}${rect(40, 57, 160, 24, "tierra", 2)}${linea("M42 69H198", "cafe")}
      ${rect(48, 81, 8, 44, "tierra")}${rect(184, 81, 8, 44, "tierra")}${rect(56, 102, 128, 5, "cat-fer")}`,

    // Muro bajo con tres hiladas trabadas
    "bancal-piedra": `${SOL}${PISO}
      ${plantas([54, 98, 142, 186], 80)}
      ${rect(32, 77, 176, 8, "cafe")}
      ${rect(24, 82, 192, 44, "borde", 2)}
      ${[[26, 84, 44], [72, 84, 52], [126, 84, 40], [168, 84, 46], [26, 98, 28], [56, 98, 48], [106, 98, 44], [152, 98, 36], [190, 98, 24],
        [26, 112, 50], [78, 112, 40], [120, 112, 52], [174, 112, 40]].map(([x, y, ancho], i) => rect(x, y, ancho, 12, i % 3 ? "cat-des" : "texto-suave", 3)).join("")}`,

    /* ---------- Subtipos de Huerto en suelo ---------- */

    // Hileras que se alejan, con un canal entre ellas
    surcos: `${SOL}
      ${rect(0, 60, 240, 80, "cafe")}
      ${forma("M30 60H50L24 140H-36ZM80 60H100L92 140H32ZM140 60H160L208 140H148ZM190 60H210L276 140H216Z", "tierra")}
      ${[[40, 66, .5], [34, 84, .7], [18, 108, 1], [90, 66, .5], [84, 84, .7], [74, 108, 1], [150, 66, .5], [156, 84, .7], [166, 108, 1],
        [200, 66, .5], [206, 84, .7], [222, 108, 1]].map(([x, y, t]) => planta(x, y, t)).join("")}`,

    // Dos franjas anchas con un camino en el medio y a los lados
    eras: `${SOL}
      ${rect(0, 60, 240, 80, "oliva")}
      ${forma("M44 66H106L98 134H8Z", "cafe")}${forma("M46 62H104L98 124H14Z", "tierra")}
      ${forma("M134 66H196L232 134H142Z", "cafe")}${forma("M136 62H194L226 124H142Z", "tierra")}
      ${plantas([58, 76, 94], 78, .6)}${plantas([46, 68, 90], 96, .8)}${plantas([34, 60, 86], 118)}
      ${plantas([146, 164, 182], 78, .6)}${plantas([150, 172, 194], 96, .8)}${plantas([154, 180, 206], 118)}`,

    /* ---------- Subtipos de Huerto en recipientes ---------- */

    // Tres materas de distinto tamaño
    macetas: `${SOL}${PISO}
      ${[[56, 92, .8], [118, 72, 1.3], [180, 86, 1]].map(([x, y, t]) => `
        ${planta(x, y, t)}
        ${forma(`M${x - 24 * t} ${y}H${x + 24 * t}L${x + 16 * t} 126H${x - 16 * t}Z`, "terracota")}
        ${rect(x - 28 * t, y - 4, 56 * t, 10 * t, "terracota", 2)}${linea(`M${x - 23 * t} ${y - 2 + 10 * t}H${x + 23 * t}`, "cafe", 1.5)}`).join("")}`,

    // Caneca alta y balde con manija, con los huecos del drenaje
    canecas: `${SOL}${PISO}
      ${plantas([68, 94], 50)}
      ${rect(46, 48, 70, 78, "cat-fit", 5)}${rect(42, 44, 78, 8, "cat-des", 4)}${linea("M46 72H116M46 98H116", "cat-des", 3)}
      ${[60, 81, 102].map((x) => `<circle cx="${x}" cy="114" r="3.5" fill="var(--texto)"/>`).join("")}
      ${planta(168, 80, 1.1)}
      ${linea("M142 82Q168 132 194 82", "cat-des", 2.5)}
      ${forma("M140 82H196L189 126H147Z", "ambar")}${rect(136, 78, 64, 7, "cat-fer", 3)}${linea("M142 86Q168 112 194 86", "cat-des", 2.5)}
      ${[156, 168, 180].map((x) => `<circle cx="${x}" cy="118" r="3" fill="var(--texto)"/>`).join("")}`,

    // Dos costales con el borde doblado
    sacos: `${SOL}${PISO}
      ${plantas([62, 88], 66)}${plantas([150, 176], 78, .9)}
      ${forma("M44 66Q75 58 106 66Q118 98 108 126H42Q32 98 44 66Z", "cat-ali")}
      ${forma("M42 62Q75 54 108 62L106 74Q75 66 44 74Z", "cat-fer")}${linea("M58 88L92 112M92 88L58 112", "cat-fer", 1.5)}
      ${forma("M134 80Q163 72 192 80Q202 104 194 126H132Q124 104 134 80Z", "cat-ali")}
      ${forma("M132 76Q163 68 194 76L192 87Q163 79 134 87Z", "cat-fer")}${linea("M148 98L178 116M178 98L148 116", "cat-fer", 1.5)}`,

    /* ---------- Subtipos de Huerto vertical ---------- */

    // Muro con bolsillos, un canal y una matera colgada
    pared: `${rect(24, 10, 160, 112, "crema", 2)}
      ${linea("M24 38H184M24 66H184M24 94H184M64 10V38M134 10V38M98 38V66M64 66V94M134 66V94M98 94V118", "borde")}
      ${SOL}${PISO}
      ${plantas([54, 104, 154], 42, .7)}
      ${[54, 104, 154].map((x) => forma(`M${x - 17} 40H${x + 17}V52Q${x + 17} 62 ${x} 62Q${x - 17} 62 ${x - 17} 52Z`, "oliva") + linea(`M${x - 14} 44H${x + 14}`, "crema", 1.5)).join("")}
      ${plantas([48, 76, 104, 132, 160], 94, .7)}
      ${rect(34, 92, 140, 14, "cat-des", 7)}${linea("M42 97H166", "borde", 1.5)}`,

    // Columna con huecos a distintas alturas
    torre: `${SOL}${PISO}
      ${planta(120, 24, .8)}
      ${rect(98, 22, 44, 96, "terracota", 4)}${rect(94, 20, 52, 7, "cat-fer", 3)}
      ${linea("M98 54H142M98 86H142", "cafe", 1.5)}
      ${[[98, 46, -48], [142, 46, 48], [98, 78, -48], [142, 78, 48], [98, 108, -48], [142, 108, 48]].map(([x, y, giro]) => `
        <g transform="translate(${x} ${y}) rotate(${giro})">${planta(0, 0, .8)}<ellipse rx="8" ry="4" fill="var(--cafe)"/></g>`).join("")}
      ${[40, 70, 100].map((y) => `${planta(120, y + 2, .6)}<ellipse cx="120" cy="${y + 2}" rx="8" ry="4" fill="var(--cafe)"/>`).join("")}
      ${forma("M84 116H156L150 128H90Z", "cat-des")}`,

    /* ---------- Subtipos de Huerto protegido ---------- */

    // Casa de plástico con puerta, para entrar de pie
    invernadero: `${SOL}${PISO}
      <path d="M28 122V58L104 18L180 58V122Z" fill="var(--superficie)" opacity=".8"/>
      ${plantas([50, 74], 116)}${planta(160, 116)}
      ${rect(36, 114, 52, 8, "cafe", 2)}${rect(146, 114, 28, 8, "cafe", 2)}
      ${rect(96, 66, 42, 56, "hoja-claro")}${linea("M96 122V66H138V122", "tierra", 3)}<circle cx="131" cy="96" r="2.5" fill="var(--tierra)"/>
      ${linea("M28 122V58L104 18L180 58V122", "cat-des", 4)}${linea("M28 58H180M66 38V58M142 38V58M104 18V58M66 58V112", "cat-des", 1.5)}`,

    // Arcos bajos en fila sobre la siembra
    microtunel: `${SOL}${PISO}
      ${rect(18, 112, 204, 12, "cafe", 3)}
      <path d="M24 114V100Q24 70 52 70H188Q216 70 216 100V114Z" fill="var(--superficie)" opacity=".8"/>
      ${plantas([46, 83, 120, 157, 194], 114, .9)}
      ${linea("M24 114V100Q24 70 52 70H188Q216 70 216 100V114", "cat-des", 3)}
      ${linea("M62 114V98Q62 78 74 70M110 114V98Q110 78 118 70M158 114V98Q158 78 164 70", "cat-des")}`
  };

  // clave: la de un tipo o un subtipo del catálogo. "" si no tiene dibujo
  function ilustracionHuerto(clave) {
    if (!Object.hasOwn(DIBUJOS, clave)) return "";
    return `
      <svg class="ilustracion-huerto" viewBox="0 0 240 140" aria-hidden="true" focusable="false">
        ${rect(0, 0, 240, 140, "hoja-claro")}${DIBUJOS[clave]}
      </svg>`;
  }

  Raiz.huerta = Raiz.huerta || {};
  Raiz.huerta.tiposIlustraciones = { ilustracionHuerto };
})(window.Raiz = window.Raiz || {});
