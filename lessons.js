// Banco base pedagógico enriquecido con explicaciones claras por cada lección
const LOCAL_LESSONS = {
  kid6: [
    {
      topic: "Colores y Objetos • Visual",
      mode: "listen_select",
      prompt: "Escucha el color y elige su significado:",
      english: "Blue",
      options: ["Azul", "Rojo", "Amarillo", "Verde"],
      correctIndex: 0,
      explanation: "'Blue' significa Azul (como el cielo o el mar). Se pronuncia 'blú'."
    },
    {
      topic: "Animales • Sonido",
      mode: "translate_es_en",
      prompt: "¿Cómo se dice 'Perro' en inglés?",
      english: "Dog",
      options: ["Dog", "Cat", "Bird", "Fish"],
      correctIndex: 0,
      explanation: "'Dog' es perro. Dato extra: 'Puppy' es un cachorro pequeño."
    },
    {
      topic: "Saludos • Básico",
      mode: "listen_select",
      prompt: "Escucha el saludo y elige qué significa:",
      english: "Good morning!",
      options: ["¡Buenos días!", "¡Buenas noches!", "¡Hasta mañana!", "¡Por favor!"],
      correctIndex: 0,
      explanation: "'Good' = bueno/buenos, 'Morning' = mañana. Se usa antes del mediodía."
    },
    {
      topic: "Números 1 al 10",
      mode: "translate_es_en",
      prompt: "Elige el número CINCO en inglés:",
      english: "Five",
      options: ["Five", "Three", "Seven", "Two"],
      correctIndex: 0,
      explanation: "Conteo rápido: One (1), Two (2), Three (3), Four (4), Five (5)."
    },
    {
      topic: "Familia • Casa",
      mode: "speak",
      prompt: "Repite en voz alta esta frase fácil:",
      english: "I love my family",
      options: [],
      correctIndex: 0,
      explanation: "'I love' significa 'Yo amo' y 'my family' significa 'mi familia'."
    }
  ],
  teen12: [
    {
      topic: "Música y Guitarras • Vocabulario",
      mode: "listen_select",
      prompt: "Escucha la frase sobre música y elige su sentido:",
      english: "I am practicing a new guitar riff today.",
      options: [
        "Estoy practicando un nuevo riff de guitarra hoy.",
        "Compré una batería nueva ayer por la tarde.",
        "La canción favorita de mi banda dura diez minutos.",
        "El concierto fue cancelado por la lluvia."
      ],
      correctIndex: 0,
      explanation: "'Practicing' = practicando (terminación -ing indica acción en progreso). 'Guitar riff' = secuencia corta de notas en guitarra."
    },
    {
      topic: "Anime y Cultura • Expresiones",
      mode: "context_en",
      prompt: "Completa la frase: 'This anime opening song is _____!'",
      english: "This anime opening song is awesome!",
      options: ["awesome", "boring", "sleepy", "expensive"],
      correctIndex: 0,
      explanation: "'Awesome' significa genial o increíble. Es una de las palabras más usadas por jóvenes en inglés."
    },
    {
      topic: "Conversación • Gustos",
      mode: "translate_es_en",
      prompt: "¿Cómo dirías '¿Cuál es tu banda favorita?' en inglés?",
      english: "What is your favorite band?",
      options: [
        "What is your favorite band?",
        "Where is your guitar case?",
        "When does the movie start?",
        "Who is playing the piano?"
      ],
      correctIndex: 0,
      explanation: "'What is...' se usa para preguntar 'Cuál es...' o 'Qué es...'."
    },
    {
      topic: "Inglés Escolar • Rutina",
      mode: "listen_select",
      prompt: "Escucha con atención y selecciona la traducción correcta:",
      english: "She always listens to music with her headphones.",
      options: [
        "Ella siempre escucha música con sus audífonos.",
        "Ella nunca lleva su mochila a la escuela.",
        "Nosotros tocamos juntos todos los viernes.",
        "Él perdió sus audífonos en el autobús."
      ],
      correctIndex: 0,
      explanation: "'Always' = siempre. 'Headphones' = audífonos o auriculares."
    },
    {
      topic: "Pronunciación • Reto",
      mode: "speak",
      prompt: "Pronuncia esta frase con ritmo natural:",
      english: "Music makes everything better",
      options: [],
      correctIndex: 0,
      explanation: "'Makes everything better' significa 'hace que todo sea mejor'."
    }
  ],
  adult39: [
    {
      topic: "Stranger Things • Comprensión Auditiva",
      mode: "listen_select",
      prompt: "Escucha la frase (puedes ver el texto con 👁️ si lo necesitas) y elige su sentido real:",
      english: "Something strange is happening in this town and nobody wants to talk about it.",
      options: [
        "Algo extraño pasa en este pueblo y nadie quiere hablar de ello.",
        "Todos en el pueblo saben exactamente qué ocurrió anoche.",
        "Necesitamos salir de la ciudad antes de que oscurezca.",
        "Nadie quiere regresar a la escuela después del verano."
      ],
      correctIndex: 0,
      explanation: "'Nobody wants to talk about it' = Nadie quiere hablar de ello ('nobody' ya niega la frase, por eso el verbo va en afirmativo)."
    },
    {
      topic: "Avengers • Diálogo de Acción",
      mode: "context_en",
      prompt: "Elige la respuesta natural en inglés para: 'We don't have much time left.'",
      english: "Then let's make every second count.",
      options: [
        "Then let's make every second count.",
        "I forgot where I parked my bicycle.",
        "The weather will be sunny tomorrow.",
        "Please pass me the salt and pepper."
      ],
      correctIndex: 0,
      explanation: "'Let's make every second count' = Hagamos que cada segundo cuente ('Let's' = invitación a hacer algo juntos)."
    },
    {
      topic: "Game of Thrones • Estrategia",
      mode: "listen_select",
      prompt: "Escucha la advertencia y elige su significado:",
      english: "Never forget what you are, because the world will not.",
      options: [
        "Nunca olvides lo que eres, porque el mundo no lo hará.",
        "Siempre recuerda dónde dejaste tu espada.",
        "El invierno llegará más rápido de lo esperado.",
        "Nadie puede confiar en las promesas del rey."
      ],
      correctIndex: 0,
      explanation: "'Will not' (o 'won't') al final evita repetir 'forget what you are': '...porque el mundo no lo hará'."
    },
    {
      topic: "Fluidez Real • Frases Clave",
      mode: "translate_es_en",
      prompt: "¿Cómo dirías de forma natural: 'No tengo idea de lo que está pasando'?",
      english: "I have no idea what is going on.",
      options: [
        "I have no idea what is going on.",
        "I am going to the supermarket now.",
        "She didn't tell me her phone number.",
        "We should order pizza tonight."
      ],
      correctIndex: 0,
      explanation: "'What is going on' es la forma más natural en películas y series para decir 'qué está pasando'."
    },
    {
      topic: "Speaking • Fluidez",
      mode: "speak",
      prompt: "Pronuncia con seguridad esta frase de película:",
      english: "Whatever it takes, we will figure it out",
      options: [],
      correctIndex: 0,
      explanation: "'Whatever it takes' = Cueste lo que cueste. 'Figure it out' = resolverlo / descubrir cómo hacerlo."
    }
  ],
  adult41: [
    {
      topic: "Avengers • Comprensión Auditiva",
      mode: "listen_select",
      prompt: "Escucha la frase y selecciona su significado exacto:",
      english: "If we can't protect the Earth, you can be sure we'll avenge it.",
      options: [
        "Si no podemos proteger la Tierra, puedes estar seguro de que la vengaremos.",
        "Ya hemos encontrado una forma de viajar en el tiempo.",
        "Necesitamos reunir a todo el equipo antes del amanecer.",
        "El plan funcionó mejor de lo que imaginábamos."
      ],
      correctIndex: 0,
      explanation: "'We'll' es la contracción de 'We will' (futuro: nosotros lo haremos). 'Avenge' = vengar."
    },
    {
      topic: "Stranger Things • Misterio",
      mode: "context_en",
      prompt: "Completa la frase: 'Friends don't _____ to each other.'",
      english: "Friends don't lie to each other.",
      options: ["lie", "swim", "cook", "drive"],
      correctIndex: 0,
      explanation: "Frase icónica de Eleven: 'Friends don't lie' (Los amigos no mienten). 'Each other' = el uno al otro."
    },
    {
      topic: "Game of Thrones • Negociación",
      mode: "listen_select",
      prompt: "Escucha la frase y elige la interpretación correcta:",
      english: "A wise man never makes promises he cannot keep.",
      options: [
        "Un hombre sabio nunca hace promesas que no puede cumplir.",
        "Todos los reinos deben pagar sus deudas a tiempo.",
        "La batalla comenzará apenas salga el sol.",
        "Es mejor guardar silencio durante la reunión."
      ],
      correctIndex: 0,
      explanation: "'Keep a promise' = cumplir una promesa (literalmente 'mantenerla')."
    },
    {
      topic: "Conversación Cotidiana • Trabajo y Vida",
      mode: "translate_es_en",
      prompt: "¿Cómo expresas: 'Tiene mucho sentido lo que dices'?",
      english: "What you are saying makes a lot of sense.",
      options: [
        "What you are saying makes a lot of sense.",
        "I need to charge my phone battery.",
        "Can you repeat the address slowly?",
        "Let's meet at the coffee shop."
      ],
      correctIndex: 0,
      explanation: "'Make sense' significa 'tener sentido'. 'A lot of sense' = mucho sentido."
    },
    {
      topic: "Speaking • Expresión Natural",
      mode: "speak",
      prompt: "Di en voz alta esta expresión muy común en inglés:",
      english: "That sounds like a great plan to me",
      options: [],
      correctIndex: 0,
      explanation: "'Sounds like...' = Suena como... / Me parece un gran plan."
    }
  ]
};