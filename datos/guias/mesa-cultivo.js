/* datos/guias/mesa-cultivo.js
   Guía de la mesa de cultivo (manual del huerto elevado sobre patas): copia de datos/guias/mesa-cultivo.json.
   Es de solo lectura y no va en la base. Si cambias mesa-cultivo.json, copia aquí el mismo contenido. */
const GUIA_MESA_CULTIVO = {
  "subtipo": "mesa-cultivo",
  "carpetaImagenes": "imagenes/guias/mesa-cultivo/",
  "portada": {
    "titulo": "Huerto elevado",
    "subtitulo": "Sobre patas, a la altura de la cintura · Manual paso a paso",
    "imagen": {
      "imagen": "portada.jpg",
      "ancho": 1360,
      "alto": 935,
      "alt": "Cajón de madera sobre patas, lleno de hortalizas, junto a una casa de campo"
    }
  },
  "introduccion": [
    {
      "tipo": "subtitulo",
      "texto": "Cómo leer este manual"
    },
    {
      "tipo": "parrafo",
      "texto": "Está pensado para tenerlo a mano mientras construyes. Cada paso trae su ilustración y lo que necesitas.",
      "estilo": "normal"
    },
    {
      "tipo": "leyenda",
      "items": [
        {
          "estilo": "recomendacion",
          "muestra": "Finca",
          "texto": "Los recuadros verdes son adaptaciones para tu finca (clima frío, lluvias, babosas, gallinaza). No vienen de las fuentes."
        },
        {
          "estilo": "advertencia",
          "muestra": "!",
          "texto": "Los recuadros naranja son advertencias."
        }
      ]
    },
    {
      "tipo": "referencia",
      "titulo": "El bancal de referencia",
      "datos": [
        {
          "valor": "2,4 m",
          "nombre": "largo"
        },
        {
          "valor": "0,9 m",
          "nombre": "ancho"
        },
        {
          "valor": "95 cm",
          "nombre": "altura del borde"
        },
        {
          "valor": "30 cm",
          "nombre": "de tierra"
        }
      ],
      "texto": "Hecho para una persona de 1,70 m: se siembra de pie, sin agacharse. Lleva 0,65 m³ de relleno y 6 patas."
    }
  ],
  "secciones": [
    {
      "clave": "que-es",
      "numero": 1,
      "titulo": "Qué es y por qué conviene",
      "tituloIndice": null,
      "bloques": [
        {
          "tipo": "parrafo",
          "texto": "Es un **cajón de madera sobre patas**, con fondo de listones que deja escurrir el agua. Se rellena por capas y se cultiva de pie, con el borde a la altura de la cintura.",
          "estilo": "principal"
        },
        {
          "tipo": "figura",
          "imagen": "corte.jpg",
          "ancho": 1360,
          "alto": 935,
          "alt": "Corte de un cajón de madera sobre patas, lleno por capas y con hortalizas encima",
          "pie": null,
          "estilo": null,
          "etiquetas": []
        },
        {
          "tipo": "columnas",
          "columnas": [
            [
              {
                "tipo": "subtitulo",
                "texto": "Ventajas"
              },
              {
                "tipo": "lista",
                "estilo": "puntos",
                "items": [
                  "**Cero agacharse:** se siembra, se desyerba y se cosecha de pie.",
                  "Drena muy bien, clave con las lluvias de Montebello.",
                  "Las babosas, las arrieras y las gallinas llegan mucho menos a las plantas.",
                  "Se puede poner sobre suelo duro, pedregoso o en pendiente.",
                  "La repisa de abajo guarda herramientas: la lámina de drenaje la mantiene seca."
                ]
              }
            ],
            [
              {
                "tipo": "subtitulo",
                "texto": "Lo que cambia frente al bancal de piso"
              },
              {
                "tipo": "lista",
                "estilo": "puntos",
                "items": [
                  "**Pesa mucho:** la estructura debe ser fuerte (sección 11).",
                  "Menos tierra (30 cm): se seca más rápido y se riega más seguido.",
                  "No hay cartón ni troncos: el fondo es geotextil y ramitas finas.",
                  "Las lombrices no suben del suelo: se ponen a mano (sección 5).",
                  "**El agua que sobra cae por debajo:** una lámina inclinada la lleva a un balde y se vuelve abono líquido."
                ]
              }
            ]
          ]
        }
      ]
    },
    {
      "clave": "medidas",
      "numero": 2,
      "titulo": "Diseño y medidas",
      "tituloIndice": null,
      "bloques": [
        {
          "tipo": "figura",
          "imagen": "medidas.jpg",
          "ancho": 1360,
          "alto": 977,
          "alt": "Persona de pie junto al cajón sobre patas, con sus medidas marcadas",
          "pie": null,
          "estilo": "medidas",
          "cotas": [
            {
              "texto": "1,70 m",
              "desde": [
                0.2056,
                0.6691
              ],
              "hasta": [
                0.1974,
                0.2681
              ]
            },
            {
              "texto": "95 cm",
              "desde": [
                0.7929,
                0.7646
              ],
              "hasta": [
                0.7988,
                0.477
              ]
            },
            {
              "texto": "2,4 m",
              "desde": [
                0.2812,
                0.459
              ],
              "hasta": [
                0.7487,
                0.4753
              ]
            },
            {
              "texto": "30 cm",
              "desde": [
                0.7538,
                0.5664
              ],
              "hasta": [
                0.7554,
                0.4755
              ]
            }
          ],
          "etiquetas": [
            {
              "titulo": "Codo ~1,07 m",
              "detalle": "las manos trabajan justo encima",
              "punto": [
                0.243,
                0.4181
              ],
              "recuadro": [
                0.0287,
                0.1566
              ]
            },
            {
              "titulo": "Repisa",
              "detalle": "opcional",
              "punto": [
                0.6181,
                0.6663
              ],
              "recuadro": [
                0.6625,
                0.6745
              ]
            }
          ]
        },
        {
          "tipo": "tabla",
          "columnas": [
            "Medida",
            "Valor",
            "Por qué"
          ],
          "filas": [
            [
              "Altura del borde",
              "**95 cm** (90 a 100)",
              "A la cintura de una persona de 1,70 m, unos 10 a 15 cm por debajo del codo: la altura cómoda para trabajar con las manos de pie."
            ],
            [
              "Ancho",
              "**0,9 m**",
              "De pie se alcanza menos que de rodillas: 45 cm desde cada lado. Contra una pared, máximo 60 cm."
            ],
            [
              "Profundidad de tierra",
              "**30 cm**",
              "Sirve para casi todo. Menos de 20 cm se seca muy rápido."
            ],
            [
              "Largo",
              "2,4 m",
              "Tablas comerciales sin cortar y 6 patas. Más largo, más patas cada 1,2 m."
            ],
            [
              "Pasillos",
              "60 a 70 cm",
              "Pasa la carretilla."
            ]
          ]
        },
        {
          "tipo": "subtitulo",
          "texto": "Dónde ubicarlo"
        },
        {
          "tipo": "lista",
          "estilo": "puntos",
          "items": [
            "De 6 a 8 horas de sol directo, lado largo de norte a sur.",
            "Suelo firme y lo más plano posible: lleno no se puede mover.",
            "Cerca de una llave o manguera. Nunca debajo de un árbol."
          ]
        }
      ]
    },
    {
      "clave": "materiales",
      "numero": 3,
      "titulo": "Materiales y lista de compras",
      "tituloIndice": null,
      "bloques": [
        {
          "tipo": "subtitulo",
          "texto": "Madera: elige una"
        },
        {
          "tipo": "tabla",
          "columnas": [
            "Material",
            "A favor",
            "Ojo con"
          ],
          "filas": [
            [
              "**Pino pátula inmunizado**",
              "El más fácil de conseguir y barato",
              "Sin inmunizar se pudre rápido. Prefiere tratamiento con cobre (ACQ); si es CCA, fórralo por dentro. Úsalo en el cajón, no en las patas."
            ],
            [
              "**Ciprés**",
              "Común en clima frío, aguanta la humedad mejor que el pátula",
              "Inmunízalo igual. Buena opción para las tablas del cajón."
            ],
            [
              "**Eucalipto inmunizado**",
              "Duro y económico, aguanta el peso",
              "Pesado de trabajar. Lo mejor para patas y travesaños."
            ],
            [
              "**Guadua inmunizada**",
              "Barata, local y de aspecto rústico",
              "Sirve para las paredes del cajón, no para cargar el peso."
            ],
            [
              "**Teca, chanul, guayacán, sapán o nazareno**",
              "Casi no se pudren",
              "Caras. Exige salvoconducto, porque algunas tienen restricciones (también el abarco)."
            ],
            [
              "**Pino sin tratar**",
              "Barato",
              "Dura pocos años con humedad. No lo uses en patas ni travesaños."
            ]
          ]
        },
        {
          "tipo": "recomendacion",
          "titulo": "Recomendación para la finca",
          "texto": "Ciprés o pátula inmunizado para el cajón, y eucalipto inmunizado para las patas."
        },
        {
          "tipo": "grupo",
          "titulo": "Cómo inmunizar la madera",
          "plegable": true,
          "bloques": [
            {
              "tipo": "parrafo",
              "texto": "**Lo mejor:** comprarla ya inmunizada en depósito, por vacío-presión. Pide que sea con sales de cobre (ACQ o CCB) y que esté seca.",
              "estilo": "normal"
            },
            {
              "tipo": "parrafo",
              "texto": "**Si la inmunizas tú:**",
              "estilo": "normal"
            },
            {
              "tipo": "lista",
              "estilo": "numerada",
              "items": [
                "**Seca la madera:** que esté seca al tacto y sin corteza.",
                "**Corta y perfora primero:** después del tratamiento, cada corte nuevo queda sin protección.",
                "**Prepara la mezcla:** usa un inmunizante para madera a base de cobre o boro, en la dosis de la etiqueta. Usa guantes, gafas y tapabocas.",
                "**Aplica:** sumerge las patas y los travesaños 24 a 48 horas en una caneca con la mezcla. Las tablas llevan 2 o 3 manos con brocha, con más producto en los cortes y las puntas.",
                "**Deja secar:** de 1 a 2 semanas a la sombra, con aire alrededor.",
                "**Sella:** dale 2 manos de aceite de linaza o una pintura para exteriores, sobre todo en lo que toca el suelo.",
                "**Forra por dentro:** pon plástico grueso o geotextil entre la madera y la tierra."
              ]
            },
            {
              "tipo": "advertencia",
              "titulo": "Advertencia",
              "texto": "No uses ACPM, aceite quemado ni creosota. Contaminan la tierra donde vas a sembrar comida."
            }
          ]
        },
        {
          "tipo": "columnas",
          "columnas": [
            [
              {
                "tipo": "subtitulo",
                "texto": "Estructura · 2,4 × 0,9 m, borde a 95 cm"
              },
              {
                "tipo": "lista",
                "estilo": "compras",
                "items": [
                  "**6** patas de 9 × 9 cm × 90 cm",
                  "**6** bloques o adoquines de concreto de 20 × 20 cm",
                  "**2** largueros de 5 × 10 cm × 2,4 m",
                  "**7** travesaños de 5 × 10 cm × 0,9 m (uno cada 40 cm)",
                  "**22** listones de 10 × 2 cm × 0,9 m para el fondo",
                  "**4** tablas de 15 cm × 4 cm × 2,4 m y **4** de 15 cm × 4 cm × 0,96 m (paredes, 2 hileras). Mínimo 2,5 cm de grueso; 4 cm no se pandea con la tierra mojada.",
                  "**2** rieles de 4 × 7 cm × 2,4 m y **2** de 0,98 m (abajo)",
                  "**12** escuadras de 4 × 4 cm × 35 cm, cortadas a 45°",
                  "**12** pernos de ½\" × 6\" con tuerca (largueros a patas)",
                  "**~150** tornillos galvanizados de 2½\" y 3\"",
                  "Geotextil no tejido o polisombra: 2,6 × 1,1 m",
                  "Plástico negro grueso para las paredes: ~2,2 m²",
                  "**Drenaje:** lámina lisa (teja plástica o policarbonato) de 2,6 × 0,9 m, 2 listones de 4 × 4 cm × 2,4 m, 1 m de tubo PVC de 3\" abierto como canal, bajante de 1½\" y balde de 20 L"
                ]
              }
            ],
            [
              {
                "tipo": "subtitulo",
                "texto": "Relleno (0,65 m³)"
              },
              {
                "tipo": "lista",
                "estilo": "compras",
                "items": [
                  "Ramitas finas o chips de poda: ~0,09 m³",
                  "Hojas secas y pasto: ~0,1 m³",
                  "Abono maduro (gallinaza compostada): **~3 bultos**",
                  "Tierra negra: **~6 bultos** de 25 kg",
                  "Compost: **~6 bultos** de 25 kg",
                  "Cascarilla de arroz quemada: **~2 bultos**",
                  "Humus de lombriz: **~30 kg**",
                  "Paja o pasto seco para cubrir"
                ]
              },
              {
                "tipo": "subtitulo",
                "texto": "Herramientas"
              },
              {
                "tipo": "fichas",
                "estilo": "herramientas",
                "items": [
                  "Taladro",
                  "Brocas de ½\" y 3 mm",
                  "Serrucho o sierra",
                  "Llave 19 mm",
                  "Escuadra",
                  "Metro",
                  "Nivel",
                  "Pala",
                  "Estacas y cuerda",
                  "Grapadora"
                ]
              }
            ]
          ]
        }
      ]
    },
    {
      "clave": "construccion",
      "numero": 4,
      "titulo": "Construcción paso a paso",
      "tituloIndice": null,
      "bloques": [
        {
          "tipo": "figura",
          "imagen": "bases.jpg",
          "ancho": 1360,
          "alto": 935,
          "alt": "Terreno marcado con estacas y cuerda, con seis bloques de concreto nivelados",
          "pie": null,
          "estilo": "recuadros",
          "etiquetas": [
            {
              "titulo": "Bloque de concreto",
              "detalle": "bajo cada pata",
              "punto": [
                0.2919,
                0.4307
              ],
              "recuadro": [
                0.0287,
                0.5433
              ]
            },
            {
              "titulo": "Regla y nivel",
              "detalle": "todos a la misma altura",
              "punto": [
                0.5425,
                0.5574
              ],
              "recuadro": [
                0.6015,
                0.6802
              ]
            },
            {
              "titulo": "Cuerda",
              "detalle": "marca el rectángulo",
              "punto": [
                0.515,
                0.3445
              ],
              "recuadro": [
                0.2316,
                0.1251
              ]
            }
          ]
        },
        {
          "tipo": "pasos",
          "items": [
            {
              "numero": 1,
              "titulo": "Marca el sitio",
              "parrafos": [
                "Estacas y cuerda en un rectángulo de 2,4 × 0,9 m, con el lado largo de norte a sur. Mide las dos diagonales: si son iguales, está en escuadra."
              ]
            },
            {
              "numero": 2,
              "titulo": "Asienta los 6 bloques",
              "parrafos": [
                "Uno en cada esquina y dos en el centro de los lados largos. Quita el pasto, apisona la tierra y pon arena debajo. Con una regla y un nivel déjalos todos a la misma altura. Así la madera no toca la tierra húmeda."
              ]
            },
            {
              "numero": 3,
              "titulo": "Corta las piezas",
              "parrafos": [
                "Todas de una vez, con la lista de la sección 3. Pinta las puntas cortadas con protector."
              ]
            }
          ]
        },
        {
          "tipo": "figura",
          "imagen": "armado.jpg",
          "ancho": 1360,
          "alto": 935,
          "alt": "Estructura del cajón sobre patas, sin las paredes",
          "pie": null,
          "estilo": "recuadros",
          "etiquetas": [
            {
              "titulo": "Pata 9 × 9 cm",
              "detalle": "de 90 cm, sobre el bloque",
              "punto": [
                0.283,
                0.4632
              ],
              "recuadro": [
                0.0287,
                0.5326
              ]
            },
            {
              "titulo": "Larguero 5 × 10",
              "detalle": "con pernos a las patas",
              "punto": [
                0.322,
                0.4507
              ],
              "recuadro": [
                0.0287,
                0.2096
              ]
            },
            {
              "titulo": "Travesaño",
              "detalle": "cada 40 cm",
              "punto": [
                0.6159,
                0.5037
              ],
              "recuadro": [
                0.675,
                0.2417
              ]
            },
            {
              "titulo": "Escuadra a 45°",
              "detalle": "no deja que se ladee",
              "punto": [
                0.5258,
                0.5956
              ],
              "recuadro": [
                0.5919,
                0.7187
              ]
            },
            {
              "titulo": "Riel inferior",
              "detalle": "a 22 cm, sostiene la repisa",
              "punto": [
                0.464,
                0.6201
              ],
              "recuadro": [
                0.1074,
                0.7647
              ]
            }
          ]
        },
        {
          "tipo": "pasos",
          "items": [
            {
              "numero": 4,
              "titulo": "Arma los dos costados",
              "parrafos": [
                "En el piso, une 3 patas con un larguero (su borde de arriba a 32 cm del tope de la pata) usando 2 pernos por pata, y con el riel inferior a unos 20 cm del suelo."
              ]
            },
            {
              "numero": 5,
              "titulo": "Levanta y une",
              "parrafos": [
                "Para los costados sobre los bloques y únelos con los 7 travesaños sobre los largueros y con los rieles de los extremos. Revisa nivel y escuadra (diagonales iguales). Pon las escuadras a 45° en cada pata."
              ]
            }
          ]
        },
        {
          "tipo": "figura",
          "imagen": "fondo.jpg",
          "ancho": 1360,
          "alto": 935,
          "alt": "Fondo de listones con geotextil encima y paredes forradas con plástico negro",
          "pie": null,
          "estilo": "recuadros",
          "etiquetas": [
            {
              "titulo": "Listones del fondo",
              "detalle": "1 cm de separación",
              "punto": [
                0.6658,
                0.5865
              ],
              "recuadro": [
                0.6897,
                0.3455
              ]
            },
            {
              "titulo": "Geotextil o polisombra",
              "detalle": "deja pasar el agua",
              "punto": [
                0.3899,
                0.4306
              ],
              "recuadro": [
                0.0287,
                0.554
              ]
            },
            {
              "titulo": "Plástico negro",
              "detalle": "solo en las paredes",
              "punto": [
                0.3443,
                0.3029
              ],
              "recuadro": [
                0.039,
                0.062
              ]
            }
          ]
        },
        {
          "tipo": "pasos",
          "items": [
            {
              "numero": 6,
              "titulo": "Fondo y paredes",
              "parrafos": [
                "Atornilla los listones sobre los travesaños, separados 1 cm para que escurra el agua. Luego las paredes: 2 hileras de tablas de 15 cm × 4 cm de grueso atornilladas a las patas, que sobresalen 30 cm por encima del fondo."
              ]
            },
            {
              "numero": 7,
              "titulo": "Forra",
              "parrafos": [
                "Plástico grueso por dentro de las paredes, **sin tapar el fondo**. Encima de los listones, el geotextil o la polisombra, subido 5 cm por las paredes y grapado: no deja salir la tierra y sí el agua."
              ]
            },
            {
              "numero": 8,
              "titulo": "Prueba antes de llenar",
              "parrafos": [
                "Súbete con cuidado o carga dos bultos en el centro: no debe moverse ni sonar. Si se mueve, refuerza las escuadras. Si vas a poner la torre de lombrices, ubícala ahora (sección 5)."
              ]
            }
          ]
        },
        {
          "tipo": "figura",
          "imagen": "drenaje.jpg",
          "ancho": 1360,
          "alto": 935,
          "alt": "Lámina inclinada bajo el cajón, canal de PVC y balde",
          "pie": null,
          "estilo": "recuadros",
          "etiquetas": [
            {
              "titulo": "Lámina inclinada",
              "detalle": "baja 10 cm en 2,4 m (4 %)",
              "punto": [
                0.4372,
                0.5318
              ],
              "recuadro": [
                0.0882,
                0.2588
              ]
            },
            {
              "titulo": "Canal de PVC",
              "detalle": "recoge en la punta baja",
              "punto": [
                0.8017,
                0.5677
              ],
              "recuadro": [
                0.7081,
                0.3059
              ]
            },
            {
              "titulo": "Balde de 20 L",
              "detalle": "el lixiviado",
              "punto": [
                0.8036,
                0.6706
              ],
              "recuadro": [
                0.7801,
                0.7401
              ]
            },
            {
              "titulo": "Soporte inclinado",
              "detalle": "atornillado a las patas",
              "punto": [
                0.2509,
                0.5342
              ],
              "recuadro": [
                0.3978,
                0.6781
              ]
            },
            {
              "titulo": "Repisa seca",
              "detalle": null,
              "punto": [
                0.1935,
                0.5991
              ],
              "recuadro": [
                0.0088,
                0.6898
              ]
            }
          ]
        },
        {
          "tipo": "pasos",
          "items": [
            {
              "numero": 9,
              "titulo": "Instala la bandeja de drenaje",
              "parrafos": [
                "El agua que sobra sale por los listones y cae. Atornilla por dentro de las patas dos listones inclinados: a 47 cm del suelo en un extremo y a 37 cm en el otro. Encima va la lámina lisa con bordes de 4 cm, y en la punta baja el canal de PVC con su bajante al balde."
              ]
            }
          ]
        },
        {
          "tipo": "columnas",
          "columnas": [
            [
              {
                "tipo": "advertencia",
                "titulo": "La repisa se moja sin bandeja",
                "texto": "Sin la lámina, cada riego y cada aguacero gotean sobre la repisa. No guardes ahí herramientas que se oxiden ni bultos de abono."
              }
            ],
            [
              {
                "tipo": "recomendacion",
                "titulo": "Recomendación para la finca",
                "texto": "**Aprovecha el lixiviado:** lo que cae al balde, sobre todo con la torre de lombrices, es abono líquido. Úsalo rebajado 1 a 10 con agua, en los siguientes días, y lava el balde cada semana."
              }
            ]
          ]
        }
      ]
    },
    {
      "clave": "lombrices",
      "numero": 5,
      "titulo": "Torre de lombrices",
      "tituloIndice": null,
      "bloques": [
        {
          "tipo": "parrafo",
          "texto": "Un balde con huecos metido en el cajón, donde las lombrices convierten los restos de cocina en abono y lo reparten solas. En el cajón con patas es **aún más útil**: las lombrices no pueden subir del suelo.",
          "estilo": "principal"
        },
        {
          "tipo": "figura",
          "imagen": "torre.jpg",
          "ancho": 1190,
          "alto": 1190,
          "alt": "Balde perforado con un tubo de PVC, apoyado en el fondo del cajón",
          "pie": null,
          "estilo": "recuadros",
          "etiquetas": [
            {
              "titulo": "Tubo PVC 3-4\"",
              "detalle": "pegado a la tapa",
              "punto": [
                0.2114,
                0.2924
              ],
              "recuadro": [
                0.0899,
                0.2294
              ]
            },
            {
              "titulo": "Tapa del balde",
              "detalle": null,
              "punto": [
                0.1853,
                0.511
              ],
              "recuadro": [
                0.0899,
                0.4899
              ]
            },
            {
              "titulo": "Muchos huecos",
              "detalle": "paredes y fondo",
              "punto": [
                0.2215,
                0.6137
              ],
              "recuadro": [
                0.0899,
                0.6176
              ]
            },
            {
              "titulo": "Apoyado en el fondo",
              "detalle": "el tubo sobresale",
              "punto": [
                0.7852,
                0.6215
              ],
              "recuadro": [
                0.6025,
                0.7353
              ]
            }
          ]
        },
        {
          "tipo": "pasos",
          "items": [
            {
              "numero": 1,
              "titulo": "Balde bajo",
              "parrafos": [
                "Uno de 8 a 10 litros, de unos 24 cm de alto, para que quepa en los 30 cm del cajón."
              ]
            },
            {
              "numero": 2,
              "titulo": "Perfora y pega el tubo",
              "parrafos": [
                "Huecos de 2 cm en las paredes y el fondo. Tubo PVC sellado en la tapa con soldadura PVC."
              ]
            },
            {
              "numero": 3,
              "titulo": "Ubícalo antes de rellenar",
              "parrafos": [
                "Sobre el geotextil, en el centro, con el tubo por encima de la tierra."
              ]
            },
            {
              "numero": 4,
              "titulo": "Aliméntalo",
              "parrafos": [
                "Restos de cocina por el tubo y un puñado de lombriz roja californiana."
              ]
            }
          ]
        },
        {
          "tipo": "recomendacion",
          "titulo": "Recomendación para la finca",
          "texto": "Uno por cajón basta. Tapa el tubo con malla contra lluvia, ratas y moscas. Sin cítricos, carne, lácteos ni aceite."
        }
      ]
    },
    {
      "clave": "relleno",
      "numero": 6,
      "titulo": "Relleno por capas",
      "tituloIndice": null,
      "bloques": [
        {
          "tipo": "parrafo",
          "texto": "Es la misma \"lasaña\" del bancal de piso, pero **más delgada y liviana**: sin troncos ni cartón, para no cargar la estructura.",
          "estilo": "principal"
        },
        {
          "tipo": "figura",
          "imagen": "capas.jpg",
          "ancho": 1105,
          "alto": 1530,
          "alt": "Capas del relleno vistas por separado, de la cobertura arriba al cajón abajo",
          "pie": null,
          "estilo": "columna",
          "lado": "derecha",
          "etiquetas": [
            {
              "titulo": "Cobertura",
              "detalle": "paja o pasto seco · 2-3 cm",
              "punto": [
                0.7325,
                0.3395
              ]
            },
            {
              "titulo": "Capa de cultivo",
              "detalle": "tierra + compost + cascarilla · 16 cm",
              "punto": [
                0.7282,
                0.4137
              ]
            },
            {
              "titulo": "Abono maduro",
              "detalle": "3 cm",
              "punto": [
                0.7245,
                0.4786
              ]
            },
            {
              "titulo": "Hojas y pasto",
              "detalle": "5 cm",
              "punto": [
                0.721,
                0.5382
              ]
            },
            {
              "titulo": "Ramitas o chips",
              "detalle": "4 cm",
              "punto": [
                0.7176,
                0.598
              ]
            },
            {
              "titulo": "Geotextil",
              "detalle": null,
              "punto": [
                0.7147,
                0.648
              ]
            },
            {
              "titulo": "Cajón sobre patas",
              "detalle": null,
              "punto": [
                0.718,
                0.7291
              ]
            }
          ]
        },
        {
          "tipo": "figura",
          "imagen": "corte.jpg",
          "ancho": 1360,
          "alto": 935,
          "alt": "Corte del cajón lleno, con sus capas por dentro",
          "pie": "Corte del cajón lleno: así queda por dentro.",
          "estilo": "columna",
          "lado": "izquierda",
          "etiquetas": [
            {
              "titulo": "Cobertura",
              "detalle": null,
              "punto": [
                0.3057,
                0.3136
              ]
            },
            {
              "titulo": "Cultivo",
              "detalle": null,
              "punto": [
                0.3076,
                0.3764
              ]
            },
            {
              "titulo": "Abono",
              "detalle": null,
              "punto": [
                0.3095,
                0.4413
              ]
            },
            {
              "titulo": "Hojas",
              "detalle": null,
              "punto": [
                0.3103,
                0.4683
              ]
            },
            {
              "titulo": "Ramitas",
              "detalle": null,
              "punto": [
                0.3112,
                0.4984
              ]
            },
            {
              "titulo": "Geotextil",
              "detalle": null,
              "punto": [
                0.3116,
                0.513
              ]
            },
            {
              "titulo": "Listones",
              "detalle": null,
              "punto": [
                0.3119,
                0.5209
              ]
            }
          ]
        },
        {
          "tipo": "tabla",
          "columnas": [
            "Capa",
            "Grosor",
            "Qué lleva",
            "Para qué"
          ],
          "filas": [
            [
              "Fondo",
              "4 cm",
              "Ramitas finas, chips de poda",
              "Drena y guarda algo de humedad"
            ],
            [
              "Intermedia",
              "5 cm",
              "Hojas secas y pasto (2 de hojas por 1 de pasto)",
              "Alimenta la vida del suelo"
            ],
            [
              "Abono",
              "3 cm",
              "Estiércol maduro o compost",
              "Nutrientes de fondo"
            ],
            [
              "Cultivo",
              "16 cm",
              "Tierra negra + compost + cascarilla quemada (2 : 2 : 1), humus encima",
              "Aquí viven las raíces; la cascarilla la aligera"
            ],
            [
              "Cobertura",
              "2-3 cm",
              "Paja, pasto seco, hojas picadas",
              "Guarda humedad, frena malezas"
            ]
          ]
        },
        {
          "tipo": "columnas",
          "columnas": [
            [
              {
                "tipo": "lista",
                "estilo": "puntos",
                "items": [
                  "Con la torre ya fijada en el centro, rellena las capas alrededor, sin tapar su boca.",
                  "**Moja cada capa** al ponerla.",
                  "Nada de troncos ni piedras: pesan y no hacen falta.",
                  "No rellenes solo con tierra: pesa el doble y se compacta."
                ]
              }
            ],
            [
              {
                "tipo": "advertencia",
                "titulo": "Se va a hundir",
                "texto": "En las primeras semanas el relleno baja unos centímetros. Complétalo con compost y deja 2 dedos libres arriba."
              }
            ]
          ]
        }
      ]
    },
    {
      "clave": "riego",
      "numero": 7,
      "titulo": "Riego",
      "tituloIndice": null,
      "bloques": [
        {
          "tipo": "figura",
          "imagen": "riego.jpg",
          "ancho": 1360,
          "alto": 935,
          "alt": "Cajón con tres mangueras de goteo y un programador en la llave",
          "pie": null,
          "estilo": "recuadros",
          "etiquetas": [
            {
              "titulo": "3 líneas de 16 mm",
              "detalle": "separadas 25 cm",
              "punto": [
                0.5663,
                0.4912
              ],
              "recuadro": [
                0.6544,
                0.6139
              ]
            },
            {
              "titulo": "Goteros cada 30 cm",
              "detalle": "intercalados",
              "punto": [
                0.632,
                0.4782
              ],
              "recuadro": [
                0.6897,
                0.2053
              ]
            },
            {
              "titulo": "Programador",
              "detalle": "(opcional)",
              "punto": [
                0.3117,
                0.4233
              ],
              "recuadro": [
                0.0846,
                0.5251
              ]
            }
          ]
        },
        {
          "tipo": "columnas",
          "columnas": [
            [
              {
                "tipo": "subtitulo",
                "texto": "Cómo regar"
              },
              {
                "tipo": "lista",
                "estilo": "puntos",
                "items": [
                  "Regadera o manguera con boquilla de ducha, o goteo, que ahorra hasta un 50 % de agua.",
                  "**Prueba del dedo:** mételo 5 cm; si está seco, riega.",
                  "Con 30 cm de tierra y aire por debajo se seca rápido: revisa cada día en tiempo seco.",
                  "Riega hasta humedecer, no hasta que gotee: lo que sobra baja a la bandeja y al balde.",
                  "Agua lluvia en canecas con filtro, nunca de techos de asbesto."
                ]
              }
            ],
            [
              {
                "tipo": "recomendacion",
                "titulo": "Recomendación para la finca",
                "texto": "En temporada de lluvias casi no hay que regar: el agua sobrante sale por el fondo y llena el balde. Vacíalo después de cada aguacero."
              },
              {
                "tipo": "nota",
                "titulo": "Goteo bajo la paja",
                "texto": "Las mangueras sobre la tierra y debajo de la paja: la humedad dura más y casi no salen malezas."
              }
            ]
          ]
        }
      ]
    },
    {
      "clave": "cubierta",
      "numero": 8,
      "titulo": "Cubierta con arcos",
      "tituloIndice": "Cubierta con arcos (mini invernadero)",
      "bloques": [
        {
          "tipo": "parrafo",
          "texto": "Con malla protege de pájaros e insectos; con plástico transparente se vuelve un **mini invernadero**, muy útil en clima frío.",
          "estilo": "principal"
        },
        {
          "tipo": "figura",
          "imagen": "arcos.jpg",
          "ancho": 1360,
          "alto": 935,
          "alt": "Cajón con arcos de PVC cubiertos de plástico transparente",
          "pie": null,
          "estilo": "recuadros",
          "etiquetas": [
            {
              "titulo": "Arco de PVC ½\"",
              "detalle": "largo = 2 × ancho",
              "punto": [
                0.3493,
                0.2718
              ],
              "recuadro": [
                0.0654,
                0.1166
              ]
            },
            {
              "titulo": "Plástico transparente",
              "detalle": "o malla",
              "punto": [
                0.3889,
                0.3326
              ],
              "recuadro": [
                0.5066,
                0.0599
              ]
            },
            {
              "titulo": "Manga de PVC 1\"",
              "detalle": "atornillada por dentro",
              "punto": [
                0.6263,
                0.6004
              ],
              "recuadro": [
                0.6985,
                0.723
              ]
            }
          ]
        },
        {
          "tipo": "pasos",
          "items": [
            {
              "numero": 1,
              "titulo": "Mangas",
              "parrafos": [
                "Tubo PVC rígido de 1\" de 25 cm, atornillado con abrazaderas por dentro de los lados largos, uno frente al otro, cada 70 a 80 cm."
              ]
            },
            {
              "numero": 2,
              "titulo": "Arcos",
              "parrafos": [
                "Tubo flexible de ½\" del **doble del ancho** (1,8 m para 0,9 m), doblado y con las puntas en las mangas."
              ]
            },
            {
              "numero": 3,
              "titulo": "Cubierta",
              "parrafos": [
                "Malla o plástico encima, sujeto con pinzas. A esta altura el viento pega más: amárralo bien a las patas."
              ]
            }
          ]
        },
        {
          "tipo": "recomendacion",
          "titulo": "Recomendación para la finca",
          "texto": "Con plástico puedes sembrar tomate cherry, pimentón o pepino. Abre los lados en días de sol para que no se cocine adentro ni se llene de hongos."
        }
      ]
    },
    {
      "clave": "siembra",
      "numero": 9,
      "titulo": "Siembra",
      "tituloIndice": null,
      "bloques": [
        {
          "tipo": "figura",
          "imagen": "siembra.jpg",
          "ancho": 1190,
          "alto": 646,
          "alt": "Cajón visto desde arriba, con tomate, lechuga, coles, cebolla y caléndula",
          "pie": "Vista desde arriba: un arreglo posible para el cajón de 2,4 × 0,9 m.",
          "estilo": "recuadros",
          "etiquetas": [
            {
              "titulo": "Altas al norte",
              "detalle": "tomate cherry con tutor",
              "punto": [
                0.1842,
                0.3326
              ],
              "recuadro": [
                0.0294,
                0.0186
              ]
            },
            {
              "titulo": "Hoja al centro",
              "detalle": "lechuga",
              "punto": [
                0.2895,
                0.5133
              ],
              "recuadro": [
                0.0294,
                0.4288
              ]
            },
            {
              "titulo": "Coles",
              "detalle": "repollo, brócoli",
              "punto": [
                0.5,
                0.6746
              ],
              "recuadro": [
                0.5504,
                0.791
              ]
            },
            {
              "titulo": "Caléndula",
              "detalle": "aleja plagas",
              "punto": [
                0.8789,
                0.7198
              ],
              "recuadro": [
                0.6437,
                0.4025
              ]
            },
            {
              "titulo": "Cebolla",
              "detalle": "al borde",
              "punto": [
                0.3421,
                0.6939
              ],
              "recuadro": [
                0.1126,
                0.8096
              ]
            }
          ]
        },
        {
          "tipo": "columnas",
          "columnas": [
            [
              {
                "tipo": "subtitulo",
                "texto": "Al sembrar"
              },
              {
                "tipo": "lista",
                "estilo": "puntos",
                "items": [
                  "Hueco un poco más grande que el pan de tierra; rellena con **compost**, nunca con estiércol.",
                  "Respeta la distancia del sobre. Dibuja el plano antes.",
                  "Más junto que en suelo, pero que circule el aire.",
                  "Plantas altas con tutor amarrado a la pared del cajón."
                ]
              },
              {
                "tipo": "subtitulo",
                "texto": "Mejor para 30 cm de tierra"
              },
              {
                "tipo": "fichas",
                "estilo": "cultivos",
                "items": [
                  "Lechuga",
                  "Acelga",
                  "Espinaca",
                  "Kale",
                  "Cilantro",
                  "Perejil",
                  "Cebolla junca",
                  "Ajo",
                  "Rábano",
                  "Remolacha",
                  "Fresa",
                  "Aromáticas",
                  "Repollo",
                  "Brócoli",
                  "Zanahoria corta"
                ]
              }
            ],
            [
              {
                "tipo": "subtitulo",
                "texto": "Mejor en el suelo"
              },
              {
                "tipo": "parrafo",
                "texto": "Papa, maíz, haba, calabaza y zanahoria larga necesitan más profundidad o espacio: siémbralas en el suelo o en una cama alta.",
                "estilo": "pequeno"
              },
              {
                "tipo": "subtitulo",
                "texto": "Buenos vecinos"
              },
              {
                "tipo": "parrafo",
                "texto": "Caléndula contra plagas · zanahoria con repollo · **ajenjo junto a brócoli, coliflor o cebolla contra babosas**",
                "estilo": "pequeno"
              },
              {
                "tipo": "recomendacion",
                "titulo": "Recomendación para la finca",
                "texto": "Tomate, pepino y pimentón necesitan calor: en tu clima, bajo los arcos con plástico y de variedades pequeñas."
              }
            ]
          ]
        }
      ]
    },
    {
      "clave": "mantenimiento",
      "numero": 10,
      "titulo": "Mantenimiento y rotación",
      "tituloIndice": null,
      "bloques": [
        {
          "tipo": "columnas",
          "columnas": [
            [
              {
                "tipo": "subtitulo",
                "texto": "Rutina"
              },
              {
                "tipo": "lista",
                "estilo": "puntos",
                "items": [
                  "Cobertura de paja **siempre**; repónla cuando se descomponga.",
                  "Compost fresco al empezar cada siembra.",
                  "Al cosechar, suelta la tierra con un trinche de mano sin voltearla.",
                  "Completa la tierra cuando baje.",
                  "Revisa el envés de las hojas: huevos y gusanos.",
                  "**Cada 6 meses:** aprieta pernos y tornillos, revisa que las patas no estén blandas en la base y que no se haya ladeado."
                ]
              }
            ],
            [
              {
                "tipo": "grupo",
                "bloques": [
                  {
                    "tipo": "subtitulo",
                    "texto": "Babosas"
                  },
                  {
                    "tipo": "parrafo",
                    "texto": "Suben menos, pero suben por las patas. Salen de noche y en lluvias.",
                    "estilo": "normal"
                  },
                  {
                    "tipo": "lista",
                    "estilo": "puntos",
                    "items": [
                      "**Anillo de cobre o ceniza** alrededor de cada pata, sobre el bloque.",
                      "**Trampa de tabla** en la repisa: de día se esconden debajo y las recoges.",
                      "**Ajenjo** sembrado al lado las repele."
                    ]
                  },
                  {
                    "tipo": "recomendacion",
                    "titulo": "Recomendación para la finca",
                    "texto": "Que ninguna hoja ni rama toque el cajón desde afuera: es el puente de babosas y arrieras."
                  }
                ]
              }
            ]
          ]
        },
        {
          "tipo": "subtitulo",
          "texto": "Cuidado de la madera"
        },
        {
          "tipo": "parrafo",
          "texto": "El barniz forma una capa que se agrieta cuando la madera se mueve, y el sol (UV) la vuelve gris. Usa acabados que penetren y dejen respirar la madera, con pigmento para frenar el gris. Solo por fuera.",
          "estilo": "normal"
        },
        {
          "tipo": "pasos",
          "titulo": "Acabado inicial (color nogal)",
          "items": [
            {
              "numero": 1,
              "titulo": "Prepara",
              "parrafos": [
                "Madera inmunizada, seca y con lijada suave."
              ]
            },
            {
              "numero": 2,
              "titulo": "Tiñe con nogalina",
              "parrafos": [
                "1 o 2 manos con brocha o trapo, a favor de la veta, hasta el tono deseado. Deja secar 24 horas."
              ]
            },
            {
              "numero": 3,
              "titulo": "Protege con lasur",
              "parrafos": [
                "2 o 3 manos de lasur o protector de poro abierto con filtro UV y pigmento nogal o caoba. Deja secar entre manos según la etiqueta."
              ]
            }
          ]
        },
        {
          "tipo": "lista",
          "titulo": "Mantenimiento",
          "estilo": "puntos",
          "items": [
            "**Cada 2 a 3 años:** lija suave y una mano de lasur, sin pelar nada. Si algún lado se aclara antes, retócalo.",
            "**Cada año:** revisa los tornillos y las escuadras, y busca partes blandas metiendo la punta de un destornillador. Cambia solo la tabla dañada.",
            "**Al cambiar de ciclo:** mira que el forro siga entero."
          ]
        },
        {
          "tipo": "nota",
          "titulo": "Alternativa",
          "texto": "Linaza cocida con un poco de nogalina o pigmento de óxido. Sola puede criar moho en clima húmedo y hay que repetirla cada 6 a 12 meses."
        },
        {
          "tipo": "advertencia",
          "titulo": "Advertencia",
          "texto": "Por dentro, donde toca la tierra, no uses barniz, lasur, pintura con plomo, ACPM ni aceite quemado. Ahí va el forro."
        },
        {
          "tipo": "subtitulo",
          "texto": "Rotación en 4 grupos"
        },
        {
          "tipo": "parrafo",
          "texto": "Cada temporada, cada cajón pasa al grupo siguiente.",
          "estilo": "pequeno"
        },
        {
          "tipo": "rotacion",
          "grupos": [
            {
              "titulo": "1 · Solanáceas",
              "texto": "tomate cherry, pimentón, ají"
            },
            {
              "titulo": "2 · Raíces y bulbos",
              "texto": "rábano, remolacha, cebolla, ajo"
            },
            {
              "titulo": "3 · Hojas",
              "texto": "lechuga, acelga, espinaca, cilantro"
            },
            {
              "titulo": "4 · Leguminosas y coles",
              "texto": "arveja enana, fríjol, repollo, brócoli"
            }
          ]
        },
        {
          "tipo": "parrafo",
          "texto": "Rota en cada ciclo de cultivo, al cosechar y antes de volver a sembrar (cada 3 a 4 meses en clima frío). La vuelta completa a los 4 grupos tarda cerca de un año. Si tienes un solo bancal, divídelo en 4 franjas y en cada ciclo pasa cada grupo a la franja siguiente.",
          "estilo": "normal"
        }
      ]
    },
    {
      "clave": "peso",
      "numero": 11,
      "titulo": "Peso y seguridad",
      "tituloIndice": null,
      "bloques": [
        {
          "tipo": "parrafo",
          "texto": "Lleno y mojado, este cajón pesa **cerca de 740 kg**, lo mismo que un carro pequeño. Toda la estructura está pensada para eso.",
          "estilo": "principal"
        },
        {
          "tipo": "tabla",
          "columnas": [
            "Parte",
            "Volumen",
            "Peso mojado aprox."
          ],
          "filas": [
            [
              "Capa de cultivo (16 cm)",
              "0,35 m³",
              "420 kg"
            ],
            [
              "Abono, hojas y ramitas (12 cm)",
              "0,26 m³",
              "150 kg"
            ],
            [
              "Cobertura y agua de un aguacero",
              "—",
              "60 kg"
            ],
            [
              "Madera (paredes de 4 cm) y bandeja",
              "—",
              "110 kg"
            ],
            [
              "**Total**",
              "**0,65 m³**",
              "**~740 kg · ~125 kg por pata**"
            ]
          ]
        },
        {
          "tipo": "columnas",
          "columnas": [
            [
              {
                "tipo": "subtitulo",
                "texto": "Para que aguante"
              },
              {
                "tipo": "lista",
                "estilo": "puntos",
                "items": [
                  "**6 patas**, nunca 4, en 2,4 m de largo.",
                  "Travesaños cada 40 cm: los listones solos se doblan.",
                  "Pernos en los largueros, no solo tornillos.",
                  "Escuadras a 45° en todas las patas: frenan el vaivén.",
                  "Bloques firmes y nivelados: una pata que se hunde tuerce todo."
                ]
              }
            ],
            [
              {
                "tipo": "advertencia",
                "titulo": "No lo hagas más hondo",
                "texto": "Cada 10 cm más de tierra suman unos 250 kg. Si quieres zanahoria larga o papa, siémbralas en el suelo."
              },
              {
                "tipo": "advertencia",
                "titulo": "Llénalo donde va a quedar",
                "texto": "Lleno ya no se puede mover. Si lo quieres móvil, hazlo de 1,2 × 0,6 m con ruedas de freno de 100 kg cada una."
              },
              {
                "tipo": "recomendacion",
                "titulo": "Recomendación para la finca",
                "texto": "Estos números son cálculos para la finca, no vienen de las fuentes. Si dudas de la madera, pon un travesaño más."
              }
            ]
          ]
        }
      ]
    },
    {
      "clave": "chequeo",
      "numero": 12,
      "titulo": "Errores comunes y lista de chequeo",
      "tituloIndice": null,
      "bloques": [
        {
          "tipo": "columnas",
          "columnas": [
            [
              {
                "tipo": "subtitulo",
                "texto": "Evita esto"
              },
              {
                "tipo": "lista",
                "estilo": "numerada",
                "items": [
                  "Hacerlo más ancho de 0,9 m: de pie no se alcanza el centro.",
                  "Llenarlo de tierra pura o con troncos: demasiado peso.",
                  "Poner las patas directo en la tierra.",
                  "Hacerlo con 4 patas o sin escuadras.",
                  "Tapar el fondo con plástico: se encharca.",
                  "Poner gallinaza fresca en contacto con las raíces.",
                  "Sembrar papa o zanahoria larga en 30 cm.",
                  "Dejar la tierra destapada: se seca en un día de sol.",
                  "No revisar los pernos cada 6 meses."
                ]
              },
              {
                "tipo": "subtitulo",
                "texto": "Lo que decidimos"
              },
              {
                "tipo": "lista",
                "estilo": "puntos",
                "items": [
                  "**Altura:** borde a 95 cm, a la cintura de 1,70 m, como pediste.",
                  "**Tierra:** 30 cm. Es el mínimo cómodo y mantiene el peso controlado.",
                  "**Fondo:** listones + geotextil, en vez de cartón sobre el suelo."
                ]
              }
            ],
            [
              {
                "tipo": "chequeo",
                "titulo": "Lista de chequeo de construcción",
                "encabezado": "Cajón: ____________ Fecha: ___________",
                "items": [
                  "Lugar con 6-8 h de sol, lado largo norte-sur",
                  "Bloques asentados y nivelados",
                  "Piezas cortadas y puntas protegidas",
                  "Costados armados con pernos",
                  "Travesaños y escuadras puestos",
                  "Fondo de listones con 1 cm de luz",
                  "Paredes atornilladas",
                  "Plástico en paredes y geotextil en el fondo",
                  "Prueba de carga",
                  "Bandeja de drenaje y balde",
                  "Torre de lombrices ubicada",
                  "Capa de ramitas",
                  "Capa de hojas y pasto",
                  "Capa de abono maduro",
                  "Capa de cultivo",
                  "Riego instalado",
                  "Siembra y cobertura",
                  "Registrado en Raíz"
                ]
              }
            ]
          ]
        }
      ]
    },
    {
      "clave": "referencias",
      "numero": null,
      "titulo": "Referencias",
      "tituloIndice": null,
      "bloques": [
        {
          "tipo": "parrafo",
          "texto": "Tus videos y páginas sobre la mesa de cultivo, para verlos cuando quieras. Se guardan en este equipo y van en el respaldo.",
          "estilo": "pequeno"
        },
        {
          "tipo": "enlaces"
        }
      ]
    },
    {
      "clave": "fuentes",
      "numero": null,
      "titulo": "Fuentes",
      "tituloIndice": null,
      "bloques": [
        {
          "tipo": "fuentes"
        },
        {
          "tipo": "parrafo",
          "texto": "Las fuentes tratan sobre todo bancales en el suelo. La altura a la cintura, la estructura con patas, el fondo de listones y los cálculos de peso son **adaptaciones para la finca**: revísalos con quien te venda la madera.",
          "estilo": "pequeno"
        },
        {
          "tipo": "parrafo",
          "texto": "Ilustraciones 3D hechas para este manual. Las medidas son de referencia: ajústalas a tu madera y a tu terreno.",
          "estilo": "pequeno"
        }
      ]
    }
  ],
  "fuentes": [
    {
      "codigo": "F1",
      "texto": "La Huertina de Toni, \"Cómo hacer bancales elevados de madera paso a paso\" (YouTube, 2019). Solo se leyó la descripción."
    },
    {
      "codigo": "F2",
      "texto": "Reel de construcción de bancal con torre de lombrices (video enviado por Saúl, 20 dic 2026). Se vieron fotogramas, sin audio."
    },
    {
      "codigo": "F3",
      "texto": "Bomba de Agua, \"Huerto elevado: guía paso a paso\". bombadeagua.es"
    },
    {
      "codigo": "F4",
      "texto": "Connie and Luna, \"How to start a veggie garden from scratch\" (2020). connieandluna.com"
    },
    {
      "codigo": "F5",
      "texto": "Turba Paisajismo, \"Cómo llenar un bancal elevado\". turbapaisajismo.com.ar"
    },
    {
      "codigo": "F6",
      "texto": "Junta de Andalucía, \"Ficha huerto en bancales elevados\"."
    },
    {
      "codigo": "F7",
      "texto": "wikiHow, \"Cómo construir una huerta elevada\". es.wikihow.com"
    },
    {
      "codigo": "F8",
      "texto": "wikiHow, \"Cómo rellenar huertas elevadas\". es.wikihow.com"
    },
    {
      "codigo": "F9",
      "texto": "FAO y Gobernación de Antioquia, Manual \"Una huerta para todos\", 3.ª ed. (2009), pp. 87-90, 172, 248."
    },
    {
      "codigo": "F10",
      "texto": "Herrera y Lara, Pasos básicos para establecer y manejar tu huerta, Jardín Botánico de Bogotá (2020), pp. 25-40."
    },
    {
      "codigo": "F11",
      "texto": "Mariano Bueno, Manual práctico del huerto ecológico, pp. 58-67."
    },
    {
      "codigo": "F12",
      "texto": "Infografía \"Cama elevada para sembrar mejor\" (enviada por Saúl)."
    }
  ],
  "cierre": "Raíz · Finca El Filo"
};
