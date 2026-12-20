/* datos/tipos-huerto.js
   Catálogo de tipos y subtipos de huerto: copia de datos/tipos-huerto.json como variable global.
   Es de solo lectura: la app lo lee de aquí en cada arranque y no lo guarda en la base.
   Si cambias tipos-huerto.json, copia aquí el mismo contenido. */
const TIPOS_HUERTO = [
  {
    "clave": "elevado",
    "nombre": "Huerto elevado",
    "descripcion": "Se siembra por encima del suelo, en un cajón o una mesa con tierra preparada.",
    "subtipos": [
      {
        "clave": "bancal-madera",
        "nombre": "Bancal de madera",
        "descripcion": "Cajón de tablas apoyado en el suelo y lleno de tierra preparada.",
        "disponible": true
      },
      {
        "clave": "mesa-cultivo",
        "nombre": "Mesa de cultivo",
        "descripcion": "Cajón con patas, para trabajar de pie.",
        "disponible": false
      },
      {
        "clave": "bancal-piedra",
        "nombre": "Bancal de piedra o bloque",
        "descripcion": "Muro bajo de piedra, ladrillo o bloque, lleno de tierra preparada.",
        "disponible": false
      }
    ]
  },
  {
    "clave": "suelo",
    "nombre": "Huerto en suelo",
    "descripcion": "Se siembra directamente en la tierra del terreno.",
    "subtipos": [
      {
        "clave": "surcos",
        "nombre": "Surcos",
        "descripcion": "Hileras de tierra levantada, con un canal entre ellas.",
        "disponible": false
      },
      {
        "clave": "eras",
        "nombre": "Eras",
        "descripcion": "Franjas anchas de tierra suelta, con caminos a los lados.",
        "disponible": false
      }
    ]
  },
  {
    "clave": "recipientes",
    "nombre": "Huerto en recipientes",
    "descripcion": "Cada planta o grupo crece en un recipiente que se puede mover.",
    "subtipos": [
      {
        "clave": "macetas",
        "nombre": "Macetas",
        "descripcion": "Materas de barro o plástico.",
        "disponible": false
      },
      {
        "clave": "canecas",
        "nombre": "Canecas",
        "descripcion": "Canecas o baldes reutilizados, con huecos para el drenaje.",
        "disponible": false
      },
      {
        "clave": "sacos",
        "nombre": "Sacos",
        "descripcion": "Costales o bolsas de tela llenos de tierra.",
        "disponible": false
      }
    ]
  },
  {
    "clave": "vertical",
    "nombre": "Huerto vertical",
    "descripcion": "Aprovecha la altura cuando hay poco espacio.",
    "subtipos": [
      {
        "clave": "pared",
        "nombre": "Pared",
        "descripcion": "Bolsillos, canales o materas sobre un muro.",
        "disponible": false
      },
      {
        "clave": "torre",
        "nombre": "Torre",
        "descripcion": "Columna con huecos para sembrar alrededor.",
        "disponible": false
      }
    ]
  },
  {
    "clave": "protegido",
    "nombre": "Huerto protegido",
    "descripcion": "Una cubierta cuida las plantas de la lluvia y del frío.",
    "subtipos": [
      {
        "clave": "invernadero",
        "nombre": "Invernadero",
        "descripcion": "Estructura cubierta de plástico a la que se puede entrar.",
        "disponible": false
      },
      {
        "clave": "microtunel",
        "nombre": "Microtúnel",
        "descripcion": "Arcos bajos cubiertos de plástico o malla sobre la siembra.",
        "disponible": false
      }
    ]
  }
];
