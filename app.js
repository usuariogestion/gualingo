// ============================================================
// CONFIGURACIÓN DE FIREBASE (Conectado a proyecto gualingo)
// ============================================================
const firebaseConfig = {
  apiKey: "AIzaSyD2gbHn7a8iif_T9GylPAH8F0fcp1pYz6E",
  authDomain: "gualingo.firebaseapp.com",
  projectId: "gualingo",
  storageBucket: "gualingo.firebasestorage.app",
  messagingSenderId: "580330212913",
  appId: "1:580330212913:web:be533b6526afe282698f10"
};

let db = null;
try {
  firebase.initializeApp(firebaseConfig);
  db = firebase.firestore();
} catch (e) {
  console.warn("Firebase init warning:", e);
}

// ============================================================
// AVATARES SVG ELABORADOS POR PERFIL
// ============================================================
const AVATAR_SVGS = {
  kid6: `<svg viewBox="0 0 64 64" width="52" height="52"><circle cx="32" cy="32" r="28" fill="#FEE2E2"/><path d="M14 34C14 20 22 14 32 14C42 14 50 20 50 34H14Z" fill="#EF4444"/><circle cx="24" cy="24" r="4" fill="#FFF"/><circle cx="39" cy="22" r="3.5" fill="#FFF"/><circle cx="32" cy="29" r="3" fill="#FFF"/><rect x="24" y="34" width="16" height="15" rx="6" fill="#FDE68A"/><circle cx="29" cy="40" r="1.8" fill="#1E293B"/><circle cx="35" cy="40" r="1.8" fill="#1E293B"/></svg>`,
  teen12: `<svg viewBox="0 0 64 64" width="52" height="52"><circle cx="32" cy="32" r="28" fill="#F3E8FF"/><path d="M42 14L48 20L35 33L29 27L42 14Z" fill="#A855F7"/><path d="M25 26C19 26 15 31 15 38C15 45 20 50 27 50C34 50 39 45 39 39L25 26Z" fill="#EC4899"/><circle cx="25" cy="39" r="4" fill="#FFF"/></svg>`,
  adult39: `<svg viewBox="0 0 64 64" width="52" height="52"><circle cx="32" cy="32" r="28" fill="#FEF3C7"/><path d="M35 12L19 34H31L28 52L45 29H33L35 12Z" fill="#F59E0B" stroke="#D97706" stroke-width="2" stroke-linejoin="round"/></svg>`,
  adult41: `<svg viewBox="0 0 64 64" width="52" height="52"><circle cx="32" cy="32" r="28" fill="#DBEAFE"/><path d="M32 13L47 19V31C47 41 40.5 48.5 32 52C23.5 48.5 17 41 17 31V19L32 13Z" fill="#2563EB"/><path d="M32 18L42 22V31C42 38 37.5 43.5 32 46.5V18Z" fill="#60A5FA"/></svg>`
};

// ============================================================
// ESTADO GLOBAL Y VALORES POR DEFECTO
// ============================================================
const DEFAULT_STATE = {
  adminPin: "0000",
  geminiApiKey: "",
  teamStreak: 0,
  shields: 1,
  lastTeamDate: "",
  schoolTopics: ["Colors & Numbers", "Animals & Pets", "Family Members"],
  profiles: [
    {
      id: "kid6",
      name: "Daniel",
      age: 6,
      pin: "1111",
      accent: "#ef4444",
      softBg: "#fee2e2",
      focus: "Nivel Inicial • Visual y Audio",
      xp: 0,
      streak: 0,
      lastPlayedDate: "",
      mistakes: []
    },
    {
      id: "teen12",
      name: "Doménica",
      age: 12,
      pin: "2222",
      accent: "#8b5cf6",
      softBg: "#f3e8ff",
      focus: "Nivel Básico • Música y Anime",
      xp: 0,
      streak: 0,
      lastPlayedDate: "",
      mistakes: []
    },
    {
      id: "adult39",
      name: "Papá",
      age: 39,
      pin: "3333",
      accent: "#d97706",
      softBg: "#fef3c7",
      focus: "Conversación • Series y Pelis",
      xp: 0,
      streak: 0,
      lastPlayedDate: "",
      mistakes: []
    },
    {
      id: "adult41",
      name: "Mamá",
      age: 41,
      pin: "4444",
      accent: "#2563eb",
      softBg: "#dbeafe",
      focus: "Conversación • Oído y Fluidez",
      xp: 0,
      streak: 0,
      lastPlayedDate: "",
      mistakes: []
    }
  ]
};

let appState = JSON.parse(JSON.stringify(DEFAULT_STATE));
let currentProfile = null;
let pendingPinTarget = null;
let activeQuestions = [];
let currentQIndex = 0;
let sessionCorrect = 0;
let sessionXp = 0;
let textRevealed = false;
let cloudReadyPromise = null;

// ============================================================
// EFECTOS DE SONIDO SUAVES (WEB AUDIO API)
// ============================================================
function playTone(type) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === "success") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } else if (type === "error") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(240, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(180, ctx.currentTime + 0.25);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
      osc.start();
      osc.stop(ctx.currentTime + 0.28);
    }
  } catch (e) {}
}

// ============================================================
// INICIALIZACIÓN Y SINCRONIZACIÓN CON FIRESTORE
// ============================================================
function getTodayStr() {
  return new Date().toISOString().split("T")[0];
}

function hydrateFromLocalStorage() {
  const keys = ["gualingo_state_v2", "gualingo_state"];
  for (const k of keys) {
    const raw = localStorage.getItem(k);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed.geminiApiKey && !appState.geminiApiKey) {
          appState.geminiApiKey = parsed.geminiApiKey;
        }
        appState = { ...DEFAULT_STATE, ...parsed, geminiApiKey: appState.geminiApiKey || parsed.geminiApiKey || "" };
      } catch (e) {}
    }
  }
}

async function syncWithFirestore() {
  if (!db) {
    setSyncStatus(false);
    return;
  }
  try {
    const docRef = db.collection("gualingo").doc("family_state");
    const snap = await docRef.get();
    if (snap.exists) {
      const cloudData = snap.data();
      const preservedKey = cloudData.geminiApiKey || appState.geminiApiKey || "";
      appState = { ...DEFAULT_STATE, ...cloudData, geminiApiKey: preservedKey };
      localStorage.setItem("gualingo_state_v2", JSON.stringify(appState));
    } else {
      await docRef.set(appState);
    }
    setSyncStatus(true);
    renderHome();

    docRef.onSnapshot((doc) => {
      if (doc.exists) {
        const liveData = doc.data();
        const keyToKeep = liveData.geminiApiKey || appState.geminiApiKey || "";
        appState = { ...DEFAULT_STATE, ...liveData, geminiApiKey: keyToKeep };
        localStorage.setItem("gualingo_state_v2", JSON.stringify(appState));
        setSyncStatus(true);
        if (document.getElementById("homeView").classList.contains("active")) {
          renderHome();
        }
      }
    });
  } catch (err) {
    console.error("Error conectando Firestore:", err);
    setSyncStatus(false);
  }
}

async function initApp() {
  document.getElementById("todayDateLabel").textContent = getTodayStr();
  hydrateFromLocalStorage();
  renderHome();
  cloudReadyPromise = syncWithFirestore();
  await cloudReadyPromise;
}

function setSyncStatus(online) {
  const badge = document.getElementById("syncBadge");
  const text = document.getElementById("syncText");
  if (online) {
    badge.classList.remove("offline");
    text.textContent = "Guardado en nube";
  } else {
    badge.classList.add("offline");
    text.textContent = "Modo local";
  }
}

async function saveState() {
  localStorage.setItem("gualingo_state_v2", JSON.stringify(appState));
  if (db) {
    try {
      await db.collection("gualingo").doc("family_state").set(appState);
      setSyncStatus(true);
    } catch (e) {
      console.error("Error guardando en nube:", e);
      setSyncStatus(false);
    }
  }
}

// ============================================================
// NAVEGACIÓN Y RENDER DE PANTALLA PRINCIPAL
// ============================================================
function switchView(viewId) {
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  document.getElementById(viewId).classList.add("active");
}

function goHome() {
  currentProfile = null;
  renderHome();
  switchView("homeView");
}

function renderHome() {
  document.getElementById("teamStreakVal").textContent = `${appState.teamStreak} días`;
  document.getElementById("shieldsVal").textContent = appState.shields;

  const grid = document.getElementById("profilesGrid");
  const summary = document.getElementById("dailySummaryGrid");
  grid.innerHTML = "";
  summary.innerHTML = "";
  const today = getTodayStr();

  appState.profiles.forEach((p) => {
    const svgIcon = AVATAR_SVGS[p.id] || AVATAR_SVGS.adult41;
    const card = document.createElement("div");
    card.className = "profile-card";
    card.style.setProperty("--card-accent", p.accent || "#2563eb");
    card.style.setProperty("--card-soft", p.softBg || "#eff6ff");
    card.onclick = () => openProfileDashboard(p.id);
    card.innerHTML = `
      <div class="avatar-circle">${svgIcon}</div>
      <h3>${p.name}</h3>
      <span class="age-pill">${p.age} años</span>
      <p class="profile-focus">${p.focus}</p>
      <div class="profile-stats">
        <span>🔥 ${p.streak} días</span>
        <span>⚡ ${p.xp} XP</span>
      </div>
    `;
    grid.appendChild(card);

    const doneToday = p.lastPlayedDate === today;
    const chip = document.createElement("div");
    chip.className = `summary-chip ${doneToday ? "done" : ""}`;
    chip.innerHTML = `
      <span>${p.name}</span>
      <span>${doneToday ? "✅ Completado" : "⏳ Pendiente"}</span>
    `;
    summary.appendChild(chip);
  });
}

// ============================================================
// CONTROL DE PIN (SOLO PARA ADMINISTRADOR ⚙️)
// ============================================================
function openAdminAuth() {
  pendingPinTarget = { type: "admin" };
  document.getElementById("pinModalTitle").textContent = "Acceso Administrador";
  document.getElementById("pinModalSubtitle").textContent = "Ingresa el PIN (por defecto: 0000)";
  document.getElementById("pinInput").value = "";
  document.getElementById("pinError").classList.add("hidden");
  document.getElementById("pinModal").classList.remove("hidden");
  setTimeout(() => document.getElementById("pinInput").focus(), 100);
}

function closePinModal() {
  document.getElementById("pinModal").classList.add("hidden");
  pendingPinTarget = null;
}

function confirmPin() {
  const val = document.getElementById("pinInput").value.trim();
  if (!pendingPinTarget) return;

  if (pendingPinTarget.type === "admin") {
    const savedAdminPin = String(appState.adminPin || "0000").trim();
    if (val === savedAdminPin || val === "0000") {
      closePinModal();
      openAdminModal();
    } else {
      document.getElementById("pinError").classList.remove("hidden");
    }
  }
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !document.getElementById("pinModal").classList.contains("hidden")) {
    confirmPin();
  }
});

// ============================================================
// DASHBOARD DE MISIONES POR PERFIL
// ============================================================
function openProfileDashboard(profileId) {
  currentProfile = appState.profiles.find((p) => p.id === profileId);
  if (!currentProfile) return;

  document.getElementById("dashProfileHeader").innerHTML = `
    <span>${currentProfile.name} (${currentProfile.age} años)</span>
    <span>•</span>
    <span>🔥 ${currentProfile.streak} días</span>
    <span>•</span>
    <span>⚡ ${currentProfile.xp} XP</span>
  `;

  const container = document.getElementById("missionsContainer");
  const isKid = currentProfile.age <= 7;
  const isTeen = currentProfile.age > 7 && currentProfile.age <= 15;

  container.innerHTML = `
    <div class="mission-card ai-featured">
      <div>
        <span class="mission-tag">✨ IA EN VIVO • GEMINI</span>
        <h3>${isKid ? "Misión Mágica con IA" : isTeen ? "Reto Infinito Música & Anime" : "Escena Interactiva con IA"}</h3>
        <p>${isKid ? "Genera juegos nuevos usando tus temas escolares actuales." : "Crea 5 retos inéditos personalizados a tu nivel con explicaciones paso a paso."}</p>
      </div>
      <button class="btn-start-mission" onclick="startMission('ai', this)">Iniciar Misión con IA →</button>
    </div>

    <div class="mission-card">
      <div>
        <span class="mission-tag">📚 PRÁCTICA GUIADA</span>
        <h3>${isKid ? "Aventura de Palabras y Sonidos" : isTeen ? "Vocabulario de Bandas y Series" : "Entrenamiento de Oído y Frases"}</h3>
        <p>5 ejercicios progresivos con audio lento, pista de traducción y práctica de pronunciación.</p>
      </div>
      <button class="btn-start-mission" onclick="startMission('local', this)">Entrenar Ahora →</button>
    </div>

    <div class="mission-card">
      <div>
        <span class="mission-tag">🧠 MEMORIA ACTIVA</span>
        <h3>Repaso de Retos Guardados (${currentProfile.mistakes?.length || 0})</h3>
        <p>Refuerza las preguntas que saltaste o fallaste antes hasta dominarlas por completo.</p>
      </div>
      <button class="btn-start-mission" onclick="startMission('review', this)">Repasar Pendientes →</button>
    </div>
  `;

  switchView("dashboardView");
}

// ============================================================
// CONEXIÓN ROBUSTA CON GEMINI API (CON AUTO-RESPALDO DE MODELOS)
// ============================================================
async function callGeminiAPI(promptText) {
  if (cloudReadyPromise) {
    await cloudReadyPromise;
  }
  const apiKey = (appState.geminiApiKey || "").trim();
  if (!apiKey) {
    throw new Error("NO_API_KEY");
  }

  const models = ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"];
  let lastError = null;

  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptText }] }],
          generationConfig: {
            temperature: 0.7,
            responseMimeType: "application/json"
          }
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        lastError = `${response.status}: ${errData?.error?.message || response.statusText}`;
        continue;
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) continue;

      const cleaned = rawText.replace(/```json/gi, "").replace(/```/g, "").trim();
      return JSON.parse(cleaned);
    } catch (err) {
      lastError = err.message;
    }
  }

  throw new Error(lastError || "API_UNREACHABLE");
}

function buildGeminiPromptForProfile(profile, count = 5, specificTopic = "") {
  const schoolList = (appState.schoolTopics || []).join(", ");
  let persona = "";

  if (profile.age <= 7) {
    persona = `Niño de ${profile.age} años hispanohablante que empieza desde CERO absoluto. Usa palabras sueltas o frases de 2 a 4 palabras muy fáciles sobre estos temas escolares: ${schoolList}.`;
  } else if (profile.age <= 15) {
    persona = `Adolescente de ${profile.age} años con nivel escolar básico. Usa vocabulario atractivo sobre música, guitarras eléctricas, bandas de rock/pop y cultura anime.`;
  } else {
    persona = `Adulto de ${profile.age} años enfocado en entender y hablar inglés real. Usa diálogos y expresiones naturales inspiradas en series como Stranger Things, Game of Thrones y Avengers.`;
  }

  const topicInstruction = specificTopic ? `Enfócate específicamente en el mismo tema o estructura de: "${specificTopic}".` : "";

  return `Eres un profesor experto de inglés para hispanohablantes. Genera exactamente ${count} ejercicios interactivos en formato JSON puro (un array de objetos).
Perfil del estudiante: ${persona}
${topicInstruction}

Cada objeto del array JSON DEBE tener esta estructura exacta:
{
  "topic": "Tema corto • Categoría",
  "mode": "listen_select" | "translate_es_en" | "context_en",
  "prompt": "Instrucción clara en español para el estudiante",
  "english": "Frase o palabra clave en inglés (siempre en inglés correcto)",
  "options": ["Opción correcta", "Distractor 1", "Distractor 2", "Distractor 3"],
  "correctIndex": 0,
  "explanation": "Explicación amigable en español de por qué esa es la respuesta correcta y vocabulario clave"
}

Reglas:
- Pon SIEMPRE la respuesta correcta en el índice 0 de "options" (el sistema las mezclará automáticamente).
- Si mode es "listen_select", "english" va en inglés y las 4 "options" son posibles traducciones en español.
- Si mode es "translate_es_en", "prompt" pide traducir una frase en español y las 4 "options" están en inglés.
- Responde ÚNICAMENTE con el array JSON válido.`;
}

function shuffleQuestionOptions(q) {
  if (!q.options || q.options.length === 0) return q;
  const correctText = q.options[q.correctIndex || 0];
  const shuffled = [...q.options].sort(() => Math.random() - 0.5);
  return {
    ...q,
    options: shuffled,
    correctIndex: shuffled.indexOf(correctText)
  };
}

// ============================================================
// EJECUCIÓN DE LECCIONES Y HERRAMIENTAS DE COMPRENSIÓN
// ============================================================
async function startMission(type, btnEl) {
  sessionCorrect = 0;
  sessionXp = 0;
  currentQIndex = 0;

  if (type === "review") {
    const saved = currentProfile.mistakes || [];
    if (saved.length === 0) {
      alert("¡No tienes preguntas pendientes por repasar! Elige una misión nueva.");
      return;
    }
    activeQuestions = saved.slice(0, 5).map(shuffleQuestionOptions);
    launchLessonView();
    return;
  }

  if (type === "ai") {
    if (btnEl) btnEl.textContent = "⏳ Creando misión con Gemini...";
    try {
      const prompt = buildGeminiPromptForProfile(currentProfile, 5);
      const generated = await callGeminiAPI(prompt);
      if (Array.isArray(generated) && generated.length > 0) {
        activeQuestions = generated.map(shuffleQuestionOptions);
        launchLessonView();
        return;
      }
    } catch (err) {
      console.warn("Fallback a lección local por:", err.message);
      if (err.message === "NO_API_KEY") {
        alert("No se detectó tu Gemini API Key. Ábrela en ⚙️, pégala y pulsa Guardar.");
      } else {
        alert(`No se pudo conectar con Gemini (${err.message}). Cargando lección local.`);
      }
    } finally {
      if (btnEl) btnEl.textContent = "Iniciar Misión con IA →";
    }
  }

  const bank = LOCAL_LESSONS[currentProfile.id] || LOCAL_LESSONS.adult39;
  activeQuestions = bank.map(shuffleQuestionOptions);
  launchLessonView();
}

function launchLessonView() {
  switchView("lessonView");
  renderCurrentQuestion();
}

function renderCurrentQuestion() {
  const q = activeQuestions[currentQIndex];
  if (!q) {
    finishLesson();
    return;
  }

  const total = activeQuestions.length;
  document.getElementById("lessonProgressBar").style.width = `${((currentQIndex + 1) / total) * 100}%`;
  document.getElementById("lessonCounter").textContent = `${currentQIndex + 1} / ${total}`;

  document.getElementById("qTopicBadge").textContent = q.topic || "Práctica";
  document.getElementById("qModeBadge").textContent =
    q.mode === "listen_select" ? "🎧 Comprensión Auditiva" :
    q.mode === "speak" ? "🎙️ Pronunciación" : "🧩 Vocabulario y Sentido";

  document.getElementById("qPromptText").textContent = q.prompt;

  document.getElementById("hintPanel").classList.add("hidden");
  document.getElementById("feedbackBanner").classList.add("hidden");

  const audioBox = document.getElementById("audioBox");
  const phraseBox = document.getElementById("englishPhraseBox");
  const btnReveal = document.getElementById("btnRevealText");

  if (q.english) {
    audioBox.classList.remove("hidden");
    phraseBox.textContent = `🇺🇸 "${q.english}"`;

    if (q.mode === "speak") {
      // En ejercicio de micrófono se muestra para poder leerla al pronunciar
      textRevealed = true;
      phraseBox.classList.remove("hidden");
      btnReveal.classList.remove("hidden");
      btnReveal.textContent = "🙈 Ocultar frase";
    } else {
      // En el resto de ejercicios arranca OCULTA con botón para verla/ocultarla
      textRevealed = false;
      phraseBox.classList.add("hidden");
      btnReveal.classList.remove("hidden");
      btnReveal.textContent = "👁️ Ver frase en inglés";
    }
    setTimeout(() => speakCurrentPhrase(currentProfile.age <= 7 ? 0.85 : 1.0), 250);
  } else {
    audioBox.classList.add("hidden");
    phraseBox.classList.add("hidden");
    btnReveal.classList.add("hidden");
  }

  const optionsGrid = document.getElementById("optionsGrid");
  const speechBox = document.getElementById("speechBox");
  optionsGrid.innerHTML = "";

  if (q.mode === "speak") {
    speechBox.classList.remove("hidden");
    document.getElementById("speechTranscript").textContent = "Presiona el micrófono y pronuncia la frase...";
  } else {
    speechBox.classList.add("hidden");
    (q.options || []).forEach((opt, idx) => {
      const btn = document.createElement("button");
      btn.className = "option-btn";
      btn.textContent = opt;
      btn.onclick = () => selectOption(idx, btn);
      optionsGrid.appendChild(btn);
    });
  }
}

// ============================================================
// HERRAMIENTAS DE AYUDA CUANDO NO SE ENTIENDE UNA LECCIÓN
// ============================================================
function toggleRevealEnglish() {
  const phraseBox = document.getElementById("englishPhraseBox");
  const btnReveal = document.getElementById("btnRevealText");
  textRevealed = !textRevealed;
  if (textRevealed) {
    phraseBox.classList.remove("hidden");
    btnReveal.textContent = "🙈 Ocultar frase";
  } else {
    phraseBox.classList.add("hidden");
    btnReveal.textContent = "👁️ Ver frase en inglés";
  }
}

function showLessonHint() {
  const q = activeQuestions[currentQIndex];
  const panel = document.getElementById("hintPanel");
  panel.classList.remove("hidden");
  panel.innerHTML = `
    <strong>💡 Guía rápida para entender esta lección:</strong><br/>
    • <strong>Frase completa en inglés:</strong> "${q.english || q.prompt}"<br/>
    • <strong>Explicación:</strong> ${q.explanation || "Escucha despacio con el botón 🐢 Lento e identifica las palabras principales."}<br/>
    • Si deseas practicar con otra oración similar antes de responder, pulsa <strong>🔄 Otro ejemplo igual</strong>.
  `;
}

async function loadSimilarQuestion() {
  const q = activeQuestions[currentQIndex];
  const btn = document.getElementById("btnAnotherExample");
  const originalText = btn.textContent;
  btn.textContent = "⏳ Generando otro ejemplo...";
  btn.disabled = true;

  try {
    const prompt = buildGeminiPromptForProfile(currentProfile, 1, `${q.topic} (${q.english})`);
    const generated = await callGeminiAPI(prompt);
    if (Array.isArray(generated) && generated.length > 0) {
      activeQuestions[currentQIndex] = shuffleQuestionOptions(generated[0]);
      renderCurrentQuestion();
      return;
    }
  } catch (e) {
    const bank = LOCAL_LESSONS[currentProfile.id] || LOCAL_LESSONS.adult39;
    const alt = bank[Math.floor(Math.random() * bank.length)];
    activeQuestions[currentQIndex] = shuffleQuestionOptions(alt);
    renderCurrentQuestion();
  } finally {
    btn.textContent = originalText;
    btn.disabled = false;
  }
}

function skipCurrentQuestion() {
  const q = activeQuestions[currentQIndex];
  if (q && currentProfile) {
    currentProfile.mistakes = currentProfile.mistakes || [];
    if (!currentProfile.mistakes.some((m) => m.english === q.english)) {
      currentProfile.mistakes.push(q);
      saveState();
    }
  }
  nextQuestion();
}

// ============================================================
// EVALUACIÓN DE RESPUESTAS Y VOZ
// ============================================================
function selectOption(selectedIdx, btnElement) {
  const q = activeQuestions[currentQIndex];
  const buttons = document.querySelectorAll(".option-btn");
  buttons.forEach((b) => (b.disabled = true));

  const isCorrect = selectedIdx === q.correctIndex;
  const banner = document.getElementById("feedbackBanner");
  const title = document.getElementById("feedbackTitle");
  const detail = document.getElementById("feedbackDetail");

  banner.classList.remove("hidden", "success", "error");

  const fullEnglishText = q.english ? `🇺🇸 Frase completa: "${q.english}" — ` : "";

  if (isCorrect) {
    playTone("success");
    btnElement.classList.add("correct");
    banner.classList.add("success");
    title.textContent = "✅ ¡Excelente!";
    detail.textContent = `${fullEnglishText}${q.explanation || ""}`;
    sessionCorrect++;
    sessionXp += 15;

    if (currentProfile.mistakes) {
      currentProfile.mistakes = currentProfile.mistakes.filter((m) => m.english !== q.english);
    }
  } else {
    playTone("error");
    btnElement.classList.add("wrong");
    if (buttons[q.correctIndex]) {
      buttons[q.correctIndex].classList.add("correct");
    }
    banner.classList.add("error");
    title.textContent = "❌ Casi... ¡Revisa la frase completa!";
    detail.textContent = `${fullEnglishText}Respuesta correcta: "${q.options[q.correctIndex]}". ${q.explanation || ""}`;

    currentProfile.mistakes = currentProfile.mistakes || [];
    if (!currentProfile.mistakes.some((m) => m.english === q.english)) {
      currentProfile.mistakes.push(q);
    }
  }
}

function speakCurrentPhrase(rate = 1.0) {
  const q = activeQuestions[currentQIndex];
  if (!q || !q.english || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(q.english);
  utter.lang = "en-US";
  utter.rate = rate;
  window.speechSynthesis.speak(utter);
}

function startSpeechRecognition() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const transcriptEl = document.getElementById("speechTranscript");
  const btnMic = document.getElementById("btnMic");

  if (!SpeechRec) {
    transcriptEl.textContent = "Este navegador no soporta reconocimiento de voz (usa Google Chrome o Edge).";
    return;
  }

  try {
    const recognition = new SpeechRec();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    btnMic.textContent = "🔴 Escuchando... habla ahora";
    transcriptEl.textContent = "Habla cerca del micrófono en inglés...";

    let capturedText = "";

    recognition.onresult = (event) => {
      capturedText = Array.from(event.results)
        .map((r) => r[0].transcript)
        .join("");
      transcriptEl.textContent = `Escuchando: "${capturedText}"`;
    };

    recognition.onend = () => {
      btnMic.textContent = "🎙️ Tocar y hablar en inglés";
      if (capturedText.trim().length > 0) {
        playTone("success");
        const banner = document.getElementById("feedbackBanner");
        banner.classList.remove("hidden", "error");
        banner.classList.add("success");
        document.getElementById("feedbackTitle").textContent = "✅ ¡Buena pronunciación!";
        document.getElementById("feedbackDetail").textContent = `Dijiste: "${capturedText}" | 🇺🇸 Frase completa: "${activeQuestions[currentQIndex].english}"`;
        sessionCorrect++;
        sessionXp += 20;
      } else {
        transcriptEl.textContent = "No entró señal de voz. Revisa el ícono de micrófono en la barra del navegador o pulsa continuar abajo.";
      }
    };

    recognition.onerror = (event) => {
      btnMic.textContent = "🎙️ Tocar y hablar en inglés";
      if (event.error === "not-allowed") {
        transcriptEl.textContent = "Permiso denegado: haz clic en el candado/ícono junto a la URL arriba y permite el Micrófono.";
      } else if (event.error === "no-speech") {
        transcriptEl.textContent = "El micrófono está activo pero no detectó sonido. Verifica que no esté silenciado en Windows.";
      } else if (event.error === "network") {
        transcriptEl.textContent = "El reconocimiento de voz de Chrome requiere conexión estable a internet.";
      } else {
        transcriptEl.textContent = `Aviso de micrófono (${event.error}). Puedes intentar de nuevo o pulsar continuar abajo.`;
      }
    };

    recognition.start();
  } catch (e) {
    transcriptEl.textContent = "No se pudo iniciar el micrófono. Pulsa continuar abajo para avanzar.";
  }
}

function skipSpeechAsRead() {
  sessionCorrect++;
  sessionXp += 10;
  nextQuestion();
}

function nextQuestion() {
  currentQIndex++;
  if (currentQIndex < activeQuestions.length) {
    renderCurrentQuestion();
  } else {
    finishLesson();
  }
}

function exitLesson() {
  if (confirm("¿Seguro que quieres salir de esta lección?")) {
    openProfileDashboard(currentProfile.id);
  }
}

async function finishLesson() {
  const today = getTodayStr();
  currentProfile.xp += sessionXp;
  if (currentProfile.lastPlayedDate !== today) {
    currentProfile.streak += 1;
    currentProfile.lastPlayedDate = today;
  }

  const allDone = appState.profiles.every((p) => p.lastPlayedDate === today);
  if (allDone && appState.lastTeamDate !== today) {
    appState.teamStreak += 1;
    appState.lastTeamDate = today;
  }

  await saveState();

  const acc = Math.round((sessionCorrect / Math.max(1, activeQuestions.length)) * 100);
  document.getElementById("sumXp").textContent = `+${sessionXp} XP`;
  document.getElementById("sumAcc").textContent = `${acc}%`;
  document.getElementById("sumStreak").textContent = `${currentProfile.streak} días`;
  switchView("summaryView");
}

// ============================================================
// PANEL ADMINISTRADOR
// ============================================================
function openAdminModal() {
  renderAdminProfilesForm();
  renderSchoolTopicsList();
  document.getElementById("adminGeminiKey").value = appState.geminiApiKey || "";
  document.getElementById("adminNewPin").value = appState.adminPin || "0000";
  document.getElementById("geminiTestResult").textContent = "Se guarda en Firebase para funcionar en todos tus dispositivos.";
  document.getElementById("adminModal").classList.remove("hidden");
}

function closeAdminModal() {
  document.getElementById("adminModal").classList.add("hidden");
  renderHome();
}

function switchAdminTab(tabName, btn) {
  document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
  document.querySelectorAll(".admin-tab-content").forEach((c) => c.classList.remove("active"));
  btn.classList.add("active");
  document.getElementById(`tab-${tabName}`).classList.add("active");
}

function renderAdminProfilesForm() {
  const container = document.getElementById("adminProfilesForm");
  container.innerHTML = "";
  appState.profiles.forEach((p, idx) => {
    container.innerHTML += `
      <div class="admin-profile-row">
        <input type="text" id="profName_${idx}" value="${p.name}" placeholder="Nombre" />
        <input type="number" id="profAge_${idx}" value="${p.age}" placeholder="Edad" />
        <input type="text" id="profPin_${idx}" value="${p.pin}" maxlength="4" placeholder="PIN" />
      </div>
    `;
  });
}

async function saveAdminProfiles() {
  appState.profiles.forEach((p, idx) => {
    const newName = document.getElementById(`profName_${idx}`).value.trim();
    const newAge = parseInt(document.getElementById(`profAge_${idx}`).value, 10);
    const newPin = document.getElementById(`profPin_${idx}`).value.trim();
    if (newName) p.name = newName;
    if (!isNaN(newAge)) p.age = newAge;
    if (newPin.length === 4) p.pin = newPin;
  });
  await saveState();
  alert("✅ Perfiles actualizados y guardados en la nube.");
}

function renderSchoolTopicsList() {
  const list = document.getElementById("schoolTopicsList");
  list.innerHTML = "";
  (appState.schoolTopics || []).forEach((t, idx) => {
    list.innerHTML += `
      <li>
        <span>📘 ${t}</span>
        <button class="btn-secondary" onclick="removeSchoolTopic(${idx})">Eliminar</button>
      </li>
    `;
  });
}

async function addSchoolTopic() {
  const input = document.getElementById("newSchoolTopic");
  const val = input.value.trim();
  if (!val) return;
  appState.schoolTopics = appState.schoolTopics || [];
  appState.schoolTopics.push(val);
  input.value = "";
  renderSchoolTopicsList();
  await saveState();
}

async function removeSchoolTopic(idx) {
  appState.schoolTopics.splice(idx, 1);
  renderSchoolTopicsList();
  await saveState();
}

async function testGeminiConnection() {
  const tempKey = document.getElementById("adminGeminiKey").value.trim();
  const statusEl = document.getElementById("geminiTestResult");
  if (!tempKey) {
    statusEl.textContent = "⚠️ Pega primero tu API Key en el campo de arriba.";
    return;
  }
  appState.geminiApiKey = tempKey;
  statusEl.textContent = "⏳ Probando conexión con Gemini...";
  try {
    const res = await callGeminiAPI('Responde únicamente con este JSON: ["OK"]');
    if (Array.isArray(res)) {
      statusEl.textContent = "✅ ¡Conexión exitosa con Gemini! No olvides pulsar Guardar Configuración.";
      statusEl.style.color = "#15803d";
    }
  } catch (err) {
    statusEl.textContent = `❌ Error: ${err.message}. Verifica que la clave sea válida en Google AI Studio.`;
    statusEl.style.color = "#dc2626";
  }
}

async function saveSystemSettings() {
  const key = document.getElementById("adminGeminiKey").value.trim();
  const pin = document.getElementById("adminNewPin").value.trim();
  appState.geminiApiKey = key;
  if (pin.length === 4) {
    appState.adminPin = pin;
  }
  await saveState();
  alert("✅ Configuración guardada y sincronizada en Firebase.");
}

async function adjustTeamStreak(delta) {
  appState.teamStreak = Math.max(0, (appState.teamStreak || 0) + delta);
  await saveState();
  renderHome();
  alert(`🔥 Racha de equipo ajustada a ${appState.teamStreak} días.`);
}

async function adjustShields(delta) {
  appState.shields = Math.max(0, (appState.shields || 0) + delta);
  await saveState();
  renderHome();
  alert(`🛡️ Escudos disponibles: ${appState.shields}.`);
}

function exportBackupJson() {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(appState, null, 2));
  const dl = document.createElement("a");
  dl.setAttribute("href", dataStr);
  dl.setAttribute("download", `gualingo_respaldo_${getTodayStr()}.json`);
  document.body.appendChild(dl);
  dl.click();
  dl.remove();
}

window.addEventListener("DOMContentLoaded", initApp);