// Banco base híbrido para que GUALINGO funcione al instante incluso sin conexión a IA
const DEFAULT_DATA = {
  config: {
    adminPin: "0000",
    geminiApiKey: "",
    teamStreak: 0,
    teamShields: 1,
    lastTeamCheckDate: ""
  },
  profiles: [
    {
      id: "p1",
      name: "Jugador 1 (6 años)",
      age: 6,
      level: "cero",
      avatar: "🍄",
      pin: "1111",
      xp: 0,
      streak: 0,
      lastDoneDate: "",
      interests: ["Mario Bros", "Ben 10", "Spider-Man", "Bob Esponja"],
      weakTopics: []
    },
    {
      id: "p2",
      name: "Jugadora 2 (12 años)",
      age: 12,
      level: "basico",
      avatar: "🎸",
      pin: "2222",
      xp: 0,
      streak: 0,
      lastDoneDate: "",
      interests: ["Otaku / Anime", "Música", "Guitarras"],
      weakTopics: []
    },
    {
      id: "p3",
      name: "Jugador 3 (39 años)",
      age: 39,
      level: "conversacion",
      avatar: "⚡",
      pin: "3333",
      xp: 0,
      streak: 0,
      lastDoneDate: "",
      interests: ["Stranger Things", "Game of Thrones", "Avengers"],
      weakTopics: []
    },
    {
      id: "p4",
      name: "Jugador 4 (41 años)",
      age: 41,
      level: "conversacion",
      avatar: "🛡️",
      pin: "4444",
      xp: 0,
      streak: 0,
      lastDoneDate: "",
      interests: ["Stranger Things", "Game of Thrones", "Avengers"],
      weakTopics: []
    }
  ],
  schoolModules: [
    {
      id: "sch_demo_1",
      subject: "Inglés + Colores",
      topic: "Los colores de los héroes",
      theme: "Spider-Man",
      items: [
        {
          type: "choice",
          badge: "🕷️ Spider-Man • Colores",
          prompt: "Escucha el color del traje de Spider-Man y tócalo:",
          speakText: "Red",
          options: ["🔴 Red", "🟢 Green", "🟡 Yellow", "⚫ Black"],
          answer: "🔴 Red",
          explanation: "¡Red significa Rojo!"
        },
        {
          type: "choice",
          badge: "🧽 Bob Esponja • Colores",
          prompt: "¿De qué color es Bob Esponja?",
          speakText: "Yellow",
          options: ["🔵 Blue", "🟡 Yellow", "🟣 Purple", "🟠 Orange"],
          answer: "🟡 Yellow",
          explanation: "¡Yellow significa Amarillo!"
        },
        {
          type: "choice",
          badge: "⌚ Ben 10 • Números",
          prompt: "Escucha el número en inglés:",
          speakText: "Ten",
          options: ["5️⃣ Five", "🔟 Ten", "2️⃣ Two", "1️⃣ One"],
          answer: "🔟 Ten",
          explanation: "¡Ten es el número 10, como Ben 10!"
        }
      ]
    }
  ]
};

const BUILTIN_LESSONS = {
  // 6 AÑOS: CERO ABSOLUTO (Visual, audio automático, palabras sueltas)
  cero: [
    {
      type: "choice",
      badge: "🍄 Super Mario • Saludos",
      prompt: "Mario dice 'Hello!' cuando llega. ¿Qué significa?",
      speakText: "Hello!",
      options: ["👋 Hola", "😴 Adiós", "🍎 Manzana", "🐶 Perro"],
      answer: "👋 Hola",
      explanation: "'Hello' significa ¡Hola!"
    },
    {
      type: "choice",
      badge: "🕷️ Spider-Man • Acciones",
      prompt: "Escucha lo que hace Spider-Man:",
      speakText: "Jump",
      options: ["🦘 Saltar (Jump)", "💤 Dormir", "🍽️ Comer", "😭 Llorar"],
      answer: "🦘 Saltar (Jump)",
      explanation: "'Jump' significa Saltar."
    },
    {
      type: "speak",
      badge: "⌚ Ben 10 • Tu turno de hablar",
      prompt: "Toca el micrófono y di: 'Hero'",
      speakText: "Hero",
      expectedSpeech: "hero",
      explanation: "'Hero' significa Héroe."
    },
    {
      type: "choice",
      badge: "🧽 Bob Esponja • Amigos",
      prompt: "Patricio es el mejor 'Friend' de Bob. ¿Qué es 'Friend'?",
      speakText: "Friend",
      options: ["🤝 Amigo", "🚗 Carro", "🏠 Casa", "📚 Libro"],
      answer: "🤝 Amigo",
      explanation: "'Friend' significa Amigo."
    },
    {
      type: "choice",
      badge: "🍄 Mario Bros • Tamaños",
      prompt: "Cuando Mario come un hongo se vuelve 'Big':",
      speakText: "Big",
      options: ["🦖 Grande", "🐜 Pequeño", "🥶 Frío", "🐢 Lento"],
      answer: "🦖 Grande",
      explanation: "'Big' significa Grande."
    }
  ],

  // 12 AÑOS: ESCOLAR BÁSICO + OTAKU / MÚSICA / GUITARRAS
  basico: [
    {
      type: "choice",
      badge: "🎸 Música & Guitarras",
      prompt: "Completa la frase: 'I practice the ______ every afternoon.'",
      speakText: "I practice the guitar every afternoon.",
      options: ["guitar", "kitchen", "window", "mountain"],
      answer: "guitar",
      explanation: "'I practice the guitar every afternoon' = Practico la guitarra cada tarde."
    },
    {
      type: "order",
      badge: "🎌 Cultura Otaku • Ordena la frase",
      prompt: "Ordena en inglés: 'Mi anime favorito es muy emocionante'",
      speakText: "My favorite anime is very exciting",
      tokens: ["exciting", "My", "is", "favorite", "very", "anime"],
      answer: "My favorite anime is very exciting",
      explanation: "En inglés el adjetivo va antes del sustantivo: 'My favorite anime'."
    },
    {
      type: "choice",
      badge: "🎧 Listening Rápido",
      prompt: "Escucha el audio y elige qué quiere decir:",
      speakText: "Can you play that song again?",
      options: [
        "¿Puedes tocar esa canción otra vez?",
        "¿Dónde compraste esa guitarra?",
        "No me gusta el volumen alto",
        "Mañana vamos al concierto"
      ],
      answer: "¿Puedes tocar esa canción otra vez?",
      explanation: "'Play that song again' = Tocar/reproducir esa canción de nuevo."
    },
    {
      type: "speak",
      badge: "🎤 Pronunciación",
      prompt: "Lee en voz alta en inglés:",
      speakText: "I want to learn a new song today",
      expectedSpeech: "i want to learn a new song today",
      explanation: "Excelente práctica de fluidez cotidiana."
    },
    {
      type: "order",
      badge: "🎌 Diálogo Convención",
      prompt: "Ordena: '¿Quién es tu personaje favorito?'",
      speakText: "Who is your favorite character?",
      tokens: ["character?", "Who", "favorite", "is", "your"],
      answer: "Who is your favorite character?",
      explanation: "Estructura de pregunta con Who + to be + posesivo."
    }
  ],

  // 39 Y 41 AÑOS: HABLAR Y ENTENDER + SERIES (STRANGER THINGS, GOT, AVENGERS)
  conversacion: [
    {
      type: "choice",
      badge: "🔦 Stranger Things • Comprensión Auditiva",
      prompt: "Escucha la frase sin leerla primero y elige su sentido real:",
      speakText: "Something strange is happening in this town and nobody wants to talk about it.",
      options: [
        "Algo extraño pasa en este pueblo y nadie quiere hablar de ello.",
        "Todos en el pueblo saben exactamente qué ocurrió anoche.",
        "Necesitamos salir de la ciudad antes de que oscurezca.",
        "Nadie quiere regresar a la escuela después del verano."
      ],
      answer: "Algo extraño pasa en este pueblo y nadie quiere hablar de ello.",
      explanation: "'Nobody wants to talk about it' = Nadie quiere hablar de ello."
    },
    {
      type: "speak",
      badge: "🛡️ Avengers • Shadowing (Escucha y repite)",
      prompt: "Escucha el ritmo natural y repítelo con tu micrófono:",
      speakText: "Whatever it takes, we have to finish this mission together.",
      expectedSpeech: "whatever it takes we have to finish this mission together",
      explanation: "'Whatever it takes' es una expresión muy usada: 'Cueste lo que cueste'."
    },
    {
      type: "order",
      badge: "🐉 Game of Thrones • Estructura Conversacional",
      prompt: "Construye: 'Si no trabajamos juntos, no sobreviviremos al invierno'",
      speakText: "If we don't work together, we won't survive the winter",
      tokens: ["survive", "If", "together,", "we don't work", "the winter", "we won't"],
      answer: "If we don't work together, we won't survive the winter",
      explanation: "Primer condicional en inglés: If + presente simple, will/won't + verbo."
    },
    {
      type: "choice",
      badge: "🎬 Conversación Natural",
      prompt: "En una serie escuchas: 'I wouldn't count on it.' ¿Qué significa en español natural?",
      speakText: "I wouldn't count on it.",
      options: [
        "Yo no contaría con eso / No te hagas ilusiones.",
        "No sé contar hasta ese número.",
        "Cuenta conmigo para mañana.",
        "Ya lo tengo todo calculado."
      ],
      answer: "Yo no contaría con eso / No te hagas ilusiones.",
      explanation: "Modismo indispensable para entender series y películas en inglés."
    },
    {
      type: "speak",
      badge: "🎙️ Respuesta Rápida",
      prompt: "Responde en voz alta leyendo esta frase clave:",
      speakText: "Could you explain that part one more time, please?",
      expectedSpeech: "could you explain that part one more time please",
      explanation: "Frase clave para pedir aclaración en conversaciones reales."
    }
  ]
};