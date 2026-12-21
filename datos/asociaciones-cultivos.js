/* datos/asociaciones-cultivos.js
   Asociaciones de cultivos (plantas, bancales de ejemplo, sucesiones, rotación y evidencia): copia de datos/asociaciones-cultivos.json.
   Es de solo lectura y no va en la base ni en el respaldo. Si cambias asociaciones-cultivos.json, copia aquí el mismo contenido. */
const ASOCIACIONES_CULTIVOS = {
  "version": 2,
  "fecha": "2026-12-20",
  "descripcion": "Asociaciones de cultivos para bancales de manejo orgánico en clima frío (Montebello, 2.350 m), con y sin cubierta plástica.",
  "cuadricula": {
    "ladoCm": 30,
    "columnas": [
      "A",
      "B",
      "C"
    ],
    "filas": 8,
    "anchoM": 0.9,
    "largoM": 2.4,
    "nota": "La fila 1 es el extremo norte: ahí va lo más alto para no dar sombra."
  },
  "valoresPlastico": {
    "si": "Necesita plástico",
    "no": "Sin plástico",
    "enLluvias": "Plástico solo en lluvias"
  },
  "gruposRotacion": [
    {
      "clave": "leguminosas",
      "nombre": "Leguminosas",
      "orden": 1
    },
    {
      "clave": "coles",
      "nombre": "Coles",
      "orden": 2
    },
    {
      "clave": "solanaceas",
      "nombre": "Solanáceas",
      "orden": 3
    },
    {
      "clave": "cucurbitaceas",
      "nombre": "Cucurbitáceas",
      "orden": 4
    },
    {
      "clave": "hojas",
      "nombre": "Hojas",
      "orden": 5
    },
    {
      "clave": "raices",
      "nombre": "Raíces y bulbos",
      "orden": 5
    },
    {
      "clave": "fresas",
      "nombre": "Fresas (2 años fijas)",
      "orden": null
    },
    {
      "clave": "aromaticas",
      "nombre": "Aromáticas",
      "orden": null
    },
    {
      "clave": "flores",
      "nombre": "Flores protectoras",
      "orden": null
    },
    {
      "clave": "mixto",
      "nombre": "Mixto",
      "orden": null
    }
  ],
  "rotacion": [
    "Leguminosas dejan nitrógeno",
    "Coles, que piden mucho nitrógeno",
    "Solanáceas, con compost nuevo",
    "Cucurbitáceas",
    "Hojas y raíces, que piden poco",
    "Vuelve a leguminosas"
  ],
  "notaRotacion": "Las fresas se quedan 2 años y luego entran al ciclo como hojas. Antes de cada siembra se completa el bancal con compost.",
  "plantas": [
    {
      "clave": "tomate",
      "nombre": "Tomate",
      "familia": "Solanáceas",
      "grupoRotacion": "solanaceas",
      "plastico": "si",
      "porCuadro": 1,
      "vecinos": [
        "albahaca",
        "ajo",
        "cebollaLarga",
        "cebollaCabezona",
        "borraja",
        "calendula",
        "lechuga",
        "acelga",
        "apio",
        "repollo",
        "kale",
        "brocoli",
        "coliflor",
        "espinaca",
        "arveja",
        "frijolArbustivo",
        "frijolVoluble",
        "puerro",
        "rabano",
        "zanahoria"
      ],
      "evitar": [
        {
          "clave": "papa",
          "motivo": "Comparten la gota (tizón)",
          "tradicion": false,
          "fuente": null
        },
        {
          "clave": "hinojo",
          "motivo": "Alelopático",
          "tradicion": false,
          "fuente": null
        },
        {
          "clave": "pepino",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "tomate",
      "nota": "Mejor cherry y chonto. Tutorado a los arcos.",
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "largo",
      "diasCosechaAprox": 120,
      "raiz": "profunda"
    },
    {
      "clave": "pimenton",
      "nombre": "Pimentón",
      "familia": "Solanáceas",
      "grupoRotacion": "solanaceas",
      "plastico": "si",
      "porCuadro": 1,
      "vecinos": [
        "albahaca",
        "cebollaCabezona",
        "zanahoria",
        "perejil",
        "acelga",
        "ajo",
        "repollo",
        "kale",
        "brocoli",
        "coliflor",
        "espinaca",
        "arveja",
        "frijolArbustivo",
        "frijolVoluble",
        "lechuga",
        "maiz",
        "pepino",
        "rabano",
        "remolacha"
      ],
      "evitar": [
        {
          "clave": "papa",
          "motivo": "Comparten la gota (tizón)",
          "tradicion": false,
          "fuente": null
        },
        {
          "clave": "hinojo",
          "motivo": "Alelopático",
          "tradicion": false,
          "fuente": null
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "largo",
      "diasCosechaAprox": 130,
      "raiz": "media"
    },
    {
      "clave": "aji",
      "nombre": "Ají dulce o picante",
      "familia": "Solanáceas",
      "grupoRotacion": "solanaceas",
      "plastico": "si",
      "porCuadro": 1,
      "vecinos": [
        "albahaca",
        "cebollaCabezona",
        "oregano",
        "acelga",
        "ajo",
        "repollo",
        "kale",
        "brocoli",
        "coliflor",
        "espinaca",
        "arveja",
        "frijolArbustivo",
        "frijolVoluble",
        "lechuga",
        "maiz",
        "pepino",
        "rabano",
        "remolacha"
      ],
      "evitar": [
        {
          "clave": "papa",
          "motivo": "Comparten la gota (tizón)",
          "tradicion": false,
          "fuente": null
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "largo",
      "diasCosechaAprox": 130,
      "raiz": "media"
    },
    {
      "clave": "berenjena",
      "nombre": "Berenjena",
      "familia": "Solanáceas",
      "grupoRotacion": "solanaceas",
      "plastico": "si",
      "porCuadro": 1,
      "vecinos": [
        "frijolArbustivo",
        "eneldo",
        "ajo",
        "apio",
        "borraja",
        "cebollaCabezona",
        "cebollaLarga",
        "repollo",
        "kale",
        "brocoli",
        "coliflor",
        "espinaca",
        "frijolVoluble",
        "lechuga",
        "puerro",
        "rabano",
        "zanahoria"
      ],
      "evitar": [
        {
          "clave": "papa",
          "motivo": "Comparten la gota (tizón)",
          "tradicion": false,
          "fuente": null
        },
        {
          "clave": "pepino",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": null,
      "nota": "Prueba: necesita noches calientes.",
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "largo",
      "diasCosechaAprox": 140,
      "raiz": "media"
    },
    {
      "clave": "pepino",
      "nombre": "Pepino partenocárpico",
      "familia": "Cucurbitáceas",
      "grupoRotacion": "cucurbitaceas",
      "plastico": "si",
      "porCuadro": 2,
      "vecinos": [
        "eneldo",
        "rabano",
        "capuchina",
        "frijolArbustivo",
        "albahaca",
        "ajo",
        "apio",
        "cebollaCabezona",
        "cebollaLarga",
        "repollo",
        "kale",
        "brocoli",
        "coliflor",
        "arveja",
        "frijolVoluble",
        "lechuga",
        "maiz",
        "remolacha"
      ],
      "evitar": [
        {
          "clave": "papa",
          "motivo": "Comparten la gota (tizón)",
          "tradicion": false,
          "fuente": null
        },
        {
          "clave": "calabacin",
          "motivo": "Otras cucurbitáceas juntas comparten mildeo",
          "tradicion": false,
          "fuente": null
        },
        {
          "clave": "berenjena",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "tomate",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "pepino",
      "nota": "En espaldera. Partenocárpico: no necesita abejas.",
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "medio",
      "diasCosechaAprox": 70,
      "raiz": "media"
    },
    {
      "clave": "calabacin",
      "nombre": "Calabacín",
      "familia": "Cucurbitáceas",
      "grupoRotacion": "cucurbitaceas",
      "plastico": "si",
      "porCuadro": 0.25,
      "vecinos": [
        "capuchina",
        "borraja",
        "frijolArbustivo",
        "rabano",
        "arveja",
        "frijolVoluble",
        "lechuga"
      ],
      "evitar": [],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "calabacin",
      "nota": "Una planta ocupa 4 cuadros. Polinizar con pincel.",
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "medio",
      "diasCosechaAprox": 70,
      "raiz": "profunda"
    },
    {
      "clave": "frijolArbustivo",
      "nombre": "Fríjol arbustivo",
      "familia": "Leguminosas",
      "grupoRotacion": "leguminosas",
      "plastico": "si",
      "porCuadro": 9,
      "vecinos": [
        "zanahoria",
        "pepino",
        "calabacin",
        "fresa",
        "romero",
        "acelga",
        "albahaca",
        "apio",
        "berenjena",
        "ahuyama",
        "repollo",
        "kale",
        "brocoli",
        "coliflor",
        "espinaca",
        "lechuga",
        "maiz",
        "papa",
        "pimenton",
        "aji",
        "rabano",
        "tomate"
      ],
      "evitar": [
        {
          "clave": "cebollaCabezona",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "ajo",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "puerro",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "cebollaLarga",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "arveja",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "haba",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "remolacha",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "frijol",
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "medio",
      "diasCosechaAprox": 75,
      "raiz": "media"
    },
    {
      "clave": "frijolVoluble",
      "nombre": "Fríjol voluble",
      "familia": "Leguminosas",
      "grupoRotacion": "leguminosas",
      "plastico": "si",
      "porCuadro": 8,
      "vecinos": [
        "zanahoria",
        "pepino",
        "calabacin",
        "fresa",
        "lechuga",
        "acelga",
        "albahaca",
        "apio",
        "berenjena",
        "ahuyama",
        "repollo",
        "kale",
        "brocoli",
        "coliflor",
        "espinaca",
        "maiz",
        "papa",
        "pimenton",
        "aji",
        "rabano",
        "tomate"
      ],
      "evitar": [
        {
          "clave": "cebollaCabezona",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "ajo",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "girasol",
          "motivo": "Alelopático",
          "tradicion": false,
          "fuente": null
        },
        {
          "clave": "cebollaLarga",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "arveja",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "haba",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "puerro",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "remolacha",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "frijol",
      "nota": "En malla. Da sombra a las lechugas.",
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "medio",
      "diasCosechaAprox": 100,
      "raiz": "media"
    },
    {
      "clave": "arveja",
      "nombre": "Arveja",
      "familia": "Leguminosas",
      "grupoRotacion": "leguminosas",
      "plastico": "no",
      "porCuadro": 8,
      "vecinos": [
        "zanahoria",
        "rabano",
        "lechuga",
        "espinaca",
        "calabacin",
        "repollo",
        "kale",
        "brocoli",
        "coliflor",
        "maiz",
        "melon",
        "pepino",
        "pimenton",
        "aji",
        "sandia",
        "tomate"
      ],
      "evitar": [
        {
          "clave": "cebollaCabezona",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "ajo",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "cebollaLarga",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "frijolArbustivo",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "frijolVoluble",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "puerro",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "arveja",
      "nota": "En malla.",
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "medio",
      "diasCosechaAprox": 90,
      "raiz": "media"
    },
    {
      "clave": "haba",
      "nombre": "Haba",
      "familia": "Leguminosas",
      "grupoRotacion": "leguminosas",
      "plastico": "no",
      "porCuadro": 4,
      "vecinos": [
        "ajedrea",
        "espinaca",
        "lechuga",
        "maiz",
        "papa"
      ],
      "evitar": [
        {
          "clave": "cebollaCabezona",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "ajo",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "puerro",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "largo",
      "diasCosechaAprox": 120,
      "raiz": "media"
    },
    {
      "clave": "fresa",
      "nombre": "Fresa",
      "familia": "Rosáceas",
      "grupoRotacion": "fresas",
      "plastico": "si",
      "porCuadro": 4,
      "vecinos": [
        "ajo",
        "cebollaCabezona",
        "puerro",
        "borraja",
        "espinaca",
        "lechuga",
        "calendula"
      ],
      "evitar": [
        {
          "clave": "repollo",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "brocoli",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "fresa",
      "nota": "Dura 2 años en el bancal. Paja debajo.",
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "perenne",
      "diasCosechaAprox": 90,
      "raiz": "superficial"
    },
    {
      "clave": "lechuga",
      "nombre": "Lechuga",
      "familia": "Hojas",
      "grupoRotacion": "hojas",
      "plastico": "enLluvias",
      "porCuadro": 4,
      "vecinos": [
        "zanahoria",
        "rabano",
        "cebollaCabezona",
        "fresa",
        "aliso",
        "espinaca",
        "ajo",
        "berenjena",
        "calabacin",
        "cebollaLarga",
        "repollo",
        "kale",
        "brocoli",
        "coliflor",
        "arveja",
        "haba",
        "frijolArbustivo",
        "frijolVoluble",
        "melon",
        "pepino",
        "pimenton",
        "aji",
        "puerro",
        "remolacha",
        "sandia",
        "tomate"
      ],
      "evitar": [
        {
          "clave": "girasol",
          "motivo": "Alelopático",
          "tradicion": false,
          "fuente": null
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "lechuga",
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "corto",
      "diasCosechaAprox": 60,
      "raiz": "superficial"
    },
    {
      "clave": "espinaca",
      "nombre": "Espinaca",
      "familia": "Hojas",
      "grupoRotacion": "hojas",
      "plastico": "enLluvias",
      "porCuadro": 9,
      "vecinos": [
        "fresa",
        "lechuga",
        "rabano",
        "haba",
        "apio",
        "berenjena",
        "repollo",
        "kale",
        "brocoli",
        "coliflor",
        "arveja",
        "frijolArbustivo",
        "frijolVoluble",
        "pimenton",
        "aji",
        "puerro",
        "tomate"
      ],
      "evitar": [],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "espinaca",
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "corto",
      "diasCosechaAprox": 45,
      "raiz": "superficial"
    },
    {
      "clave": "acelga",
      "nombre": "Acelga",
      "familia": "Hojas",
      "grupoRotacion": "hojas",
      "plastico": "no",
      "porCuadro": 4,
      "vecinos": [
        "cebollaCabezona",
        "lechuga",
        "repollo",
        "kale",
        "brocoli",
        "coliflor",
        "frijolArbustivo",
        "frijolVoluble",
        "pimenton",
        "aji",
        "rabano",
        "tomate",
        "zanahoria"
      ],
      "evitar": [],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "acelga",
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "corto",
      "diasCosechaAprox": 60,
      "raiz": "media"
    },
    {
      "clave": "rugula",
      "nombre": "Rúgula",
      "familia": "Coles",
      "grupoRotacion": "coles",
      "plastico": "no",
      "porCuadro": 9,
      "vecinos": [
        "lechuga",
        "cebollaCabezona",
        "eneldo"
      ],
      "evitar": [
        {
          "clave": "repollo",
          "motivo": "No repetir coles seguidas",
          "tradicion": false,
          "fuente": null
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "corto",
      "diasCosechaAprox": 40,
      "raiz": "superficial"
    },
    {
      "clave": "brocoli",
      "nombre": "Brócoli",
      "familia": "Coles",
      "grupoRotacion": "coles",
      "plastico": "no",
      "porCuadro": 1,
      "vecinos": [
        "eneldo",
        "apio",
        "cebollaCabezona",
        "manzanilla",
        "tomillo",
        "mostazaBlanca",
        "acelga",
        "berenjena",
        "ahuyama",
        "cebollaLarga",
        "espinaca",
        "arveja",
        "frijolArbustivo",
        "frijolVoluble",
        "lechuga",
        "rabano",
        "papa",
        "pepino",
        "pimenton",
        "aji",
        "remolacha",
        "tomate",
        "zanahoria"
      ],
      "evitar": [
        {
          "clave": "fresa",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "ajo",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "brocoli",
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "medio",
      "diasCosechaAprox": 90,
      "raiz": "superficial"
    },
    {
      "clave": "coliflor",
      "nombre": "Coliflor",
      "familia": "Coles",
      "grupoRotacion": "coles",
      "plastico": "no",
      "porCuadro": 1,
      "vecinos": [
        "eneldo",
        "apio",
        "cebollaCabezona",
        "manzanilla",
        "tomillo",
        "mostazaBlanca",
        "acelga",
        "berenjena",
        "ahuyama",
        "cebollaLarga",
        "espinaca",
        "arveja",
        "frijolArbustivo",
        "frijolVoluble",
        "lechuga",
        "rabano",
        "papa",
        "pepino",
        "pimenton",
        "aji",
        "remolacha",
        "tomate",
        "zanahoria"
      ],
      "evitar": [
        {
          "clave": "fresa",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "ajo",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "coliflor",
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "largo",
      "diasCosechaAprox": 110,
      "raiz": "superficial"
    },
    {
      "clave": "repollo",
      "nombre": "Repollo",
      "familia": "Coles",
      "grupoRotacion": "coles",
      "plastico": "no",
      "porCuadro": 1,
      "vecinos": [
        "apio",
        "eneldo",
        "tomillo",
        "romero",
        "menta",
        "capuchina",
        "acelga",
        "berenjena",
        "ahuyama",
        "cebollaCabezona",
        "cebollaLarga",
        "espinaca",
        "arveja",
        "frijolArbustivo",
        "frijolVoluble",
        "lechuga",
        "rabano",
        "papa",
        "pepino",
        "pimenton",
        "aji",
        "remolacha",
        "tomate",
        "zanahoria"
      ],
      "evitar": [
        {
          "clave": "fresa",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "ajo",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "repollo",
      "nota": "Verde o morado.",
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "medio",
      "diasCosechaAprox": 100,
      "raiz": "superficial"
    },
    {
      "clave": "kale",
      "nombre": "Kale o col rizada",
      "familia": "Coles",
      "grupoRotacion": "coles",
      "plastico": "no",
      "porCuadro": 1,
      "vecinos": [
        "apio",
        "eneldo",
        "tomillo",
        "romero",
        "capuchina",
        "acelga",
        "berenjena",
        "ahuyama",
        "cebollaCabezona",
        "cebollaLarga",
        "espinaca",
        "arveja",
        "frijolArbustivo",
        "frijolVoluble",
        "lechuga",
        "rabano",
        "papa",
        "pepino",
        "pimenton",
        "aji",
        "remolacha",
        "tomate",
        "zanahoria"
      ],
      "evitar": [
        {
          "clave": "fresa",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "ajo",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "corto",
      "diasCosechaAprox": 60,
      "raiz": "media"
    },
    {
      "clave": "pakChoi",
      "nombre": "Pak choi",
      "familia": "Coles",
      "grupoRotacion": "coles",
      "plastico": "no",
      "porCuadro": 4,
      "vecinos": [
        "cebollaCabezona",
        "lechuga",
        "eneldo"
      ],
      "evitar": [
        {
          "clave": "repollo",
          "motivo": "No repetir coles seguidas",
          "tradicion": false,
          "fuente": null
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "corto",
      "diasCosechaAprox": 45,
      "raiz": "superficial"
    },
    {
      "clave": "mizuna",
      "nombre": "Mizuna",
      "familia": "Coles",
      "grupoRotacion": "coles",
      "plastico": "no",
      "porCuadro": 4,
      "vecinos": [
        "cebollaCabezona",
        "lechuga",
        "eneldo"
      ],
      "evitar": [
        {
          "clave": "repollo",
          "motivo": "No repetir coles seguidas",
          "tradicion": false,
          "fuente": null
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "corto",
      "diasCosechaAprox": 40,
      "raiz": "superficial"
    },
    {
      "clave": "rabano",
      "nombre": "Rábano",
      "familia": "Coles",
      "grupoRotacion": "coles",
      "plastico": "no",
      "porCuadro": 16,
      "vecinos": [
        "lechuga",
        "espinaca",
        "pepino",
        "zanahoria",
        "arveja",
        "acelga",
        "apio",
        "berenjena",
        "frijolArbustivo",
        "frijolVoluble",
        "papa",
        "pimenton",
        "aji"
      ],
      "evitar": [
        {
          "clave": "puerro",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "rabano",
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "corto",
      "diasCosechaAprox": 30,
      "raiz": "superficial"
    },
    {
      "clave": "colinabo",
      "nombre": "Colinabo",
      "familia": "Coles",
      "grupoRotacion": "coles",
      "plastico": "no",
      "porCuadro": 4,
      "vecinos": [
        "cebollaCabezona",
        "remolacha"
      ],
      "evitar": [],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "corto",
      "diasCosechaAprox": 60,
      "raiz": "media"
    },
    {
      "clave": "nabo",
      "nombre": "Nabo",
      "familia": "Coles",
      "grupoRotacion": "coles",
      "plastico": "no",
      "porCuadro": 4,
      "vecinos": [
        "cebollaCabezona",
        "remolacha"
      ],
      "evitar": [],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "corto",
      "diasCosechaAprox": 60,
      "raiz": "media"
    },
    {
      "clave": "zanahoria",
      "nombre": "Zanahoria corta",
      "familia": "Apiáceas",
      "grupoRotacion": "raices",
      "plastico": "no",
      "porCuadro": 16,
      "vecinos": [
        "cebollaCabezona",
        "puerro",
        "romero",
        "salvia",
        "lechuga",
        "arveja",
        "rabano",
        "acelga",
        "ajo",
        "berenjena",
        "cebollaLarga",
        "repollo",
        "kale",
        "brocoli",
        "coliflor",
        "frijolArbustivo",
        "frijolVoluble",
        "papa",
        "tomate"
      ],
      "evitar": [
        {
          "clave": "eneldo",
          "motivo": "Se cruzan cuando el eneldo madura",
          "tradicion": false,
          "fuente": null
        },
        {
          "clave": "hinojo",
          "motivo": "Alelopático",
          "tradicion": false,
          "fuente": null
        },
        {
          "clave": "apio",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "zanahoria",
      "nota": "Variedad Chantenay o Nantes por los 30 cm de tierra.",
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "medio",
      "diasCosechaAprox": 90,
      "raiz": "media"
    },
    {
      "clave": "remolacha",
      "nombre": "Remolacha",
      "familia": "Amarantáceas",
      "grupoRotacion": "raices",
      "plastico": "no",
      "porCuadro": 9,
      "vecinos": [
        "cebollaCabezona",
        "lechuga",
        "repollo",
        "eneldo",
        "ajo",
        "cebollaLarga",
        "kale",
        "brocoli",
        "coliflor",
        "pepino",
        "puerro"
      ],
      "evitar": [
        {
          "clave": "frijolArbustivo",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "frijolVoluble",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "remolacha",
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "medio",
      "diasCosechaAprox": 70,
      "raiz": "media"
    },
    {
      "clave": "apio",
      "nombre": "Apio",
      "familia": "Apiáceas",
      "grupoRotacion": "raices",
      "plastico": "no",
      "porCuadro": 1,
      "vecinos": [
        "repollo",
        "puerro",
        "tomate",
        "berenjena",
        "kale",
        "brocoli",
        "coliflor",
        "espinaca",
        "frijolArbustivo",
        "frijolVoluble",
        "pepino",
        "pimenton",
        "aji"
      ],
      "evitar": [
        {
          "clave": "papa",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "zanahoria",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "apio",
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "largo",
      "diasCosechaAprox": 110,
      "raiz": "superficial"
    },
    {
      "clave": "cebollaLarga",
      "nombre": "Cebolla junca (larga)",
      "familia": "Aliáceas",
      "grupoRotacion": "raices",
      "plastico": "no",
      "porCuadro": 4,
      "vecinos": [
        "zanahoria",
        "lechuga",
        "repollo",
        "fresa",
        "tomate",
        "berenjena",
        "kale",
        "brocoli",
        "coliflor",
        "melon",
        "pepino",
        "puerro",
        "rabano",
        "sandia"
      ],
      "evitar": [
        {
          "clave": "frijolArbustivo",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "arveja",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "frijolVoluble",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "cebollaLarga",
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "medio",
      "diasCosechaAprox": 90,
      "raiz": "superficial"
    },
    {
      "clave": "cebollaCabezona",
      "nombre": "Cebolla cabezona",
      "familia": "Aliáceas",
      "grupoRotacion": "raices",
      "plastico": "no",
      "porCuadro": 9,
      "vecinos": [
        "zanahoria",
        "lechuga",
        "repollo",
        "fresa",
        "tomate",
        "manzanilla",
        "berenjena",
        "kale",
        "brocoli",
        "coliflor",
        "melon",
        "pepino",
        "puerro",
        "rabano",
        "sandia"
      ],
      "evitar": [
        {
          "clave": "frijolArbustivo",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "arveja",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "frijolVoluble",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "cebollaCabezona",
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "largo",
      "diasCosechaAprox": 130,
      "raiz": "superficial"
    },
    {
      "clave": "ajo",
      "nombre": "Ajo",
      "familia": "Aliáceas",
      "grupoRotacion": "raices",
      "plastico": "no",
      "porCuadro": 9,
      "vecinos": [
        "fresa",
        "tomate",
        "lechuga",
        "zanahoria",
        "albahaca",
        "berenjena",
        "pepino",
        "pimenton",
        "aji",
        "remolacha"
      ],
      "evitar": [
        {
          "clave": "frijolArbustivo",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "arveja",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "repollo",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "kale",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "brocoli",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "coliflor",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "haba",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "frijolVoluble",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "puerro",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "ajo",
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "largo",
      "diasCosechaAprox": 150,
      "raiz": "superficial"
    },
    {
      "clave": "puerro",
      "nombre": "Puerro",
      "familia": "Aliáceas",
      "grupoRotacion": "raices",
      "plastico": "no",
      "porCuadro": 9,
      "vecinos": [
        "zanahoria",
        "fresa",
        "apio",
        "repollo",
        "berenjena",
        "cebollaCabezona",
        "cebollaLarga",
        "kale",
        "brocoli",
        "coliflor",
        "espinaca",
        "lechuga",
        "papa",
        "pimenton",
        "aji",
        "remolacha",
        "tomate"
      ],
      "evitar": [
        {
          "clave": "frijolArbustivo",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "ajo",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "arveja",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "haba",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "frijolVoluble",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "rabano",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "largo",
      "diasCosechaAprox": 130,
      "raiz": "superficial"
    },
    {
      "clave": "cebollin",
      "nombre": "Cebollín (ciboulette)",
      "familia": "Aliáceas",
      "grupoRotacion": "raices",
      "plastico": "no",
      "porCuadro": 9,
      "vecinos": [
        "zanahoria",
        "tomate",
        "fresa"
      ],
      "evitar": [],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "medio",
      "diasCosechaAprox": 75,
      "raiz": "superficial"
    },
    {
      "clave": "albahaca",
      "nombre": "Albahaca",
      "familia": "Aromáticas",
      "grupoRotacion": "aromaticas",
      "plastico": "si",
      "porCuadro": 4,
      "vecinos": [
        "tomate",
        "pimenton",
        "pepino",
        "frijolArbustivo",
        "frijolVoluble",
        "aji"
      ],
      "evitar": [
        {
          "clave": "ruda",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo",
        "protectora"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": "Olor que confunde a mosca blanca y pulgón",
      "donde": "Con tomate, pimentón y pepino",
      "dentroDelBancal": true,
      "ciclo": "corto",
      "diasCosechaAprox": 60,
      "raiz": "superficial"
    },
    {
      "clave": "cilantro",
      "nombre": "Cilantro",
      "familia": "Apiáceas",
      "grupoRotacion": "hojas",
      "plastico": "enLluvias",
      "porCuadro": 9,
      "vecinos": [
        "lechuga",
        "espinaca",
        "tomate"
      ],
      "evitar": [
        {
          "clave": "hinojo",
          "motivo": "Alelopático",
          "tradicion": false,
          "fuente": null
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "cilantro",
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "corto",
      "diasCosechaAprox": 45,
      "raiz": "superficial"
    },
    {
      "clave": "perejil",
      "nombre": "Perejil",
      "familia": "Apiáceas",
      "grupoRotacion": "hojas",
      "plastico": "no",
      "porCuadro": 4,
      "vecinos": [
        "tomate",
        "zanahoria",
        "repollo"
      ],
      "evitar": [],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "perejil",
      "nota": null,
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "medio",
      "diasCosechaAprox": 75,
      "raiz": "media"
    },
    {
      "clave": "eneldo",
      "nombre": "Eneldo",
      "familia": "Apiáceas",
      "grupoRotacion": "aromaticas",
      "plastico": "no",
      "porCuadro": 1,
      "vecinos": [
        "repollo",
        "brocoli",
        "pepino",
        "cebollaCabezona",
        "lechuga"
      ],
      "evitar": [
        {
          "clave": "zanahoria",
          "motivo": "Se cruzan",
          "tradicion": false,
          "fuente": null
        },
        {
          "clave": "tomate",
          "motivo": "Cuando florece",
          "tradicion": true,
          "fuente": null
        }
      ],
      "rol": [
        "cultivo",
        "protectora"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": "Atrae mariquitas y crisopas",
      "donde": "Dentro, con coles y pepino",
      "dentroDelBancal": true,
      "ciclo": "corto",
      "diasCosechaAprox": 60,
      "raiz": "media"
    },
    {
      "clave": "tomillo",
      "nombre": "Tomillo",
      "familia": "Aromáticas",
      "grupoRotacion": "aromaticas",
      "plastico": "no",
      "porCuadro": 1,
      "vecinos": [
        "repollo",
        "fresa",
        "aji"
      ],
      "evitar": [],
      "rol": [
        "cultivo",
        "protectora"
      ],
      "especieHuerta": "tomillo",
      "nota": null,
      "funcionProtectora": "Flores para insectos benéficos",
      "donde": "Dentro, 1 cuadro",
      "dentroDelBancal": true,
      "ciclo": null,
      "diasCosechaAprox": null,
      "raiz": "media"
    },
    {
      "clave": "oregano",
      "nombre": "Orégano",
      "familia": "Aromáticas",
      "grupoRotacion": "aromaticas",
      "plastico": "no",
      "porCuadro": 1,
      "vecinos": [
        "aji",
        "pimenton",
        "repollo"
      ],
      "evitar": [],
      "rol": [
        "cultivo",
        "protectora"
      ],
      "especieHuerta": "oregano",
      "nota": null,
      "funcionProtectora": "Flores para insectos benéficos",
      "donde": "Dentro, 1 cuadro",
      "dentroDelBancal": true,
      "ciclo": null,
      "diasCosechaAprox": null,
      "raiz": "media"
    },
    {
      "clave": "ajedrea",
      "nombre": "Ajedrea",
      "familia": "Aromáticas",
      "grupoRotacion": "aromaticas",
      "plastico": "no",
      "porCuadro": 1,
      "vecinos": [
        "haba",
        "frijolArbustivo"
      ],
      "evitar": [],
      "rol": [
        "cultivo",
        "protectora"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": "Contra el pulgón del haba",
      "donde": "Dentro, junto al haba",
      "dentroDelBancal": true,
      "ciclo": null,
      "diasCosechaAprox": null,
      "raiz": "media"
    },
    {
      "clave": "romero",
      "nombre": "Romero",
      "familia": "Aromáticas",
      "grupoRotacion": "aromaticas",
      "plastico": "no",
      "porCuadro": null,
      "vecinos": [
        "repollo",
        "zanahoria",
        "frijolArbustivo"
      ],
      "evitar": [],
      "rol": [
        "cultivo",
        "protectora"
      ],
      "especieHuerta": "romero",
      "nota": null,
      "funcionProtectora": "Aromática que también se cosecha",
      "donde": "En matera junto al bancal",
      "dentroDelBancal": false,
      "ciclo": null,
      "diasCosechaAprox": null,
      "raiz": null
    },
    {
      "clave": "salvia",
      "nombre": "Salvia",
      "familia": "Aromáticas",
      "grupoRotacion": "aromaticas",
      "plastico": "no",
      "porCuadro": null,
      "vecinos": [
        "repollo",
        "zanahoria"
      ],
      "evitar": [],
      "rol": [
        "cultivo",
        "protectora"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": "Aromática que también se cosecha",
      "donde": "En matera junto al bancal",
      "dentroDelBancal": false,
      "ciclo": null,
      "diasCosechaAprox": null,
      "raiz": null
    },
    {
      "clave": "menta",
      "nombre": "Menta",
      "familia": "Aromáticas",
      "grupoRotacion": "aromaticas",
      "plastico": "no",
      "porCuadro": null,
      "vecinos": [
        "repollo"
      ],
      "evitar": [],
      "rol": [
        "cultivo",
        "protectora"
      ],
      "especieHuerta": null,
      "nota": "Nunca dentro del bancal: invade.",
      "funcionProtectora": "Aromática que también se cosecha",
      "donde": "En matera",
      "dentroDelBancal": false,
      "ciclo": null,
      "diasCosechaAprox": null,
      "raiz": null
    },
    {
      "clave": "hierbabuena",
      "nombre": "Hierbabuena",
      "familia": "Aromáticas",
      "grupoRotacion": "aromaticas",
      "plastico": "no",
      "porCuadro": null,
      "vecinos": [
        "repollo"
      ],
      "evitar": [],
      "rol": [
        "cultivo",
        "protectora"
      ],
      "especieHuerta": "hierbabuena",
      "nota": "Nunca dentro del bancal: invade.",
      "funcionProtectora": "Aromática que también se cosecha",
      "donde": "En matera",
      "dentroDelBancal": false,
      "ciclo": null,
      "diasCosechaAprox": null,
      "raiz": null
    },
    {
      "clave": "lavanda",
      "nombre": "Lavanda",
      "familia": "Aromáticas",
      "grupoRotacion": "aromaticas",
      "plastico": "no",
      "porCuadro": null,
      "vecinos": [],
      "evitar": [],
      "rol": [
        "protectora"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": "Flores para abejas",
      "donde": "En matera",
      "dentroDelBancal": false,
      "ciclo": null,
      "diasCosechaAprox": null,
      "raiz": null
    },
    {
      "clave": "ruda",
      "nombre": "Ruda",
      "familia": "Aromáticas",
      "grupoRotacion": "aromaticas",
      "plastico": "no",
      "porCuadro": null,
      "vecinos": [],
      "evitar": [
        {
          "clave": "albahaca",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "protectora"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": "Aromática tradicional repelente",
      "donde": "En matera",
      "dentroDelBancal": false,
      "ciclo": null,
      "diasCosechaAprox": null,
      "raiz": null
    },
    {
      "clave": "aliso",
      "nombre": "Aliso (alyssum)",
      "familia": "Flores",
      "grupoRotacion": "flores",
      "plastico": "no",
      "porCuadro": 4,
      "vecinos": [
        "lechuga",
        "repollo",
        "brocoli"
      ],
      "evitar": [],
      "rol": [
        "protectora"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": "Alimenta a las moscas sírfidas, cuyas larvas comen pulgones",
      "donde": "Dentro, entre lechugas y coles",
      "dentroDelBancal": true,
      "ciclo": null,
      "diasCosechaAprox": null,
      "raiz": "media"
    },
    {
      "clave": "calendula",
      "nombre": "Caléndula",
      "familia": "Flores",
      "grupoRotacion": "flores",
      "plastico": "no",
      "porCuadro": 1,
      "vecinos": [
        "tomate",
        "fresa",
        "lechuga"
      ],
      "evitar": [],
      "rol": [
        "protectora"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": "Atrae sírfidos, mariquitas y abejas; los pulgones se ven primero en ella",
      "donde": "Dentro, en esquinas",
      "dentroDelBancal": true,
      "ciclo": null,
      "diasCosechaAprox": null,
      "raiz": "media"
    },
    {
      "clave": "capuchina",
      "nombre": "Capuchina",
      "familia": "Flores",
      "grupoRotacion": "flores",
      "plastico": "no",
      "porCuadro": 1,
      "vecinos": [
        "repollo",
        "pepino",
        "calabacin"
      ],
      "evitar": [],
      "rol": [
        "protectora"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": "Trampa de pulgones y gusanos de las coles; cortar la hoja infestada",
      "donde": "En el borde, colgando hacia afuera",
      "dentroDelBancal": true,
      "ciclo": null,
      "diasCosechaAprox": null,
      "raiz": "media"
    },
    {
      "clave": "borraja",
      "nombre": "Borraja",
      "familia": "Flores",
      "grupoRotacion": "flores",
      "plastico": "no",
      "porCuadro": 1,
      "vecinos": [
        "tomate",
        "fresa",
        "calabacin"
      ],
      "evitar": [],
      "rol": [
        "protectora"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": "Atrae abejas",
      "donde": "Dentro, 1 por bancal",
      "dentroDelBancal": true,
      "ciclo": null,
      "diasCosechaAprox": null,
      "raiz": "media"
    },
    {
      "clave": "mostazaBlanca",
      "nombre": "Mostaza blanca",
      "familia": "Coles",
      "grupoRotacion": "flores",
      "plastico": "no",
      "porCuadro": 9,
      "vecinos": [
        "brocoli",
        "coliflor",
        "repollo"
      ],
      "evitar": [],
      "rol": [
        "protectora"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": "Trampa de la polilla de las coles: sembrar 2 semanas antes y arrancar cuando tenga huevos o larvas",
      "donde": "Fila del extremo del bancal de coles",
      "dentroDelBancal": true,
      "ciclo": null,
      "diasCosechaAprox": null,
      "raiz": "media"
    },
    {
      "clave": "manzanilla",
      "nombre": "Manzanilla",
      "familia": "Flores",
      "grupoRotacion": "flores",
      "plastico": "no",
      "porCuadro": 1,
      "vecinos": [
        "repollo",
        "cebollaCabezona",
        "brocoli"
      ],
      "evitar": [],
      "rol": [
        "cultivo",
        "protectora"
      ],
      "especieHuerta": "manzanilla",
      "nota": null,
      "funcionProtectora": "Atrae avispitas que parasitan pulgones",
      "donde": "Dentro, con coles y cebolla",
      "dentroDelBancal": true,
      "ciclo": null,
      "diasCosechaAprox": null,
      "raiz": "media"
    },
    {
      "clave": "girasol",
      "nombre": "Girasol",
      "familia": "Flores",
      "grupoRotacion": "flores",
      "plastico": "no",
      "porCuadro": null,
      "vecinos": [],
      "evitar": [
        {
          "clave": "lechuga",
          "motivo": "Alelopático",
          "tradicion": false,
          "fuente": null
        },
        {
          "clave": "frijolVoluble",
          "motivo": "Alelopático",
          "tradicion": false,
          "fuente": null
        }
      ],
      "rol": [
        "protectora"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": "Atrae chinches depredadoras (Orius) que comen trips",
      "donde": "Fuera, a 1 m o más del bancal",
      "dentroDelBancal": false,
      "ciclo": null,
      "diasCosechaAprox": null,
      "raiz": null
    },
    {
      "clave": "ajenjo",
      "nombre": "Ajenjo",
      "familia": "Flores",
      "grupoRotacion": "flores",
      "plastico": "no",
      "porCuadro": null,
      "vecinos": [],
      "evitar": [
        {
          "clave": "lechuga",
          "motivo": "Alelopático: frena a las vecinas",
          "tradicion": false,
          "fuente": null
        }
      ],
      "rol": [
        "protectora"
      ],
      "especieHuerta": null,
      "nota": null,
      "funcionProtectora": "La cartilla FAO lo pone contra babosas",
      "donde": "Fuera, en matera",
      "dentroDelBancal": false,
      "ciclo": null,
      "diasCosechaAprox": null,
      "raiz": null
    },
    {
      "clave": "papa",
      "nombre": "Papa",
      "familia": "Solanáceas",
      "grupoRotacion": "solanaceas",
      "plastico": "no",
      "porCuadro": null,
      "vecinos": [
        "calabacin",
        "repollo",
        "kale",
        "brocoli",
        "coliflor",
        "haba",
        "frijolArbustivo",
        "frijolVoluble",
        "maiz",
        "puerro",
        "rabano",
        "zanahoria"
      ],
      "evitar": [
        {
          "clave": "tomate",
          "motivo": "Comparten la gota (tizón)",
          "tradicion": false,
          "fuente": null
        },
        {
          "clave": "apio",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "ahuyama",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "pepino",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "pimenton",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "aji",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        },
        {
          "clave": "berenjena",
          "motivo": "Comparten la gota (tizón)",
          "tradicion": false,
          "fuente": null
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "papa",
      "nota": "Muy grande para el bancal: en el suelo o en costal, lejos de tomate y pimentón.",
      "funcionProtectora": null,
      "donde": "Fuera del bancal",
      "dentroDelBancal": false,
      "ciclo": "largo",
      "diasCosechaAprox": 120,
      "raiz": null
    },
    {
      "clave": "hinojo",
      "nombre": "Hinojo",
      "familia": "Apiáceas",
      "grupoRotacion": "aromaticas",
      "plastico": "no",
      "porCuadro": null,
      "vecinos": [],
      "evitar": [
        {
          "clave": "tomate",
          "motivo": "Alelopático",
          "tradicion": false,
          "fuente": null
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": null,
      "nota": "Alelopático: fuera de los bancales.",
      "funcionProtectora": null,
      "donde": "Fuera, en matera",
      "dentroDelBancal": false,
      "ciclo": null,
      "diasCosechaAprox": null,
      "raiz": null
    },
    {
      "clave": "dienteLeon",
      "nombre": "Diente de león",
      "familia": "Asteráceas",
      "grupoRotacion": "hojas",
      "plastico": "no",
      "porCuadro": 4,
      "vecinos": [
        "espinaca",
        "rabano"
      ],
      "evitar": [],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": null,
      "nota": "Hoja comestible y flor para abejas. Perenne: se riega sola, cortar la flor antes de que suelte semilla.",
      "funcionProtectora": null,
      "donde": null,
      "dentroDelBancal": true,
      "ciclo": "corto",
      "diasCosechaAprox": 60,
      "raiz": "profunda"
    },
    {
      "clave": "ahuyama",
      "nombre": "Ahuyama (calabaza)",
      "familia": "Cucurbitáceas",
      "grupoRotacion": "cucurbitaceas",
      "plastico": "no",
      "porCuadro": null,
      "vecinos": [
        "repollo",
        "kale",
        "brocoli",
        "coliflor",
        "frijolArbustivo",
        "frijolVoluble",
        "lechuga",
        "maiz"
      ],
      "evitar": [
        {
          "clave": "papa",
          "motivo": "",
          "tradicion": true,
          "fuente": "F9"
        }
      ],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": "ahuyama",
      "nota": "Muy grande para el bancal: en el suelo.",
      "funcionProtectora": null,
      "donde": "Fuera, en el suelo",
      "dentroDelBancal": false,
      "ciclo": "largo",
      "diasCosechaAprox": 120,
      "raiz": "profunda"
    },
    {
      "clave": "maiz",
      "nombre": "Maíz",
      "familia": "Gramíneas",
      "grupoRotacion": "mixto",
      "plastico": "no",
      "porCuadro": null,
      "vecinos": [
        "albahaca",
        "frijolArbustivo",
        "frijolVoluble",
        "pepino",
        "pimenton",
        "aji",
        "tomate"
      ],
      "evitar": [],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": null,
      "nota": "Muy alto para el bancal con arcos: en el suelo.",
      "funcionProtectora": null,
      "donde": "Fuera, en el suelo",
      "dentroDelBancal": false,
      "ciclo": "largo",
      "diasCosechaAprox": 150,
      "raiz": "profunda"
    },
    {
      "clave": "melon",
      "nombre": "Melón",
      "familia": "Cucurbitáceas",
      "grupoRotacion": "cucurbitaceas",
      "plastico": "si",
      "porCuadro": null,
      "vecinos": [
        "cebollaCabezona",
        "cebollaLarga",
        "arveja",
        "lechuga",
        "maiz"
      ],
      "evitar": [],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": null,
      "nota": "Poco probable en clima frío: necesita noches calientes.",
      "funcionProtectora": null,
      "donde": "Solo como prueba",
      "dentroDelBancal": false,
      "ciclo": "largo",
      "diasCosechaAprox": 110,
      "raiz": "profunda"
    },
    {
      "clave": "sandia",
      "nombre": "Sandía",
      "familia": "Cucurbitáceas",
      "grupoRotacion": "cucurbitaceas",
      "plastico": "si",
      "porCuadro": null,
      "vecinos": [
        "cebollaCabezona",
        "cebollaLarga",
        "arveja",
        "lechuga",
        "maiz"
      ],
      "evitar": [],
      "rol": [
        "cultivo"
      ],
      "especieHuerta": null,
      "nota": "Poco probable en clima frío: necesita noches calientes.",
      "funcionProtectora": null,
      "donde": "Solo como prueba",
      "dentroDelBancal": false,
      "ciclo": "largo",
      "diasCosechaAprox": 110,
      "raiz": "profunda"
    }
  ],
  "bancalesEjemplo": [
    {
      "numero": 1,
      "clave": "tomate-albahaca",
      "nombre": "Tomate y albahaca",
      "plastico": "si",
      "grupoRotacion": "solanaceas",
      "cuadros": [
        [
          {
            "planta": "tomate",
            "plantas": 1,
            "variedad": "Cherry"
          },
          {
            "planta": "tomate",
            "plantas": 1,
            "variedad": "Chonto"
          },
          {
            "planta": "tomate",
            "plantas": 1,
            "variedad": "Cherry"
          }
        ],
        [
          {
            "planta": "albahaca",
            "plantas": 4
          },
          {
            "planta": "borraja",
            "plantas": 1
          },
          {
            "planta": "albahaca",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "tomate",
            "plantas": 1,
            "variedad": "Chonto"
          },
          {
            "planta": "ajo",
            "plantas": 9
          },
          {
            "planta": "tomate",
            "plantas": 1,
            "variedad": "Chonto"
          }
        ],
        [
          {
            "planta": "lechuga",
            "plantas": 4
          },
          {
            "planta": "cebollin",
            "plantas": 9
          },
          {
            "planta": "lechuga",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "perejil",
            "plantas": 4
          },
          {
            "planta": "calendula",
            "plantas": 1
          },
          {
            "planta": "perejil",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "zanahoria",
            "plantas": 16
          },
          {
            "planta": "cebollaLarga",
            "plantas": 4
          },
          {
            "planta": "zanahoria",
            "plantas": 16
          }
        ],
        [
          {
            "planta": "cilantro",
            "plantas": 9
          },
          {
            "planta": "albahaca",
            "plantas": 4,
            "variedad": "Morada"
          },
          {
            "planta": "cilantro",
            "plantas": 9
          }
        ],
        [
          {
            "planta": "capuchina",
            "plantas": 1
          },
          {
            "planta": "aliso",
            "plantas": 4
          },
          {
            "planta": "calendula",
            "plantas": 1
          }
        ]
      ],
      "nota": "Los 5 tomates se amarran a los arcos. La lechuga y el cilantro aprovechan su sombra."
    },
    {
      "numero": 2,
      "clave": "pimentones-ajies",
      "nombre": "Pimentones y ajíes",
      "plastico": "si",
      "grupoRotacion": "solanaceas",
      "cuadros": [
        [
          {
            "planta": "pimenton",
            "plantas": 1,
            "variedad": "Rojo"
          },
          {
            "planta": "pimenton",
            "plantas": 1,
            "variedad": "Amarillo"
          },
          {
            "planta": "pimenton",
            "plantas": 1,
            "variedad": "Rojo"
          }
        ],
        [
          {
            "planta": "albahaca",
            "plantas": 4
          },
          {
            "planta": "oregano",
            "plantas": 1
          },
          {
            "planta": "albahaca",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "aji",
            "plantas": 1,
            "variedad": "Dulce"
          },
          {
            "planta": "aji",
            "plantas": 1,
            "variedad": "Picante"
          },
          {
            "planta": "aji",
            "plantas": 1,
            "variedad": "Dulce"
          }
        ],
        [
          {
            "planta": "cebollaCabezona",
            "plantas": 9
          },
          {
            "planta": "calendula",
            "plantas": 1
          },
          {
            "planta": "cebollaCabezona",
            "plantas": 9
          }
        ],
        [
          {
            "planta": "pimenton",
            "plantas": 1
          },
          {
            "planta": "berenjena",
            "plantas": 1,
            "variedad": "Prueba"
          },
          {
            "planta": "pimenton",
            "plantas": 1
          }
        ],
        [
          {
            "planta": "zanahoria",
            "plantas": 16
          },
          {
            "planta": "perejil",
            "plantas": 4
          },
          {
            "planta": "zanahoria",
            "plantas": 16
          }
        ],
        [
          {
            "planta": "lechuga",
            "plantas": 4
          },
          {
            "planta": "cilantro",
            "plantas": 9
          },
          {
            "planta": "lechuga",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "aliso",
            "plantas": 4
          },
          {
            "planta": "capuchina",
            "plantas": 1
          },
          {
            "planta": "aliso",
            "plantas": 4
          }
        ]
      ],
      "nota": null
    },
    {
      "numero": 3,
      "clave": "pepino-frijol",
      "nombre": "Pepino y fríjol",
      "plastico": "si",
      "grupoRotacion": "cucurbitaceas",
      "cuadros": [
        [
          {
            "planta": "pepino",
            "plantas": 2
          },
          {
            "planta": "pepino",
            "plantas": 2
          },
          {
            "planta": "pepino",
            "plantas": 2
          }
        ],
        [
          {
            "planta": "eneldo",
            "plantas": 1
          },
          {
            "planta": "rabano",
            "plantas": 16
          },
          {
            "planta": "eneldo",
            "plantas": 1
          }
        ],
        [
          {
            "planta": "frijolVoluble",
            "plantas": 8
          },
          {
            "planta": "frijolVoluble",
            "plantas": 8
          },
          {
            "planta": "frijolVoluble",
            "plantas": 8
          }
        ],
        [
          {
            "planta": "lechuga",
            "plantas": 4
          },
          {
            "planta": "espinaca",
            "plantas": 9
          },
          {
            "planta": "lechuga",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "frijolArbustivo",
            "plantas": 9
          },
          {
            "planta": "frijolArbustivo",
            "plantas": 9
          },
          {
            "planta": "frijolArbustivo",
            "plantas": 9
          }
        ],
        [
          {
            "planta": "zanahoria",
            "plantas": 16
          },
          {
            "planta": "rabano",
            "plantas": 16
          },
          {
            "planta": "zanahoria",
            "plantas": 16
          }
        ],
        [
          {
            "planta": "albahaca",
            "plantas": 4
          },
          {
            "planta": "borraja",
            "plantas": 1
          },
          {
            "planta": "albahaca",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "capuchina",
            "plantas": 1
          },
          {
            "planta": "aliso",
            "plantas": 4
          },
          {
            "planta": "calendula",
            "plantas": 1
          }
        ]
      ],
      "nota": "Pepino y fríjol voluble suben por mallas en las filas 1 y 3. Sin cebolla ni ajo en este bancal."
    },
    {
      "numero": 4,
      "clave": "calabacin",
      "nombre": "Calabacín",
      "plastico": "si",
      "grupoRotacion": "cucurbitaceas",
      "cuadros": [
        [
          {
            "planta": "calabacin",
            "plantas": 1,
            "variedad": "Verde"
          },
          {
            "planta": "calabacin",
            "plantas": 0,
            "variedad": "Verde"
          },
          {
            "planta": "capuchina",
            "plantas": 1
          }
        ],
        [
          {
            "planta": "calabacin",
            "plantas": 0,
            "variedad": "Verde"
          },
          {
            "planta": "calabacin",
            "plantas": 0,
            "variedad": "Verde"
          },
          {
            "planta": "borraja",
            "plantas": 1
          }
        ],
        [
          {
            "planta": "rabano",
            "plantas": 16
          },
          {
            "planta": "frijolArbustivo",
            "plantas": 9
          },
          {
            "planta": "rabano",
            "plantas": 16
          }
        ],
        [
          {
            "planta": "calabacin",
            "plantas": 1,
            "variedad": "Amarillo"
          },
          {
            "planta": "calabacin",
            "plantas": 0,
            "variedad": "Amarillo"
          },
          {
            "planta": "calendula",
            "plantas": 1
          }
        ],
        [
          {
            "planta": "calabacin",
            "plantas": 0,
            "variedad": "Amarillo"
          },
          {
            "planta": "calabacin",
            "plantas": 0,
            "variedad": "Amarillo"
          },
          {
            "planta": "eneldo",
            "plantas": 1
          }
        ],
        [
          {
            "planta": "frijolArbustivo",
            "plantas": 9
          },
          {
            "planta": "lechuga",
            "plantas": 4
          },
          {
            "planta": "frijolArbustivo",
            "plantas": 9
          }
        ],
        [
          {
            "planta": "cilantro",
            "plantas": 9
          },
          {
            "planta": "espinaca",
            "plantas": 9
          },
          {
            "planta": "cilantro",
            "plantas": 9
          }
        ],
        [
          {
            "planta": "aliso",
            "plantas": 4
          },
          {
            "planta": "capuchina",
            "plantas": 1
          },
          {
            "planta": "aliso",
            "plantas": 4
          }
        ]
      ],
      "nota": "Cada calabacín ocupa 4 cuadros (plantas 0 = mismo calabacín). Bajo plástico entran pocas abejas: polinizar con pincel en la mañana."
    },
    {
      "numero": 5,
      "clave": "fresas-ajos",
      "nombre": "Fresas con ajos y puerros",
      "plastico": "si",
      "grupoRotacion": "fresas",
      "cuadros": [
        [
          {
            "planta": "puerro",
            "plantas": 9
          },
          {
            "planta": "puerro",
            "plantas": 9
          },
          {
            "planta": "puerro",
            "plantas": 9
          }
        ],
        [
          {
            "planta": "fresa",
            "plantas": 4
          },
          {
            "planta": "fresa",
            "plantas": 4
          },
          {
            "planta": "fresa",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "fresa",
            "plantas": 4
          },
          {
            "planta": "ajo",
            "plantas": 9
          },
          {
            "planta": "fresa",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "fresa",
            "plantas": 4
          },
          {
            "planta": "fresa",
            "plantas": 4
          },
          {
            "planta": "fresa",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "fresa",
            "plantas": 4
          },
          {
            "planta": "borraja",
            "plantas": 1
          },
          {
            "planta": "fresa",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "fresa",
            "plantas": 4
          },
          {
            "planta": "fresa",
            "plantas": 4
          },
          {
            "planta": "fresa",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "fresa",
            "plantas": 4
          },
          {
            "planta": "cebollaCabezona",
            "plantas": 9
          },
          {
            "planta": "fresa",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "tomillo",
            "plantas": 1
          },
          {
            "planta": "aliso",
            "plantas": 4
          },
          {
            "planta": "calendula",
            "plantas": 1
          }
        ]
      ],
      "nota": "Son 60 fresas. Dura 2 años. Paja debajo para que la fruta no toque la tierra."
    },
    {
      "numero": 6,
      "clave": "coles-cabeza",
      "nombre": "Coles de cabeza",
      "plastico": "no",
      "grupoRotacion": "coles",
      "cuadros": [
        [
          {
            "planta": "mostazaBlanca",
            "plantas": 9
          },
          {
            "planta": "mostazaBlanca",
            "plantas": 9
          },
          {
            "planta": "mostazaBlanca",
            "plantas": 9
          }
        ],
        [
          {
            "planta": "brocoli",
            "plantas": 1
          },
          {
            "planta": "coliflor",
            "plantas": 1
          },
          {
            "planta": "brocoli",
            "plantas": 1
          }
        ],
        [
          {
            "planta": "apio",
            "plantas": 1
          },
          {
            "planta": "eneldo",
            "plantas": 1
          },
          {
            "planta": "apio",
            "plantas": 1
          }
        ],
        [
          {
            "planta": "repollo",
            "plantas": 1,
            "variedad": "Verde"
          },
          {
            "planta": "manzanilla",
            "plantas": 1
          },
          {
            "planta": "repollo",
            "plantas": 1,
            "variedad": "Morado"
          }
        ],
        [
          {
            "planta": "cebollaCabezona",
            "plantas": 9
          },
          {
            "planta": "lechuga",
            "plantas": 4
          },
          {
            "planta": "cebollaCabezona",
            "plantas": 9
          }
        ],
        [
          {
            "planta": "coliflor",
            "plantas": 1
          },
          {
            "planta": "tomillo",
            "plantas": 1
          },
          {
            "planta": "brocoli",
            "plantas": 1
          }
        ],
        [
          {
            "planta": "remolacha",
            "plantas": 9
          },
          {
            "planta": "lechuga",
            "plantas": 4
          },
          {
            "planta": "remolacha",
            "plantas": 9
          }
        ],
        [
          {
            "planta": "capuchina",
            "plantas": 1
          },
          {
            "planta": "aliso",
            "plantas": 4
          },
          {
            "planta": "capuchina",
            "plantas": 1
          }
        ]
      ],
      "nota": "La mostaza se siembra 2 semanas antes y se arranca cuando tenga huevos o gusanos."
    },
    {
      "numero": 7,
      "clave": "coles-hoja-raices",
      "nombre": "Coles de hoja y raíces rápidas",
      "plastico": "no",
      "grupoRotacion": "coles",
      "cuadros": [
        [
          {
            "planta": "kale",
            "plantas": 1
          },
          {
            "planta": "kale",
            "plantas": 1,
            "variedad": "Morado"
          },
          {
            "planta": "kale",
            "plantas": 1
          }
        ],
        [
          {
            "planta": "eneldo",
            "plantas": 1
          },
          {
            "planta": "cebollaLarga",
            "plantas": 4
          },
          {
            "planta": "eneldo",
            "plantas": 1
          }
        ],
        [
          {
            "planta": "pakChoi",
            "plantas": 4
          },
          {
            "planta": "mizuna",
            "plantas": 4
          },
          {
            "planta": "pakChoi",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "rugula",
            "plantas": 9
          },
          {
            "planta": "aliso",
            "plantas": 4
          },
          {
            "planta": "rugula",
            "plantas": 9
          }
        ],
        [
          {
            "planta": "rabano",
            "plantas": 16
          },
          {
            "planta": "colinabo",
            "plantas": 4
          },
          {
            "planta": "rabano",
            "plantas": 16
          }
        ],
        [
          {
            "planta": "nabo",
            "plantas": 4
          },
          {
            "planta": "manzanilla",
            "plantas": 1
          },
          {
            "planta": "nabo",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "lechuga",
            "plantas": 4
          },
          {
            "planta": "cebollin",
            "plantas": 9
          },
          {
            "planta": "lechuga",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "mostazaBlanca",
            "plantas": 9
          },
          {
            "planta": "calendula",
            "plantas": 1
          },
          {
            "planta": "mostazaBlanca",
            "plantas": 9
          }
        ]
      ],
      "nota": null
    },
    {
      "numero": 8,
      "clave": "arveja-haba-raices",
      "nombre": "Arveja, haba y raíces",
      "plastico": "no",
      "grupoRotacion": "leguminosas",
      "cuadros": [
        [
          {
            "planta": "arveja",
            "plantas": 8
          },
          {
            "planta": "arveja",
            "plantas": 8
          },
          {
            "planta": "arveja",
            "plantas": 8
          }
        ],
        [
          {
            "planta": "haba",
            "plantas": 4
          },
          {
            "planta": "ajedrea",
            "plantas": 1
          },
          {
            "planta": "haba",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "zanahoria",
            "plantas": 16
          },
          {
            "planta": "zanahoria",
            "plantas": 16
          },
          {
            "planta": "zanahoria",
            "plantas": 16
          }
        ],
        [
          {
            "planta": "espinaca",
            "plantas": 9
          },
          {
            "planta": "lechuga",
            "plantas": 4
          },
          {
            "planta": "espinaca",
            "plantas": 9
          }
        ],
        [
          {
            "planta": "rabano",
            "plantas": 16
          },
          {
            "planta": "remolacha",
            "plantas": 9
          },
          {
            "planta": "rabano",
            "plantas": 16
          }
        ],
        [
          {
            "planta": "zanahoria",
            "plantas": 16,
            "variedad": "Morada"
          },
          {
            "planta": "perejil",
            "plantas": 4
          },
          {
            "planta": "zanahoria",
            "plantas": 16
          }
        ],
        [
          {
            "planta": "lechuga",
            "plantas": 4
          },
          {
            "planta": "espinaca",
            "plantas": 9
          },
          {
            "planta": "lechuga",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "calendula",
            "plantas": 1
          },
          {
            "planta": "aliso",
            "plantas": 4
          },
          {
            "planta": "calendula",
            "plantas": 1
          }
        ]
      ],
      "nota": "Al terminar, cortar la arveja y el haba al ras y dejar la raíz en la tierra: ahí queda el nitrógeno."
    },
    {
      "numero": 9,
      "clave": "ensalada-corte",
      "nombre": "Ensalada de corte continuo",
      "plastico": "enLluvias",
      "grupoRotacion": "hojas",
      "cuadros": [
        [
          {
            "planta": "acelga",
            "plantas": 4
          },
          {
            "planta": "acelga",
            "plantas": 4,
            "variedad": "Arcoíris"
          },
          {
            "planta": "acelga",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "lechuga",
            "plantas": 4,
            "variedad": "Crespa"
          },
          {
            "planta": "aliso",
            "plantas": 4
          },
          {
            "planta": "lechuga",
            "plantas": 4,
            "variedad": "Morada"
          }
        ],
        [
          {
            "planta": "espinaca",
            "plantas": 9
          },
          {
            "planta": "espinaca",
            "plantas": 9
          },
          {
            "planta": "espinaca",
            "plantas": 9
          }
        ],
        [
          {
            "planta": "rugula",
            "plantas": 9
          },
          {
            "planta": "cilantro",
            "plantas": 9
          },
          {
            "planta": "rugula",
            "plantas": 9
          }
        ],
        [
          {
            "planta": "lechuga",
            "plantas": 4,
            "variedad": "Batavia"
          },
          {
            "planta": "cebollin",
            "plantas": 9
          },
          {
            "planta": "lechuga",
            "plantas": 4,
            "variedad": "Romana"
          }
        ],
        [
          {
            "planta": "rabano",
            "plantas": 16
          },
          {
            "planta": "mizuna",
            "plantas": 4
          },
          {
            "planta": "rabano",
            "plantas": 16
          }
        ],
        [
          {
            "planta": "lechuga",
            "plantas": 4
          },
          {
            "planta": "calendula",
            "plantas": 1
          },
          {
            "planta": "lechuga",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "perejil",
            "plantas": 4
          },
          {
            "planta": "ajo",
            "plantas": 9
          },
          {
            "planta": "cilantro",
            "plantas": 9
          }
        ]
      ],
      "nota": "Sembrar una o dos filas cada 2 semanas, así siempre hay algo listo."
    },
    {
      "numero": 10,
      "clave": "cocina-antioquena",
      "nombre": "Cocina antioqueña: hogao y sancocho",
      "plastico": "si",
      "grupoRotacion": "mixto",
      "cuadros": [
        [
          {
            "planta": "tomate",
            "plantas": 1,
            "variedad": "Chonto"
          },
          {
            "planta": "tomate",
            "plantas": 1,
            "variedad": "Chonto"
          },
          {
            "planta": "tomate",
            "plantas": 1,
            "variedad": "Chonto"
          }
        ],
        [
          {
            "planta": "cebollaLarga",
            "plantas": 4
          },
          {
            "planta": "cebollaLarga",
            "plantas": 4
          },
          {
            "planta": "cebollaLarga",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "cilantro",
            "plantas": 9
          },
          {
            "planta": "aji",
            "plantas": 1,
            "variedad": "Dulce"
          },
          {
            "planta": "cilantro",
            "plantas": 9
          }
        ],
        [
          {
            "planta": "ajo",
            "plantas": 9
          },
          {
            "planta": "tomillo",
            "plantas": 1
          },
          {
            "planta": "ajo",
            "plantas": 9
          }
        ],
        [
          {
            "planta": "zanahoria",
            "plantas": 16
          },
          {
            "planta": "perejil",
            "plantas": 4
          },
          {
            "planta": "zanahoria",
            "plantas": 16
          }
        ],
        [
          {
            "planta": "cebollaLarga",
            "plantas": 4
          },
          {
            "planta": "oregano",
            "plantas": 1
          },
          {
            "planta": "cebollaLarga",
            "plantas": 4
          }
        ],
        [
          {
            "planta": "remolacha",
            "plantas": 9
          },
          {
            "planta": "apio",
            "plantas": 1
          },
          {
            "planta": "remolacha",
            "plantas": 9
          }
        ],
        [
          {
            "planta": "capuchina",
            "plantas": 1
          },
          {
            "planta": "aliso",
            "plantas": 4
          },
          {
            "planta": "calendula",
            "plantas": 1
          }
        ]
      ],
      "nota": null
    }
  ],
  "evidencia": [
    {
      "efecto": "Diversidad",
      "texto": "Una revisión de 63 estudios en 18 países encontró 38 % menos plagas y 36 % más insectos benéficos que en monocultivo.",
      "nivel": "probado",
      "fuente": "F2"
    },
    {
      "efecto": "Planta trampa",
      "texto": "Mostaza blanca junto a coliflor: unas 3 veces menos huevos de la polilla de las coles. Mejor si la mostaza es más grande que el cultivo.",
      "nivel": "probado",
      "fuente": "F4"
    },
    {
      "efecto": "Flores para benéficos",
      "texto": "Aliso entre lechugas atrae sírfidos que comen pulgones; eneldo atrae mariquitas y crisopas.",
      "nivel": "probado",
      "fuente": "F3"
    },
    {
      "efecto": "Sombra útil",
      "texto": "Lechuga, espinaca y cilantro a la sombra de tomate o fríjol.",
      "nivel": "practica",
      "fuente": null
    },
    {
      "efecto": "Olor que confunde",
      "texto": "Albahaca, cebolla, ajo y aromáticas entre cultivos.",
      "nivel": "pequeno",
      "fuente": null
    },
    {
      "efecto": "Abono verde",
      "texto": "Fríjol, arveja y haba dejan nitrógeno sobre todo para el cultivo siguiente.",
      "nivel": "probado",
      "fuente": null
    },
    {
      "efecto": "Parejas de tabla",
      "texto": "\"La zanahoria ama al tomate\", \"el fríjol odia la cebolla\": tradición sin ensayos. Se respetan porque no cuestan nada.",
      "nivel": "tradicion",
      "fuente": "F5"
    },
    {
      "efecto": "Alelopatía",
      "texto": "Girasol, hinojo y ajenjo frenan a sus vecinas: fuera de los bancales.",
      "nivel": "probado",
      "fuente": "F6"
    }
  ],
  "nivelesEvidencia": {
    "probado": "Probado",
    "practica": "Práctica común",
    "pequeno": "Efecto pequeño",
    "tradicion": "Tradición"
  },
  "babosas": [
    "Poner en cada pata una banda de cobre de unos 8 cm o una franja de grasa o vaselina, a media altura.",
    "Revisar que nada toque el bancal desde el suelo: plástico de los arcos, mangueras, ramas, la capuchina que cuelga.",
    "Trampas de cerveza enterradas en el suelo alrededor de las patas; vaciarlas a diario.",
    "Tablas en el pasillo: de día las babosas se esconden debajo y se recogen en la mañana.",
    "Recorrido de noche con linterna 2 horas después de oscurecer, sobre todo en lluvias.",
    "Cebo de fosfato férrico solo si lo anterior no alcanza, enterrado en un recipiente para que no lo coman las gallinas ni los perros.",
    "Las gallinas comen babosas: soltarlas en los pasillos, nunca sobre los bancales."
  ],
  "manejoPlastico": [
    {
      "tema": "Humedad",
      "texto": "Abrir los extremos los días de sol para que no pase de unos 30 °C y no se forme mildeo ni moho gris."
    },
    {
      "tema": "Polinización",
      "texto": "Pepino partenocárpico, sacudir las matas de tomate al mediodía y pasar pincel en el calabacín."
    },
    {
      "tema": "Riego",
      "texto": "Con plástico no llueve adentro: esos bancales se riegan aunque esté lloviendo."
    }
  ],
  "fuentes": [
    {
      "codigo": "F1",
      "titulo": "Una huerta para todos, FAO y Gobernación de Antioquia, pp. 248-250",
      "url": null
    },
    {
      "codigo": "F2",
      "titulo": "Intercropping enhances beneficial arthropods and controls pests: a systematic review and meta-analysis (2023)",
      "url": "https://www.sciencedirect.com/science/article/abs/pii/S0167880923002761"
    },
    {
      "codigo": "F3",
      "titulo": "Trap crops and insectary plants (IN922), Universidad de Florida IFAS",
      "url": "https://ask.ifas.ufl.edu/publication/IN922"
    },
    {
      "codigo": "F4",
      "titulo": "Mostaza blanca como planta trampa de la polilla de las coles en coliflor",
      "url": "https://pubmed.ncbi.nlm.nih.gov/19588477/"
    },
    {
      "codigo": "F5",
      "titulo": "Companion Plantings, Cornell Cooperative Extension",
      "url": "https://s3.amazonaws.com/assets.cce.cornell.edu/attachments/75019/Companion_Plantings.pdf"
    },
    {
      "codigo": "F6",
      "titulo": "Companion Planting, Universidad de Arizona",
      "url": "https://www.extension.arizona.edu/sites/default/files/2024-10/CompanionPlanting.pdf"
    },
    {
      "codigo": "F7",
      "titulo": "How to Control Slugs in Your Garden (EM 9155), Oregon State University",
      "url": "https://extension.oregonstate.edu/catalog/pub/em-9155-how-control-slugs-your-garden"
    },
    {
      "codigo": "F8",
      "titulo": "Pantallas térmicas en tomate bajo invernadero, Agronomía Colombiana (UNAL)",
      "url": "https://revistas.unal.edu.co/index.php/agrocol/article/view/31675"
    },
    {
      "codigo": "F9",
      "titulo": "Asociaciones y sucesiones de cultivo, Productor de traspatio para autoconsumo nivel 2, Capacítate para el empleo (Fundación Carlos Slim)",
      "url": null
    }
  ],
  "notaCiclos": "Días aproximados desde la siembra o el trasplante hasta la primera cosecha en clima frío. Corto: hasta 60 días; medio: 61 a 100; largo: más de 100. Bajo plástico pueden ser menos.",
  "efectosAsociacion": [
    {
      "clave": "acompanante",
      "nombre": "Acompañantes",
      "texto": "Plantas que mejoran el crecimiento de las que las rodean.",
      "fuente": "F9"
    },
    {
      "clave": "repelenteAtrayente",
      "nombre": "Repelentes y atrayentes",
      "texto": "Sueltan sustancias u olores que alejan plagas o atraen insectos benéficos o plagas hacia ellas.",
      "fuente": "F9"
    },
    {
      "clave": "sombrero",
      "nombre": "Sombrero",
      "texto": "Las más altas dan sombra a sus compañeras.",
      "fuente": "F9"
    },
    {
      "clave": "enraizamiento",
      "nombre": "Enraizamiento",
      "texto": "Raíces superficiales con raíces profundas: usan capas distintas de la tierra.",
      "fuente": "F9"
    },
    {
      "clave": "humedad",
      "nombre": "Humedad",
      "texto": "Plantas que piden mucha agua con otras que piden poca.",
      "fuente": "F9"
    },
    {
      "clave": "volumen",
      "nombre": "Volumen ocupado",
      "texto": "Plantas grandes con plantas pequeñas.",
      "fuente": "F9"
    },
    {
      "clave": "crecimiento",
      "nombre": "Crecimiento",
      "texto": "Plantas de crecimiento rápido con otras de crecimiento lento, para no pedir los mismos nutrientes al mismo tiempo.",
      "fuente": "F9"
    }
  ],
  "sucesiones": [
    {
      "clave": "rabano-lechuga-tomate",
      "nombre": "Rábano, lechuga y tomate",
      "pasos": [
        "rabano",
        "lechuga",
        "tomate"
      ],
      "texto": "Se siembran juntos. El rábano se cosecha antes de que estorbe a la lechuga, y la lechuga antes de que el tomate crezca y le haga sombra.",
      "fuente": "F9"
    },
    {
      "clave": "rabano-zanahoria",
      "nombre": "Rábano y zanahoria",
      "pasos": [
        "rabano",
        "zanahoria"
      ],
      "texto": "Se siembran en el mismo cuadro. El rábano nace rápido, marca la hilera y sale al mes; la zanahoria sigue sola.",
      "fuente": null
    },
    {
      "clave": "espinaca-coles",
      "nombre": "Espinaca o rúgula entre coles",
      "pasos": [
        "rugula",
        "brocoli"
      ],
      "texto": "Al trasplantar brócoli o repollo, sembrar rúgula o espinaca entre ellos: se cosecha antes de que las coles cierren.",
      "fuente": null
    },
    {
      "clave": "lechuga-pimenton",
      "nombre": "Lechuga entre pimentones",
      "pasos": [
        "lechuga",
        "pimenton"
      ],
      "texto": "La lechuga ocupa el espacio mientras el pimentón crece y sale antes de que lo cubra.",
      "fuente": null
    }
  ]
};
