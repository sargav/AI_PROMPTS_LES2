// מבחן התאמה למקצוע – הכל רץ בצד הלקוח (Client Side)
// השאלות, המקצועות והמשקלים נטענים מקובץ JSON בזמן ריצה.

const DATA_URL = "data/questions.json";

const state = {
  data: null,
  index: 0,        // השאלה הנוכחית
  answers: []      // true = כן, false = לא
};

const $ = (id) => document.getElementById(id);

function showScreen(name) {
  ["intro", "question", "result", "error"].forEach((s) => {
    $("screen-" + s).hidden = s !== name;
  });
}

async function loadData() {
  try {
    const res = await fetch(DATA_URL);
    if (!res.ok) throw new Error("HTTP " + res.status);
    state.data = await res.json();
    renderIntro();
    showScreen("intro");
  } catch (err) {
    console.error("Failed to load questions:", err);
    showScreen("error");
  }
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function renderIntro() {
  const { questions, example } = state.data;
  $("intro-count").textContent = questions.length;
  $("example-text").textContent = example.text;
  $("example-explanation").textContent = example.explanation;
}

function renderQuestion() {
  const { questions } = state.data;
  const q = questions[state.index];

  $("q-label").textContent = `Q.${pad(state.index + 1)} / ${pad(questions.length)}`;
  $("q-text").textContent = q.text;

  // פס התקדמות
  const progress = $("progress");
  progress.innerHTML = "";
  questions.forEach((_, i) => {
    const seg = document.createElement("span");
    if (i < state.index) seg.className = "done";
    else if (i === state.index) seg.className = "current";
    progress.appendChild(seg);
  });

  // סימון תשובה קודמת אם חזרו אחורה
  document.querySelectorAll(".tile").forEach((t) => {
    const prev = state.answers[state.index];
    const isYes = t.dataset.answer === "yes";
    t.classList.toggle("selected", prev !== undefined && prev === isYes);
  });

  $("btn-back").disabled = state.index === 0;
}

function answer(isYes) {
  state.answers[state.index] = isYes;
  if (state.index < state.data.questions.length - 1) {
    state.index++;
    renderQuestion();
  } else {
    renderResult();
    showScreen("result");
  }
}

// חישוב הניקוד: על כל "כן" מוסיפים את משקלי השאלה לכל מקצוע
function calculateScores() {
  const { professions, questions } = state.data;
  const scores = {};
  professions.forEach((p) => (scores[p.id] = 0));

  questions.forEach((q, i) => {
    if (state.answers[i] === true) {
      Object.entries(q.weights).forEach(([id, w]) => {
        if (id in scores) scores[id] += w;
      });
    }
  });
  return scores;
}

function renderResult() {
  const { professions } = state.data;
  const scores = calculateScores();
  const max = Math.max(...Object.values(scores));
  const main = $("result-main");
  const list = $("result-list");
  main.innerHTML = "";
  list.innerHTML = "";

  // מקרה: עני "לא" על הכל
  if (max === 0) {
    const box = document.createElement("div");
    box.className = "empty";
    box.innerHTML =
      "<h2>עוד לא מצאנו התאמה</h2>" +
      "<p>נראה שלא סימנת אף \"כן\". נסי לענות שוב בלי לחשוב יותר מדי – " +
      "<strong>גם \"קצת כן\" זה כן.</strong></p>";
    main.appendChild(box);
    $("btn-restart").textContent = "נסי שוב";
    return;
  }
  $("btn-restart").textContent = "למבחן מחדש";

  // מקרה תיקו: מציגים את כל המקצועות עם הניקוד הגבוה ביותר
  const winners = professions.filter((p) => scores[p.id] === max);
  const intro = document.createElement("p");
  intro.className = "result-intro";
  intro.textContent = winners.length > 1
    ? "יש תיקו! שני מקצועות (או יותר) מתאימים לך באותה מידה:"
    : "המקצוע שהכי מתאים לך:";
  main.appendChild(intro);

  winners.forEach((p) => {
    const box = document.createElement("div");
    box.className = "winner";
    const label = document.createElement("p");
    label.className = "mono-label";
    label.textContent = `SCORE ${max}`;
    const name = document.createElement("p");
    name.className = "winner__name";
    name.textContent = p.name;
    const desc = document.createElement("p");
    desc.className = "winner__desc";
    desc.textContent = p.description;
    box.append(label, name, desc);
    main.appendChild(box);
  });

  // טבלת ניקוד לכל המקצועות, מהגבוה לנמוך
  [...professions]
    .sort((a, b) => scores[b.id] - scores[a.id])
    .forEach((p) => {
      const li = document.createElement("li");
      if (scores[p.id] === max) li.className = "top";
      const name = document.createElement("span");
      name.textContent = p.name;
      const bar = document.createElement("span");
      bar.className = "bar";
      const fill = document.createElement("i");
      fill.style.width = `${Math.round((scores[p.id] / max) * 100)}%`;
      bar.appendChild(fill);
      const num = document.createElement("span");
      num.className = "score-num";
      num.textContent = scores[p.id];
      li.append(name, bar, num);
      list.appendChild(li);
    });
}

function restart() {
  state.index = 0;
  state.answers = [];
  renderQuestion();
  showScreen("question");
}

// אירועים
$("btn-start").addEventListener("click", restart);
$("btn-restart").addEventListener("click", restart);
$("btn-back").addEventListener("click", () => {
  if (state.index > 0) {
    state.index--;
    renderQuestion();
  }
});
document.querySelectorAll(".tile").forEach((t) =>
  t.addEventListener("click", () => answer(t.dataset.answer === "yes"))
);

loadData();
