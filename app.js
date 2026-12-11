// Everything is saved with "localStorage", a small storage box inside
//everything remains on this device

// =====================================================================
// 1. HELPERS: small recipes we use everywhere
// =====================================================================
function load(key, fallback) {
  const saved = localStorage.getItem(key);
  return saved ? JSON.parse(saved) : fallback;
}
function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}
function todayKey() {
  return new Date().toISOString().slice(0, 10); // e.g. "2026-12-09"
}
// Mix a list into random order
function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// =====================================================================
// 2. ALL QUOTES = the library (quotes.js) + the ones you added yourself
// =====================================================================
const myQuotes = load("myQuotes", []);
QUOTES.push(...myQuotes.map(q => ({ ...q, mine: true })));

// Feelings you added to a quote yourself with the "🏷 feels" button.
// Saved as { "quote text": ["sad", "happy"] }
function feelingsOf(quote) {
  const myTags = load("myTags", {});
  return myTags[quote.text] || quote.feelings;
}

// =====================================================================
// 3. QUOTE "PINS": the colourful boxes, like Pinterest
// =====================================================================
// Pairs of [background colour, text colour]. Add your own!
const PIN_COLOURS = [
  ["#ffe1e8", "#c2416b"],   // pink
  ["#fff1c9", "#b06f12"],   // butter yellow
  ["#dff3e4", "#2f7d4f"],   // mint
  ["#e2eaff", "#3f58c0"],   // sky blue
  ["#efe3ff", "#7c45c2"],   // lilac
  ["#ffe6d5", "#c95f22"],   // peach
  ["#d9f3f1", "#1f7f7a"],   // aqua
];

// Each quote always gets the same colour (worked out from its letters)
function colourFor(text) {
  let total = 0;
  for (const letter of text) total += letter.charCodeAt(0);
  return PIN_COLOURS[total % PIN_COLOURS.length];
}

const FEELING_NAMES = {
  sad: "Sad", anxious: "Worried", stressed: "Stressed", unmotivated: "Unmotivated",
  lonely: "Lonely", angry: "Angry", happy: "Happy",
};

// Draws a list of quotes as pins inside the box with this id
function drawPins(boxId, quotes, emptyMessage) {
  const box = document.getElementById(boxId);
  box.innerHTML = "";
  if (quotes.length === 0) {
    box.innerHTML = `<p class="empty">${emptyMessage || "Nothing here yet."}</p>`;
    return;
  }
  const favourites = load("favourites", []);

  quotes.forEach(q => {
    const [bg, ink] = colourFor(q.text);
    const pin = document.createElement("div");
    pin.className = "pin" + (q.text.length < 45 ? " big" : "");
    pin.style.setProperty("--pin-bg", bg);
    pin.style.setProperty("--pin-ink", ink);

    pin.innerHTML = `
      <p></p>
      <small></small>
      <div class="pin-actions">
        <button class="tag">🏷 feels</button>
        <button class="heart"></button>
      </div>`;
    pin.querySelector("p").textContent = `“${q.text}”`;
    pin.querySelector("small").textContent = `— ${q.author}`;

    const heart = pin.querySelector(".heart");
    heart.textContent = favourites.includes(q.text) ? "❤️" : "🤍";
    heart.addEventListener("click", () => {
      toggleFavourite(q.text);
      heart.textContent = load("favourites", []).includes(q.text) ? "❤️" : "🤍";
    });

    pin.querySelector(".tag").addEventListener("click", () => openTagSheet(q));
    box.appendChild(pin);
  });
}

function toggleFavourite(text) {
  let favourites = load("favourites", []);
  if (favourites.includes(text)) favourites = favourites.filter(t => t !== text);
  else favourites.push(text);
  save("favourites", favourites);
}

// =====================================================================
// 4. MOVING BETWEEN PAGES
// =====================================================================
function showScreen(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(id).classList.add("active");
  document.querySelectorAll(".bottom-nav button").forEach(b =>
    b.classList.toggle("active", b.dataset.go === id));
  window.scrollTo(0, 0);

  if (id === "discover") drawDiscover();
  if (id === "journal") { updateCompanion(); drawEmotionBars(); drawWeek(); drawgratefuls(); drawJournal(); }
  if (id === "me") { drawFavourites(); drawCompanions(); }
  if (id === "help") startBreathing();
}
// Any button with data-go="something" opens that page
document.addEventListener("click", e => {
  const btn = e.target.closest("[data-go]");
  if (btn) showScreen(btn.dataset.go);
});

// =====================================================================
// 5. DISCOVER PAGE: browse all the quotes
// =====================================================================
let discoverFilter = "all";
let discoverOrder = shuffle(QUOTES);   // a new random order each time the app opens

function drawDiscover() {
  const hour = new Date().getHours();
  document.getElementById("greeting").textContent =
    hour < 12 ? "Good morning ☀️" : hour < 18 ? "Good afternoon 🌸" : "Good evening 🌙";

  let list = discoverOrder;
  if (discoverFilter === "mine") list = list.filter(q => q.mine);
  else if (discoverFilter !== "all") list = list.filter(q => feelingsOf(q).includes(discoverFilter));
  drawPins("discover-board", list, "No quotes here yet. Add your own on the Me page!");
}

document.querySelectorAll("#discover-filters button").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#discover-filters button").forEach(b => b.classList.remove("selected"));
    btn.classList.add("selected");
    discoverFilter = btn.dataset.filter;
    drawDiscover();
  });
});

document.getElementById("shuffle").addEventListener("click", () => {
  discoverOrder = shuffle(QUOTES);
  drawDiscover();
});

// =====================================================================
// 6. "🏷 FEELS" POP-UP: choose how a quote makes you feel
// =====================================================================
let taggingQuote = null;

function openTagSheet(quote) {
  taggingQuote = quote;
  document.getElementById("tag-quote").textContent = `“${quote.text}”`;
  const current = feelingsOf(quote);
  document.querySelectorAll("#tag-chips button").forEach(b =>
    b.classList.toggle("selected", current.includes(b.dataset.feeling)));
  document.getElementById("tag-sheet").classList.remove("hidden");
}

document.querySelectorAll("#tag-chips button").forEach(btn =>
  btn.addEventListener("click", () => btn.classList.toggle("selected")));

document.getElementById("tag-done").addEventListener("click", () => {
  const chosen = [...document.querySelectorAll("#tag-chips button.selected")].map(b => b.dataset.feeling);
  const myTags = load("myTags", {});
  myTags[taggingQuote.text] = chosen;
  save("myTags", myTags);
  document.getElementById("tag-sheet").classList.add("hidden");
  drawDiscover();
});

// =====================================================================
// 7. JOURNAL PAGE: mood check-in, to-do list and diary
// =====================================================================
// --- Emotion bars (like a chart you can drag) ---
// Change the colours or add a new emotion here!
const EMOTIONS = [
  { id: "happy",   name: "Happy",   colour: "#f2bb45" },
  { id: "sad",     name: "Sad",     colour: "#7d5446" },
  { id: "calm",    name: "Calm",    colour: "#93ad55" },
  { id: "anxious", name: "Anxious", colour: "#8a8178" },
];

// Today's numbers, e.g. { happy: 48, sad: 33, calm: 27, anxious: 40 }
function todaysEmotions() {
  const all = load("emotions", {});
  return all[todayKey()] || { happy: 0, sad: 0, calm: 0, anxious: 0 };
}

function drawEmotionBars() {
  const box = document.getElementById("emotion-bars");
  box.innerHTML = "";
  const today = todaysEmotions();

  EMOTIONS.forEach(emotion => {
    const column = document.createElement("div");
    column.className = "emotion";
    column.innerHTML = `
      <div class="bar">
        <div class="bar-fill"></div>
        <span class="bar-label"></span>
      </div>
      <span class="emotion-name"></span>`;
    column.querySelector(".emotion-name").textContent = emotion.name;
    column.querySelector(".bar-fill").style.background = emotion.colour;

    const bar = column.querySelector(".bar");
    showPercent(column, today[emotion.id]);

    // Work out the percentage from where your finger (or mouse) is on the bar
    function setFromPointer(event) {
      const rect = bar.getBoundingClientRect();
      let percent = (rect.bottom - event.clientY) / rect.height * 100;
      percent = Math.round(Math.min(100, Math.max(0, percent)) / 5) * 5;  // 0–100, in steps of 5
      showPercent(column, percent);
      return percent;
    }

    bar.addEventListener("pointerdown", event => {
      try { bar.setPointerCapture(event.pointerId); } catch (e) {}  // keep following the finger while dragging
      setFromPointer(event);
    });
    bar.addEventListener("pointermove", event => {
      if (bar.hasPointerCapture(event.pointerId)) setFromPointer(event);
    });
    bar.addEventListener("pointerup", event => {
      const percent = setFromPointer(event);
      saveEmotion(emotion.id, percent);
    });

    box.appendChild(column);
  });
  updateHeavyNote();
}

// Fill the bar to the right height and write the % on it
function showPercent(column, percent) {
  column.querySelector(".bar-fill").style.height = percent + "%";
  const label = column.querySelector(".bar-label");
  label.textContent = percent + "%";
  label.classList.toggle("on-colour", percent >= 18);
}

function saveEmotion(id, percent) {
  const all = load("emotions", {});
  const today = todaysEmotions();
  today[id] = percent;
  all[todayKey()] = today;
  save("emotions", all);
  drawWeek();
  updateCompanion();
  updateHeavyNote();
}

// If sadness or worry is very high, gently offer support
function updateHeavyNote() {
  const t = todaysEmotions();
  document.getElementById("heavy-note").classList.toggle("hidden", !(t.sad >= 80 || t.anxious >= 80));
}

// The last 7 days, as tiny bar charts
function drawWeek() {
  const all = load("emotions", {});
  const week = document.getElementById("week");
  week.innerHTML = "";
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const day = d.toLocaleDateString(undefined, { weekday: "short" });
    const values = all[key] || {};
    const box = document.createElement("div");
    const mini = document.createElement("div");
    mini.className = "mini";
    EMOTIONS.forEach(e => {
      const stick = document.createElement("i");
      stick.style.height = Math.max(3, values[e.id] || 0) + "%";
      stick.style.background = values[e.id] ? e.colour : "#eadfe3";
      mini.appendChild(stick);
    });
    box.appendChild(mini);
    box.insertAdjacentHTML("beforeend", `<small>${day}</small>`);
    week.appendChild(box);
  }
}

// --- To-do list ---
function addTodo() {
const input = document.getElementById("todo-text");
const text = input.value.trim(); 
if (text === "") return;
const todos = load("todos", []);
todos.push({ text: text, done: false });
save("todos", todos);
input.value = "";
drawTodos();
}
document.getElementById("add-todo").addEventListener("click", addTodo);
document.getElementById("todo-text").addEventListener("keydown", e => {
  
if (e.key === "Enter") addTodo();   // pressing Enter also adds it
});
function drawTodos() {
const todos = load("todos", []); 
const list = document.getElementById("todo-list"); 
list.innerHTML = ""; 
todos.forEach((todo, index) => {  
const li = document.createElement("li");  
li.className = todo.done ? "done" : "";  
li.innerHTML = `<input type="checkbox"><span></span><button>✕</button>`;  
li.querySelector("span").textContent = todo.text;
const box = li.querySelector("input");
box.checked = todo.done;
box.addEventListener("change", () => {  
todos[index].done = box.checked;  
save("todos", todos); 
drawTodos(); 
});  
li.querySelector("button").addEventListener("click", () => {    
todos.splice(index, 1);   
save("todos", todos);      
drawTodos();    
});    
list.appendChild(li);  
});
}
// --- Gratitude list ---
function addGrateful() { 
const input = document.getElementById("grateful-text");  
const text = input.value.trim();  
if (text === "") return;  
const all = load("gratitude", {});            // the whole gratitude diary  
const gratefuls = all[todayKey()] || [];      // today's page (or an empty list)  
if (gratefuls.length >= 10) return;           // already 10? stop here  
gratefuls.push({ text: text });  
all[todayKey()] = gratefuls;                  // put today's page back in the diary  
save("gratitude", all);  
input.value = "";  
drawGratefuls();
}
document.getElementById("add-grateful").addEventListener("click", addGrateful);
document.getElementById("grateful-text").addEventListener("keydown", e => { 
if (e.key === "Enter") addGrateful();   // pressing Enter also adds it
});
function drawGratefuls() {  
const all = load("gratitude", {}); 
const gratefuls = all[todayKey()] || []; 
const list = document.getElementById("grateful-list") 
list.innerHTML = ""; 
gratefuls.forEach((grateful, index) => {   
const li = document.createElement("li");    
li.innerHTML = `<span></span><button>✕</button>`;    
li.querySelector("span").textContent = grateful.text;    
li.querySelector("button").addEventListener("click", () => {      
gratefuls.splice(index, 1);      
all[todayKey()] = gratefuls;      
save("gratitude", all);      
drawGratefuls();    
});    
list.appendChild(li);  
});
}
// --- Diary ---
document.getElementById("save-entry").addEventListener("click", () => {
  const textBox = document.getElementById("journal-text");
  const text = textBox.value.trim();
  if (text === "") return;
  const entries = load("journal", []);
  entries.unshift({ date: new Date().toLocaleString(), text: text });
  save("journal", entries);
  textBox.value = "";
  drawJournal();
});

function drawJournal() {
  const entries = load("journal", []);
  const list = document.getElementById("journal-list");
  list.innerHTML = "";
  entries.forEach((entry, index) => {
    const div = document.createElement("div");
    div.className = "entry";
    div.innerHTML = `<small></small><p></p><button>Delete</button>`;
    div.querySelector("small").textContent = entry.date;
    div.querySelector("p").textContent = entry.text;
    div.querySelector("button").addEventListener("click", () => {
      entries.splice(index, 1);
      save("journal", entries);
      drawJournal();
    });
    list.appendChild(div);
  });
}

// =====================================================================
// 8. FEEL BETTER PAGE: the questionnaire
// =====================================================================
let chosenFeeling = null;

function makeChoice(containerId, onPick) {
  const buttons = document.querySelectorAll(`#${containerId} button`);
  buttons.forEach(btn => btn.addEventListener("click", () => {
    buttons.forEach(b => b.classList.remove("selected"));
    btn.classList.add("selected");
    onPick(btn);
  }));
}
makeChoice("feeling-chips", btn => chosenFeeling = btn.dataset.feeling);
makeChoice("topic-chips", () => {});   // saved for a future feature!

document.getElementById("show-quotes").addEventListener("click", () => {
  const button = document.getElementById("show-quotes");
  if (!chosenFeeling) {
    button.textContent = "Pick a feeling first 🙂";
    setTimeout(() => button.textContent = "Show my quotes", 1500);
    return;
  }
  const strength = Number(document.getElementById("strength").value);
  const favourites = load("favourites", []);

  let matches = shuffle(QUOTES.filter(q => feelingsOf(q).includes(chosenFeeling)));

  // A strong low feeling? Show YOUR favourites first.
  const veryLow = strength >= 4 && chosenFeeling !== "happy";
  const favs = matches.filter(q => favourites.includes(q.text));
  if (veryLow) {
    const others = matches.filter(q => !favourites.includes(q.text));
    matches = [...favs, ...others];
  }

  document.getElementById("results-title").textContent =
    veryLow && favs.length > 0 ? "Your favourites, and a few more 💛" : "For you, right now";
  document.getElementById("low-mood-note").classList.toggle("hidden", !(strength === 5 && chosenFeeling !== "happy"));
  document.getElementById("results").classList.remove("hidden");
  drawPins("results-board", matches.slice(0, 8));
  document.getElementById("results").scrollIntoView({ behavior: "smooth" });
});

// =====================================================================
// 9. ME PAGE: favourites and your own quotes
// =====================================================================
function drawFavourites() {
  const favourites = load("favourites", []);
  drawPins("favourites-board", QUOTES.filter(q => favourites.includes(q.text)),
    "No favourites yet. Tap 🤍 on a quote you love!");
}

// Feelings chips in the "Add your own quote" box (you can pick several)
document.querySelectorAll("#new-quote-feelings button").forEach(btn =>
  btn.addEventListener("click", () => btn.classList.toggle("selected")));

document.getElementById("add-quote").addEventListener("click", () => {
  const text = document.getElementById("new-quote-text").value.trim();
  const author = document.getElementById("new-quote-author").value.trim() || "Unknown";
  let feelings = [...document.querySelectorAll("#new-quote-feelings button.selected")].map(b => b.dataset.feeling);
  if (text === "") return;
  if (feelings.length === 0) feelings = ["happy"];

  const quote = { text: text, author: author, feelings: feelings };
  myQuotes.push(quote);
  save("myQuotes", myQuotes);
  QUOTES.push({ ...quote, mine: true });
  discoverOrder.unshift({ ...quote, mine: true });   // show it first on Discover
  if (!load("favourites", []).includes(text)) toggleFavourite(text);

  document.getElementById("new-quote-text").value = "";
  document.getElementById("new-quote-author").value = "";
  document.querySelectorAll("#new-quote-feelings button").forEach(b => b.classList.remove("selected"));
  drawFavourites();
});

// =====================================================================
// 10. COMPANIONS: your characters
// =====================================================================
// Put your drawings in the "images" folder with these exact names
// and they appear automatically. Until then an emoji stands in.
const COMPANIONS = [
  {
    id: "dog", name: "Milo the dog", emoji: "🐶",
    personality: "Cheerful and loyal. Always happy to see you.",
    images: { happy: "images/dog-happy.png", calm: "images/dog-calm.png", sad: "images/dog-sad.png" },
    says: { happy: "Yay! I love seeing you smile!", calm: "I'm right here with you.", sad: "Come here, let's sit together for a bit." },
  },
  {
    id: "character2", name: "Pip the penguin", emoji: "🐧",
    personality: "Energetic and encouraging. Always cheering you on!",
    images: { happy: "images/char2-happy.png", calm: "images/char2-calm.png", sad: "images/char2-sad.png" },
    says: { happy: "Wings up! You're doing amazing!", calm: "Ready when you are!", sad: "Let me give you a hug 💗" },
  },
  {
    id: "character3", name: "Nova the lioness", emoji: "🦁",
    personality: "Wise and comforting. Always glad to be here for you",
    images: { happy: "images/char3-happy.png", calm: "images/char3-calm.png", sad: "images/char3-sad.png" },
    says: { happy: "Joy looks good on you. Keep doing what makes you happy!", calm: "Be still. You are safe here.", sad: "Every storm passes." },
  },
];

function companionPicture(companion, pose) {
  const img = document.createElement("img");
  img.src = companion.images[pose];
  img.alt = companion.name;
  img.onerror = () => {
    const ph = document.createElement("div");
    ph.className = "placeholder";
    ph.textContent = companion.emoji;
    img.replaceWith(ph);
  };
  return img;
}

function currentCompanion() {
  const id = load("companion", "dog");
  return COMPANIONS.find(c => c.id === id) || COMPANIONS[0];
}

// The companion's pose follows today's emotions
function updateCompanion() {
  const t = todaysEmotions();
  const filledIn = t.happy + t.sad + t.calm + t.anxious > 0;
  let pose = "calm";
  if (t.happy >= 50 && t.happy >= t.sad && t.happy >= t.anxious) pose = "happy";
  else if (t.sad >= 50 || t.anxious >= 50) pose = "sad";
  const c = currentCompanion();
  const spot = document.getElementById("companion-pic");
  spot.innerHTML = "";
  spot.appendChild(companionPicture(c, pose));
  document.getElementById("companion-says").textContent =
    filledIn ? c.says[pose] : `Hi, I'm ${c.name}! How are you feeling today?`;
}

function drawCompanions() {
  const list = document.getElementById("companion-list");
  list.innerHTML = "";
  const chosen = currentCompanion().id;
  // Only show characters that are drawn. When a new one is ready,
  // delete its "ready: false" above and it will appear here.
  COMPANIONS.filter(c => c.ready !== false).forEach(c => {
    const btn = document.createElement("button");
    btn.className = "friend" + (c.id === chosen ? " selected" : "");
    btn.appendChild(companionPicture(c, "happy"));
    const info = document.createElement("div");
    info.innerHTML = `<strong></strong><br><span class="hint"></span>`;
    info.querySelector("strong").textContent = c.name;
    info.querySelector("span").textContent = c.personality;
    btn.appendChild(info);
    btn.addEventListener("click", () => { save("companion", c.id); drawCompanions(); });
    list.appendChild(btn);
  });
}

// =====================================================================
// 11. BREATHING EXERCISE (on the help page)
// =====================================================================
let breathingTimer = null;
function startBreathing() {
  if (breathingTimer) return;
  const circle = document.getElementById("breath-circle");
  let breathingIn = true;
  const step = () => {
    circle.classList.toggle("big", breathingIn);
    circle.textContent = breathingIn ? "Breathe in" : "Breathe out";
    breathingIn = !breathingIn;
  };
  step();
  breathingTimer = setInterval(step, 4000);
}

// =====================================================================
// 12. START THE APP
// =====================================================================
if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("service-worker.js");
}
showScreen("discover");
