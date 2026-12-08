// ============================================================
// CONFIGURACIÓN DE FIREBASE (Pega aquí tus credenciales web)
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
let isFirebaseReady = false;
let appState = JSON.parse(localStorage.getItem("gualingo_state")) || structuredClone(DEFAULT_DATA);

let currentUser = null;
let pendingProfile = null;
let currentLesson = [];
let qIndex = 0;
let sessionScore = 0;
let selectedTokens = [];

// ============================================================
// INICIALIZACIÓN Y SINCRONIZACIÓN CON FIRESTORE
// ============================================================
async function initApp() {
  try {
    if (firebaseConfig.apiKey !== "TU_FIREBASE_API_KEY") {
      firebase.initializeApp(firebaseConfig);
      db = firebase.firestore();
      isFirebaseReady = true;
      await syncFromFirestore();
      setSyncBadge("🟢 Firebase Conectado");
    } else {
      setSyncBadge("🟡 Modo Local (Falta Firebase)");
    }
  } catch (err) {
    console.warn("Firebase fallback local:", err);
    setSyncBadge("🟠 Offline / Local");
  }

  checkDailyStreaksIntegrity();
  renderProfiles();
  renderFamilyHud();
}

function setSyncBadge(text) {
  const el = document.getElementById("syncStatus");
  if (el) el.textContent = text;
}

async function syncFromFirestore() {
  if (!isFirebaseReady) return;
  const docRef = db.collection("gualingo").doc("main_state");
  const snap = await docRef.get();
  if (snap.exists) {
    appState = { ...structuredClone(DEFAULT_DATA), ...snap.data() };
    localStorage.setItem("gualingo_state", JSON.stringify(appState));
  } else {
    await saveState();
  }
}

async function saveState() {
  localStorage.setItem("gualingo_state", JSON.stringify(appState));
  if (isFirebaseReady) {
    try {
      await db.collection("gualingo").doc("main_state").set(appState);
      setSyncBadge("🟢 Guardado en nube");
    } catch (e) {
      setSyncBadge("🟠 Error al sincronizar");
    }
  }
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function yesterdayISO() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

function checkDailyStreaksIntegrity() {
  const today = todayISO();
  const yesterday = yesterdayISO();
  appState.profiles.forEach(p => {
    if (p.lastDoneDate && p.lastDoneDate !== today && p.lastDoneDate !== yesterday) {
      p.streak = 0;
    }
  });
}

// ============================================================
// RENDER DE PANTALLA PRINCIPAL Y PERFILES
// ============================================================
function renderFamilyHud() {
  document.getElementById("teamStreak").textContent = appState.config.teamStreak || 0;
  document.getElementById("teamShields").textContent = appState.config.teamShields ?? 1;
}

function renderProfiles() {
  const grid = document.getElementById("profilesGrid");
  const dailyRow = document.getElementById("dailyCheckRow");
  const today = todayISO();

  grid.innerHTML = "";
  dailyRow.innerHTML = "";

  appState.profiles.forEach(profile => {
    const doneToday = profile.lastDoneDate === today;
    const levelLabel =
      profile.age <= 7 ? "Nivel Inicial • Visual y Audio" :
      profile.age <= 14 ? "Nivel Básico • Retos & Frases" :
      "Nivel Conversación • Oído & Habla";

    const card = document.createElement("div");
    card.className = "profile-card";
    card.onclick = () => promptProfilePin(profile);
    card.innerHTML = `
      <span class="profile-avatar">${profile.avatar}</span>
      <h3>${profile.name}</h3>
      <span class="profile-age-tag">${profile.age} años</span>
      <div class="profile-meta">${levelLabel}</div>
      <div class="profile-meta" style="margin-top:8px;">🔥 ${profile.streak} días • ⚡ ${profile.xp} XP</div>
    `;
    grid.appendChild(card);

    const chip = document.createElement("div");
    chip.className = `daily-chip ${doneToday ? "done" : ""}`;
    chip.innerHTML = `<span>${profile.avatar} ${profile.name}</span><span>${doneToday ? "✅ Listo" : "⏳ Pendiente"}</span>`;
    dailyRow.appendChild(chip);
  });
}

function promptProfilePin(profile) {
  pendingProfile = profile;
  document.getElementById("pinModalTitle").textContent = `${profile.avatar} Hola, ${profile.name}`;
  document.getElementById("pinInput").value = "";
  document.getElementById("pinError").classList.add("hidden");
  document.getElementById("pinModal").classList.remove("hidden");
  setTimeout(() => document.getElementById("pinInput").focus(), 100);
}

function confirmProfilePin() {
  const val = document.getElementById("pinInput").value.trim();
  if (val === pendingProfile.pin) {
    currentUser = pendingProfile;
    closeModal("pinModal");
    openDashboard();
  } else {
    document.getElementById("pinError").classList.remove("hidden");
  }
}

function closeModal(id) {
  document.getElementById(id).classList.add("hidden");
}

function goHome() {
  currentUser = null;
  switchScreen("screenProfiles");
  renderProfiles();
  renderFamilyHud();
}

function switchScreen(screenId) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(screenId).classList.add("active");
}

// ============================================================
// TABLERO PERSONALIZADO POR EDAD
// ============================================================
function openDashboard() {
  switchScreen("screenDashboard");
  document.getElementById("userBanner").textContent = `${currentUser.avatar} ${currentUser.name}`;
  document.getElementById("userXp").textContent = currentUser.xp;
  document.getElementById("userStreak").textContent = currentUser.streak;

  renderInterests();
  renderModes();
  renderSchoolModules();
}

function renderInterests() {
  const box = document.getElementById("interestChips");
  box.innerHTML = "";
  currentUser.interests.forEach((item, idx) => {
    const span = document.createElement("span");
    span.className = "interest-chip";
    span.innerHTML = `${item} <button onclick="removeUserInterest(${idx})" title="Quitar">×</button>`;
    box.appendChild(span);
  });
}

function toggleAddInterest() {
  document.getElementById("addInterestForm").classList.toggle("hidden");
}

async function addUserInterest() {
  const input = document.getElementById("newInterestInput");
  const val = input.value.trim();
  if (!val) return;
  currentUser.interests.push(val);
  input.value = "";
  document.getElementById("addInterestForm").classList.add("hidden");
  renderInterests();
  await saveState();
}

async function removeUserInterest(idx) {
  currentUser.interests.splice(idx, 1);
  renderInterests();
  await saveState();
}

function renderModes() {
  const grid = document.getElementById("modesGrid");
  const isKid = currentUser.age <= 7;
  const isTeen = currentUser.age > 7 && currentUser.age <= 14;

  const modes = isKid
    ? [
        { id: "daily", icon: "🎮", title: "Aventura Diaria (3 min)", desc: "Palabras con sonido e imágenes de tus héroes favoritos." },
        { id: "ai", icon: "✨", title: "Misión Mágica con IA", desc: "Juego nuevo creado al instante con Mario, Ben 10, Spider-Man o Bob Esponja." },
        { id: "speak", icon: "🎤", title: "Habla como Héroe", desc: "Escucha palabras fáciles y repítelas en el micrófono." }
      ]
    : isTeen
    ? [
        { id: "daily", icon: "⚡", title: "Entrenamiento Diario (5 min)", desc: "Frases, oído y armado de oraciones con música y anime." },
        { id: "ai", icon: "🤖", title: "Reto Infinito IA", desc: "Diálogos y preguntas personalizadas según tus intereses actuales." },
        { id: "review", icon: "🧠", title: "Repaso de Errores", desc: "Refuerza justo las palabras que fallaste antes." }
      ]
    : [
        { id: "daily", icon: "🎧", title: "Sesión Oído y Habla (8 min)", desc: "Shadowing, expresiones reales y comprensión auditiva." },
        { id: "ai", icon: "🎬", title: "Escena con IA (Series)", desc: "Practica conversación inspirada en Stranger Things, GoT o Avengers." },
        { id: "review", icon: "🔁", title: "Cola de Memoria Activa", desc: "Repaso inteligente de expresiones difíciles." }
      ];

  grid.innerHTML = modes
    .map(
      m => `
      <div class="mode-card" onclick="startMode('${m.id}')">
        <span class="mode-icon">${m.icon}</span>
        <h4>${m.title}</h4>
        <p>${m.desc}</p>
      </div>`
    )
    .join("");
}

function renderSchoolModules() {
  const section = document.getElementById("schoolSection");
  const grid = document.getElementById("schoolCardsGrid");
  // Visible siempre para 6 años o si existen módulos cargados
  section.classList.toggle("hidden", currentUser.age > 8 && appState.schoolModules.length === 0);

  grid.innerHTML = appState.schoolModules
    .map(
      mod => `
      <div class="school-item-card" onclick="startSchoolModule('${mod.id}')">
        <strong>${mod.subject}</strong>
        <h4 style="margin:6px 0;">${mod.topic}</h4>
        <span class="muted">Tema: ${mod.theme} • ${mod.items.length} retos</span>
      </div>`
    )
    .join("");
}

// ============================================================
// MOTOR DE LECCIONES (HÍBRIDO LOCAL + GEMINI IA)
// ============================================================
async function startMode(modeId) {
  if (modeId === "ai") {
    await startAILesson();
    return;
  }

  if (modeId === "review" && currentUser.weakTopics && currentUser.weakTopics.length > 0) {
    currentLesson = [...currentUser.weakTopics];
  } else {
    const bank = BUILTIN_LESSONS[currentUser.level] || BUILTIN_LESSONS.conversacion;
    currentLesson = structuredClone(bank);
    if (modeId === "speak") {
      currentLesson = currentLesson.filter(q => q.type === "speak").concat(currentLesson.slice(0, 2));
    }
  }

  launchLessonPlayer();
}

function startSchoolModule(modId) {
  const mod = appState.schoolModules.find(m => m.id === modId);
  if (!mod) return;
  currentLesson = structuredClone(mod.items);
  launchLessonPlayer();
}

async function startAILesson() {
  const apiKey = appState.config.geminiApiKey;
  if (!apiKey) {
    alert("Aún no has puesto tu Gemini API Key en el Panel Admin (⚙️). Se cargará una misión del banco local.");
    startMode("daily");
    return;
  }

  switchScreen("screenLesson");
  document.getElementById("lessonStage").innerHTML = `
    <div style="text-align:center; padding:40px 10px;">
      <h2>✨ Creando misión personalizada con IA...</h2>
      <p class="muted">Adaptando nivel (${currentUser.age} años) e intereses: ${currentUser.interests.join(", ")}</p>
    </div>`;

  const prompt = `Genera exactamente 5 ejercicios de inglés en formato JSON puro (sin markdown) para un estudiante de ${currentUser.age} años (nivel: ${currentUser.level}) cuyos intereses son: ${currentUser.interests.join(", ")}.
Reglas pedagógicas:
- Si tiene 6 años: palabras sueltas muy simples, emojis en las opciones, consignas en español corto, tipo "choice" o "speak".
- Si tiene 12 años: inglés escolar básico A1-A2 con temática otaku/música, mezcla "choice", "order" y "speak".
- Si tiene 39 o 41 años: enfoque en escuchar y hablar (expresiones naturales de series como Stranger Things, Game of Thrones, Avengers), mezcla "choice", "order" y "speak".

Formato JSON exacto requerido (array de 5 objetos):
[
  {
    "type": "choice",
    "badge": "Tema",
    "prompt": "Pregunta en español",
    "speakText": "Frase o palabra en inglés para pronunciar",
    "options": ["Opción 1", "Opción 2", "Opción 3", "Opción 4"],
    "answer": "Opción 1",
    "explanation": "Explicación breve en español"
  }
]`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" }
        })
      }
    );
    const data = await res.json();
    const rawText = data.candidates[0].content.parts[0].text;
    currentLesson = JSON.parse(rawText);
    launchLessonPlayer();
  } catch (err) {
    console.error("Error Gemini:", err);
    alert("No se pudo conectar con Gemini en este momento. Cargando lección local.");
    startMode("daily");
  }
}

function launchLessonPlayer() {
  qIndex = 0;
  sessionScore = 0;
  switchScreen("screenLesson");
  renderQuestion();
}

function renderQuestion() {
  const q = currentLesson[qIndex];
  const stage = document.getElementById("lessonStage");
  const fb = document.getElementById("lessonFeedback");
  fb.classList.add("hidden");
  fb.className = "lesson-feedback hidden";

  stage.className = currentUser.age <= 7 ? "lesson-stage kid-mode" : "lesson-stage";

  const pct = (qIndex / currentLesson.length) * 100;
  document.getElementById("lessonProgress").style.width = `${pct}%`;
  document.getElementById("lessonCounter").textContent = `${qIndex + 1} / ${currentLesson.length}`;

  let html = `
    <span class="q-badge">${q.badge || "Misión GUALINGO"}</span>
    <div class="q-prompt">${q.prompt}</div>
  `;

  if (q.speakText) {
    html += `<button class="audio-btn" onclick="speakEnglish('${escapeQuotes(q.speakText)}')">🔊 Escuchar pronunciación</button>`;
  }

  if (q.type === "choice") {
    html += `<div class="options-grid">
      ${q.options
        .map(
          opt => `<button class="option-btn" onclick="checkChoice(this, '${escapeQuotes(opt)}')">${opt}</button>`
        )
        .join("")}
    </div>`;
  } else if (q.type === "order") {
    selectedTokens = [];
    const shuffled = [...q.tokens].sort(() => Math.random() - 0.5);
    html += `
      <div class="answer-slots" id="answerSlots"></div>
      <div class="word-bank" id="wordBank">
        ${shuffled.map((t, i) => `<button class="word-token" id="tok_${i}" onclick="pickToken('${escapeQuotes(t)}', 'tok_${i}')">${t}</button>`).join("")}
      </div>
      <div class="inline-form">
        <button class="btn-secondary" onclick="renderQuestion()">↺ Reiniciar orden</button>
        <button class="btn-primary" onclick="checkOrder()">Comprobar frase</button>
      </div>
    `;
  } else if (q.type === "speak") {
    html += `
      <div class="speak-box">
        <p style="font-size:20px; font-weight:900; margin-top:0;">"${q.speakText}"</p>
        <button class="mic-btn" id="micBtn" onclick="startSpeechCheck()">🎤 Presiona y habla en inglés</button>
        <p id="speechHeard" class="muted" style="margin-top:10px;">El navegador escuchará tu pronunciación.</p>
      </div>
    `;
  }

  stage.innerHTML = html;

  // Para 6 años, reproducir audio automáticamente al entrar a la tarjeta
  if (currentUser.age <= 7 && q.speakText) {
    setTimeout(() => speakEnglish(q.speakText), 250);
  }
}

function escapeQuotes(str) {
  return String(str).replace(/'/g, "\\'");
}

// ============================================================
// EVALUACIÓN DE RESPUESTAS Y VOZ (WEB SPEECH API)
// ============================================================
function speakEnglish(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "en-US";
  utter.rate = currentUser.age <= 7 ? 0.82 : 0.95;
  window.speechSynthesis.speak(utter);
}

function checkChoice(btn, chosen) {
  const q = currentLesson[qIndex];
  const isCorrect = chosen.trim().toLowerCase() === q.answer.trim().toLowerCase();
  document.querySelectorAll(".option-btn").forEach(b => (b.disabled = true));
  btn.classList.add(isCorrect ? "correct" : "wrong");
  handleResult(isCorrect, q);
}

function pickToken(word, btnId) {
  const btn = document.getElementById(btnId);
  btn.disabled = true;
  btn.style.opacity = "0.4";
  selectedTokens.push(word);
  const slot = document.createElement("span");
  slot.className = "word-token";
  slot.textContent = word;
  document.getElementById("answerSlots").appendChild(slot);
}

function checkOrder() {
  const q = currentLesson[qIndex];
  const built = selectedTokens.join(" ").trim();
  const isCorrect = built.toLowerCase() === q.answer.trim().toLowerCase();
  handleResult(isCorrect, q);
}

function startSpeechCheck() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const q = currentLesson[qIndex];

  if (!SpeechRecognition) {
    // Fallback si el navegador no soporta reconocimiento de voz
    handleResult(true, { ...q, explanation: "Tu navegador no tiene micrófono activo, pero practicaste la lectura en voz alta." });
    return;
  }

  const rec = new SpeechRecognition();
  rec.lang = "en-US";
  rec.interimResults = false;
  const micBtn = document.getElementById("micBtn");
  micBtn.classList.add("listening");
  micBtn.textContent = "🎙️ Escuchando...";

  rec.onresult = event => {
    micBtn.classList.remove("listening");
    micBtn.textContent = "🎤 Presiona y habla en inglés";
    const transcript = event.results[0][0].transcript.toLowerCase().replace(/[.,!?]/g, "").trim();
    document.getElementById("speechHeard").textContent = `Escuché: "${transcript}"`;
    const target = (q.expectedSpeech || q.speakText).toLowerCase().replace(/[.,!?]/g, "").trim();
    const isMatch = transcript.includes(target) || target.includes(transcript);
    handleResult(isMatch, q);
  };

  rec.onerror = () => {
    micBtn.classList.remove("listening");
    micBtn.textContent = "🎤 Intentar de nuevo";
  };

  rec.start();
}

function handleResult(isCorrect, q) {
  const fb = document.getElementById("lessonFeedback");
  fb.classList.remove("hidden");

  if (isCorrect) {
    sessionScore += 10;
    playTone(580, 0.14);
    fb.classList.add("ok");
    document.getElementById("feedbackTitle").textContent = "✅ ¡Excelente!";
    document.getElementById("feedbackDetail").textContent = q.explanation || "¡Sigue así!";
  } else {
    playTone(220, 0.2);
    fb.classList.add("bad");
    document.getElementById("feedbackTitle").textContent = "❌ Casi... revisemos:";
    document.getElementById("feedbackDetail").textContent = `Respuesta esperada: ${q.answer || q.speakText}. ${q.explanation || ""}`;
    // Guardar en cola de repaso
    currentUser.weakTopics = currentUser.weakTopics || [];
    if (currentUser.weakTopics.length < 10) currentUser.weakTopics.push(q);
  }
}

function playTone(freq, duration) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    osc.frequency.value = freq;
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (e) {}
}

async function nextQuestion() {
  qIndex++;
  if (qIndex < currentLesson.length) {
    renderQuestion();
  } else {
    await finishLesson();
  }
}

async function finishLesson() {
  document.getElementById("lessonProgress").style.width = "100%";
  const today = todayISO();

  currentUser.xp += sessionScore + 20;
  if (currentUser.lastDoneDate !== today) {
    currentUser.streak += 1;
    currentUser.lastDoneDate = today;
  }

  // Verificar si los 4 miembros de la familia completaron hoy
  const allFourDone = appState.profiles.every(p => p.lastDoneDate === today);
  let teamBonusMsg = "";
  if (allFourDone && appState.config.lastTeamCheckDate !== today) {
    appState.config.teamStreak += 1;
    appState.config.lastTeamCheckDate = today;
    teamBonusMsg = "🔥 ¡LOS 4 COMPLETARON HOY! Subió la Racha Familiar.";
  }

  await saveState();
  renderFamilyHud();

  document.getElementById("lessonStage").innerHTML = `
    <div style="text-align:center; padding:24px;">
      <div style="font-size:64px;">🏆</div>
      <h2>¡Misión Completada, ${currentUser.name}!</h2>
      <p style="font-size:18px; font-weight:800;">Ganaste +${sessionScore + 20} XP • Racha personal: 🔥 ${currentUser.streak} días</p>
      <p style="color:#c2410c; font-weight:900;">${teamBonusMsg}</p>
      <button class="btn-primary" style="margin-top:16px;" onclick="openDashboard()">Volver a mi tablero</button>
    </div>
  `;
  document.getElementById("lessonFeedback").classList.add("hidden");
}

function exitLesson() {
  openDashboard();
}

// ============================================================
// PANEL ADMINISTRADOR
// ============================================================
function openAdminModal() {
  document.getElementById("adminPinInput").value = "";
  document.getElementById("adminPinError").classList.add("hidden");
  document.getElementById("adminLoginBox").classList.remove("hidden");
  document.getElementById("adminContentBox").classList.add("hidden");
  document.getElementById("adminModal").classList.remove("hidden");
}

function unlockAdmin() {
  const pin = document.getElementById("adminPinInput").value.trim();
  if (pin === (appState.config.adminPin || "0000")) {
    document.getElementById("adminLoginBox").classList.add("hidden");
    document.getElementById("adminContentBox").classList.remove("hidden");
    populateAdminUI();
  } else {
    document.getElementById("adminPinError").classList.remove("hidden");
  }
}

function switchAdminTab(tabId, btn) {
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  document.querySelectorAll(".admin-tab-panel").forEach(p => p.classList.remove("active"));
  btn.classList.add("active");
  document.getElementById(tabId).classList.add("active");
}

function populateAdminUI() {
  const list = document.getElementById("adminProfilesList");
  list.innerHTML = appState.profiles
    .map(
      (p, i) => `
      <div class="admin-profile-row">
        <input type="text" id="adm_av_${i}" value="${p.avatar}" title="Emoji" />
        <input type="text" id="adm_nm_${i}" value="${p.name}" placeholder="Nombre" />
        <input type="number" id="adm_ag_${i}" value="${p.age}" placeholder="Edad" />
        <input type="text" id="adm_pn_${i}" value="${p.pin}" maxlength="4" placeholder="PIN" />
      </div>`
    )
    .join("");

  document.getElementById("adminGeminiKey").value = appState.config.geminiApiKey || "";
  document.getElementById("adminNewPin").value = appState.config.adminPin || "0000";
  renderAdminSchoolList();
}

async function saveAdminProfiles() {
  appState.profiles.forEach((p, i) => {
    p.avatar = document.getElementById(`adm_av_${i}`).value.trim() || p.avatar;
    p.name = document.getElementById(`adm_nm_${i}`).value.trim() || p.name;
    p.age = Number(document.getElementById(`adm_ag_${i}`).value) || p.age;
    p.pin = document.getElementById(`adm_pn_${i}`).value.trim() || p.pin;
  });
  await saveState();
  renderProfiles();
  alert("Perfiles actualizados correctamente.");
}

async function addSchoolModule() {
  const subject = document.getElementById("schoolSubject").value.trim();
  const topic = document.getElementById("schoolTopic").value.trim();
  const theme = document.getElementById("schoolTheme").value;
  const raw = document.getElementById("schoolRawItems").value.trim();

  if (!subject || !topic || !raw) {
    alert("Completa materia, tema y al menos una línea de contenido.");
    return;
  }

  const items = raw.split("\n").map(line => {
    const [prompt, answer, optsRaw] = line.split("|").map(s => s.trim());
    const options = optsRaw ? optsRaw.split(",").map(o => o.trim()) : [answer, "Otra opción"];
    return {
      type: "choice",
      badge: `${theme} • ${subject}`,
      prompt,
      speakText: answer,
      options,
      answer,
      explanation: `Respuesta correcta: ${answer}`
    };
  });

  appState.schoolModules.push({
    id: "sch_" + Date.now(),
    subject,
    topic,
    theme,
    items
  });

  document.getElementById("schoolSubject").value = "";
  document.getElementById("schoolTopic").value = "";
  document.getElementById("schoolRawItems").value = "";

  await saveState();
  renderAdminSchoolList();
  alert("Tema escolar agregado para el perfil de 6 años.");
}

async function generateSchoolModuleWithAI() {
  const subject = document.getElementById("schoolSubject").value.trim();
  const topic = document.getElementById("schoolTopic").value.trim();
  const theme = document.getElementById("schoolTheme").value;
  const apiKey = appState.config.geminiApiKey;

  if (!apiKey) return alert("Primero guarda tu Gemini API Key en la pestaña 'IA, Firebase y Rachas'.");
  if (!subject || !topic) return alert("Escribe primero la Materia y el Tema.");

  const prompt = `Crea 5 preguntas educativas muy fáciles para un niño de 6 años sobre la materia "${subject}" y el tema "${topic}", ambientadas con personajes de "${theme}". Responde SOLO en JSON válido con este formato:
[{"type":"choice","badge":"${theme} • ${subject}","prompt":"Pregunta corta con emoji","speakText":"palabra clave","options":["Opción 1","Opción 2","Opción 3"],"answer":"Opción 1","explanation":"Explicación alegre"}]`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" }
        })
      }
    );
    const data = await res.json();
    const items = JSON.parse(data.candidates[0].content.parts[0].text);
    appState.schoolModules.push({
      id: "sch_" + Date.now(),
      subject,
      topic,
      theme,
      items
    });
    await saveState();
    renderAdminSchoolList();
    alert("¡Módulo escolar generado con IA y publicado!");
  } catch (e) {
    alert("Error generando con IA. Revisa tu API Key.");
  }
}

function renderAdminSchoolList() {
  const box = document.getElementById("adminSchoolList");
  box.innerHTML = appState.schoolModules
    .map(
      (m, idx) => `
      <div class="daily-chip" style="margin-bottom:8px;">
        <span><strong>${m.subject}:</strong> ${m.topic} (${m.theme})</span>
        <button class="btn-secondary btn-small" onclick="deleteSchoolModule(${idx})">Eliminar</button>
      </div>`
    )
    .join("");
}

async function deleteSchoolModule(idx) {
  appState.schoolModules.splice(idx, 1);
  await saveState();
  renderAdminSchoolList();
}

async function adjustTeamStreak(delta) {
  appState.config.teamStreak = Math.max(0, (appState.config.teamStreak || 0) + delta);
  await saveState();
  renderFamilyHud();
}

async function adjustTeamShields(delta) {
  appState.config.teamShields = Math.max(0, (appState.config.teamShields || 0) + delta);
  await saveState();
  renderFamilyHud();
}

async function saveSystemSettings() {
  appState.config.geminiApiKey = document.getElementById("adminGeminiKey").value.trim();
  const newPin = document.getElementById("adminNewPin").value.trim();
  if (newPin.length === 4) appState.config.adminPin = newPin;
  await saveState();
  alert("Configuración guardada y sincronizada.");
}

function exportBackupJSON() {
  const blob = new Blob([JSON.stringify(appState, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `gualingo_respaldo_${todayISO()}.json`;
  a.click();
}

window.addEventListener("DOMContentLoaded", initApp);