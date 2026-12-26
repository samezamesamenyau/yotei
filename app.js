
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const KEY = "yotei-prototype-v1";

// 今日の日付を端末の現地時間で取得
const today = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

// 保存データの読み込み
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
};

let data = Object.assign({
  events: [],
  todos: [],
  diaries: {},
  shopping: [],
  meds: {},
  character: "",
  characterName: "うちのこ",
  background: ""
}, read());

const persist = () => {
  localStorage.setItem(KEY, JSON.stringify(data));
};

// HTML表示用の文字変換
const escapeHTML = s => String(s).replace(/[&<>"']/g, c => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
}[c]));

// 日付の表示
const fmtDate = d => {
  if (!d) return "";
  const x = new Date(d + "T00:00:00");
  const weekdays = ["にち", "げつ", "か", "すい", "もく", "きん", "ど"];
  return `${x.getMonth() + 1}がつ${x.getDate()}にち（${weekdays[x.getDay()]}ようび）`;
};

// 初期表示
$("#todayLabel").textContent = fmtDate(today());
$("#diaryDate").value = today();
$("#eventDate").value = today();
$("#medDate").value = today();


// ==============================
// ページ切り替え
// ==============================

function showPage(id) {
  $$(".page").forEach(p => {
    p.classList.toggle("active", p.id === id);
  });

  $$(".tab").forEach(b => {
    b.classList.toggle("active", b.dataset.page === id);
  });

  if (id === "shopping" || id === "meds") {
    $$(".tab").forEach(b => b.classList.remove("active"));
  }
}

$$(".tab").forEach(b => {
  b.addEventListener("click", () => showPage(b.dataset.page));
});

$$("[data-quick]").forEach(b => {
  b.addEventListener("click", () => showPage(b.dataset.quick));
});

$("#settingsBtn").addEventListener("click", () => {
  $("#settingsDialog").showModal();
});


// ==============================
// よてい
// ==============================

function renderEvents() {
  const list = $("#eventList");
  const day = today();

  const events = data.events
    .filter(e => e.date === day)
    .sort((a, b) => (a.time || "").localeCompare(b.time || ""));

  list.innerHTML = events.length
    ? events.map(e => `
      <div class="event-row">
        <div class="event-time">${escapeHTML(e.time || "いちにち中")}</div>
        <div>
          <div class="event-name">${escapeHTML(e.title)}</div>
          ${e.memo ? `<div class="event-memo">${escapeHTML(e.memo)}</div>` : ""}
        </div>
        <div class="event-actions">
          <button data-edit="${e.id}">へんしゅう</button>
          <button data-delete="${e.id}">けす</button>
        </div>
      </div>
    `).join("")
    : '<div class="empty">きょうはまだまっさらだよ ♡</div>';

  list.querySelectorAll("[data-delete]").forEach(b => {
    b.onclick = () => {
      data.events = data.events.filter(e => e.id !== b.dataset.delete);
      persist();
      renderEvents();
    };
  });

  list.querySelectorAll("[data-edit]").forEach(b => {
    b.onclick = () => editEvent(b.dataset.edit);
  });
}

const eventDialog = $("#eventDialog");

$("#addEventBtn").onclick = () => {
  $("#eventForm").dataset.edit = "";
  $("#eventTitle").value = "";
  $("#eventDate").value = today();
  $("#eventTime").value = "";
  $("#eventMemo").value = "";
  eventDialog.showModal();
};

function editEvent(id) {
  const e = data.events.find(x => x.id === id);
  if (!e) return;

  $("#eventForm").dataset.edit = id;
  $("#eventTitle").value = e.title;
  $("#eventDate").value = e.date;
  $("#eventTime").value = e.time || "";
  $("#eventMemo").value = e.memo || "";

  eventDialog.showModal();
}

$("#eventForm").addEventListener("submit", e => {
  if (e.submitter?.value === "cancel") return;

  e.preventDefault();

  const id = $("#eventForm").dataset.edit;

  const item = {
    id: id || crypto.randomUUID(),
    title: $("#eventTitle").value.trim(),
    date: $("#eventDate").value,
    time: $("#eventTime").value,
    memo: $("#eventMemo").value.trim()
  };

  if (!item.title || !item.date) return;

  if (id) {
    data.events = data.events.map(x => x.id === id ? item : x);
  } else {
    data.events.push(item);
  }

  persist();
  eventDialog.close();
  renderEvents();
});


// ==============================
// やること
// ==============================

function renderTodos() {
  const ul = $("#todoList");

  ul.innerHTML = data.todos.length
    ? data.todos.map(t => `
      <li>
        <input type="checkbox" data-check="${t.id}" ${t.done ? "checked" : ""}>
        <span class="${t.done ? "checked" : ""}">${escapeHTML(t.text)}</span>
        <button class="delete-item" data-todo-delete="${t.id}">×</button>
      </li>
    `).join("")
    : '<li class="empty">やることはまだないよ ♡</li>';

  ul.querySelectorAll("[data-check]").forEach(x => {
    x.onchange = () => {
      const t = data.todos.find(t => t.id === x.dataset.check);
      if (t) t.done = x.checked;
      persist();
      renderTodos();
    };
  });

  ul.querySelectorAll("[data-todo-delete]").forEach(x => {
    x.onclick = () => {
      data.todos = data.todos.filter(t => t.id !== x.dataset.todoDelete);
      persist();
      renderTodos();
    };
  });
}

$("#todoForm").onsubmit = e => {
  e.preventDefault();

  const v = $("#todoInput").value.trim();
  if (!v) return;

  data.todos.push({
    id: crypto.randomUUID(),
    text: v,
    done: false
  });

  $("#todoInput").value = "";
  persist();
  renderTodos();
};


// ==============================
// おかいもの
// ==============================

function renderShopping() {
  const ul = $("#shoppingList");

  ul.innerHTML = data.shopping.length
    ? data.shopping.map(t => `
      <li>
        <input type="checkbox" data-shop-check="${t.id}" ${t.done ? "checked" : ""}>
        <span class="${t.done ? "checked" : ""}">${escapeHTML(t.text)}</span>
        <button class="delete-item" data-shop-del="${t.id}">×</button>
      </li>
    `).join("")
    : '<li class="empty">おかいものを かきかきしてね ♡</li>';

  ul.querySelectorAll("[data-shop-check]").forEach(x => {
    x.onchange = () => {
      const t = data.shopping.find(t => t.id === x.dataset.shopCheck);
      if (t) t.done = x.checked;
      persist();
      renderShopping();
    };
  });

  ul.querySelectorAll("[data-shop-del]").forEach(x => {
    x.onclick = () => {
      data.shopping = data.shopping.filter(t => t.id !== x.dataset.shopDel);
      persist();
      renderShopping();
    };
  });
}

$("#shoppingForm").onsubmit = e => {
  e.preventDefault();

  const v = $("#shoppingInput").value.trim();
  if (!v) return;

  data.shopping.push({
    id: crypto.randomUUID(),
    text: v,
    done: false
  });

  $("#shoppingInput").value = "";
  persist();
  renderShopping();
};


// ==============================
// おくすり
// ==============================

function renderMeds() {
  const date = $("#medDate").value;
  const items = data.meds[date] || [];
  const ul = $("#medList");

  ul.innerHTML = items.length
    ? items.map(m => `
      <li>
        <input type="checkbox" data-med="${m.id}" ${m.done ? "checked" : ""}>
        <span class="${m.done ? "checked" : ""}">${escapeHTML(m.name)}</span>
        <button class="delete-item" data-med-del="${m.id}">×</button>
      </li>
    `).join("")
    : '<li class="empty">きょうの記録はまだないよ ♡</li>';

  ul.querySelectorAll("[data-med]").forEach(x => {
    x.onchange = () => {
      const m = items.find(m => m.id === x.dataset.med);
      if (m) m.done = x.checked;

      data.meds[date] = items;
      persist();
      renderMeds();
    };
  });

  ul.querySelectorAll("[data-med-del]").forEach(x => {
    x.onclick = () => {
      data.meds[date] = items.filter(m => m.id !== x.dataset.med);
      persist();
      renderMeds();
    };
  });
}

$("#medDate").onchange = renderMeds;

$("#medForm").onsubmit = e => {
  e.preventDefault();

  const date = $("#medDate").value;
  const name = $("#medName").value.trim();

  if (!name) return;

  data.meds[date] = data.meds[date] || [];

  data.meds[date].push({
    id: crypto.randomUUID(),
    name,
    done: false
  });

  $("#medName").value = "";
  persist();
  renderMeds();
};


// ==============================
// にっき
// ==============================

function renderDiaryHistory() {
  const box = $("#diaryHistory");

  const entries = Object.entries(data.diaries)
    .sort((a, b) => b[0].localeCompare(a[0]));

  box.innerHTML = entries.length
    ? entries.map(([d, v]) => `
      <div class="history-item">
        <b>${fmtDate(d)}　${escapeHTML(v.title || "なまえのない にっき")}</b>
        <p>${escapeHTML(v.text || "")}</p>
      </div>
    `).join("")
    : '<div class="empty">にっきは まだないよ ♡</div>';
}

function loadDiary() {
  const d = $("#diaryDate").value;
  const v = data.diaries[d] || { title: "", text: "" };

  $("#diaryTitle").value = v.title;
  $("#diaryText").value = v.text;
}

$("#diaryDate").onchange = loadDiary;

$("#saveDiary").onclick = () => {
  const d = $("#diaryDate").value;

  data.diaries[d] = {
    title: $("#diaryTitle").value.trim(),
    text: $("#diaryText").value
  };

  persist();

  $("#diaryStatus").textContent = "たいせつに ほぞんしたよ ♡";

  renderDiaryHistory();
};


// ==============================
// うちのこ の一日
// ==============================


function updateActivity() {
  const routine = {
    wake: "07:00",
    lunch: "12:00",
    rest: "14:00",
    dinner: "19:00",
    sleep: "22:00",
    ...(data.routine || {})
  };

  const toMinutes = value => {
    const [h, m] = value.split(":").map(Number);
    return h * 60 + m;
  };

  const now = new Date();
  const current = now.getHours() * 60 + now.getMinutes();

  const isBetween = (start, end) => {
    const s = toMinutes(routine[start]);
    const e = toMinutes(routine[end]);

    return s < e
      ? current >= s && current < e
      : current >= s || current < e;
  };

  let label, time, pose;

  if (isBetween("wake", "lunch")) {
    label = "あさの おしたく中 ♡";
    time = "おひさまが のぼってきたよ";
    pose = "awake";
  } else if (isBetween("lunch", "rest")) {
    label = "おひるごはんの時間 ♡";
    time = "おなかが すいちゃった";
    pose = "eating";
  } else if (isBetween("rest", "dinner")) {
    label = "ひとやすみ中 ♡";
    time = "ごごの のんびり時間";
    pose = "resting";
  } else if (isBetween("dinner", "sleep")) {
    label = "よるごはんの時間 ♡";
    time = "もぐもぐ おいしいね";
    pose = "eating";
  } else {
    label = "すやすや ねんね中……";
    time = "おやすみ、いいゆめを ♡";
    pose = "sleeping";
  }

  $("#activityLabel").textContent = label;
  $("#activityTime").textContent = time;

  const src = data.poses?.[pose] || data.poses?.awake || data.character;

  if (src) {
    $("#characterImage").src = src;
    $("#characterImage").hidden = false;
    $("#characterPlaceholder").hidden = true;
  } else {
    $("#characterImage").hidden = true;
    $("#characterPlaceholder").hidden = false;
  }
}



// ==============================
// おしゃしん
// ==============================

function renderCameos() {
  const targets = [
    $("#scheduleCameo"),
    $(".diary-cameo")
  ];

  const src = data.poses?.awake || data.character;
  targets.forEach(box => {
    if (!box) return;

    let img = box.querySelector(".cameo-character");

    if (!src) {
      img?.remove();
      return;
    }

    if (!img) {
      img = document.createElement("img");
      img.className = "cameo-character";
      img.alt = "うちのこ";
      box.prepend(img);
    }

    img.src = src;
    img.style.width = "65px";
    img.style.height = "75px";
    img.style.objectFit = "contain";
    img.style.flexShrink = "0";
  });
}

function loadImages() {
  const img = $("#characterImage");
  const src = data.poses?.awake || data.character;

  if (src) {
    img.src = src;
    img.hidden = false;
    $("#characterPlaceholder").hidden = true;
  } else {
    img.hidden = true;
    $("#characterPlaceholder").hidden = false;
  }

  if (data.background) {
    document.body.style.backgroundImage = `url("${data.background}")`;
    document.body.classList.add("custom-bg");
  }

  renderCameos();
}

$$("[data-pose]").forEach(input => {
  input.onchange = e => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      data.poses = data.poses || {};
      data.poses[input.dataset.pose] = reader.result;

      if (input.dataset.pose === "awake") {
        data.character = reader.result;
      }

      persist();
      loadImages();
      updateActivity();
    };

    reader.readAsDataURL(file);
  };
});

$("#removeCharacter").onclick = () => {
  data.character = "";
  data.poses = {
    awake: "",
    eating: "",
    resting: "",
    sleeping: ""
  };

  persist();
  loadImages();
  updateActivity();

  $$("[data-pose]").forEach(input => {
    input.value = "";
  });
};
 = () => {
  data.character = "";
  persist();

  $("#characterImage").hidden = true;
  $("#characterImage").removeAttribute("src");
  $("#characterPlaceholder").hidden = false;
};

$("#backgroundUpload").onchange = e => {
  const f = e.target.files[0];
  if (!f) return;

  const r = new FileReader();

  r.onload = () => {
    data.background = r.result;
    persist();
    loadImages();
  };

  r.readAsDataURL(f);
};

$("#resetBackground").onclick = () => {
  data.background = "";
  persist();

  document.body.style.backgroundImage = "";
  document.body.classList.remove("custom-bg");
};


// ==============================
// バックアップ
// ==============================

$("#exportData").onclick = () => {
  const blob = new Blob(
    [JSON.stringify(data, null, 2)],
    { type: "application/json" }
  );

  const a = document.createElement("a");

  a.href = URL.createObjectURL(blob);
  a.download = "yotei-backup.json";
  a.click();

  URL.revokeObjectURL(a.href);
};


// ==============================
// アプリ起動
// ==============================

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

renderEvents();
renderTodos();
renderShopping();
renderMeds();
renderDiaryHistory();
loadDiary();
loadImages();
updateActivity();

setInterval(updateActivity, 60000);

function renderCameos() {
  const targets = [
    $("#scheduleCameo"),
    $(".diary-cameo")
  ];

  targets.forEach(box => {
    if (!box) return;

    let img = box.querySelector(".cameo-character");

    if (!data.character) {
      img?.remove();
      return;
    }

    if (!img) {
      img = document.createElement("img");
      img.className = "cameo-character";
      img.alt = "うちのこ";
      box.prepend(img);
    }

    img.src = data.character;
    img.style.width = "65px";
    img.style.height = "75px";
    img.style.objectFit = "contain";
    img.style.flexShrink = "0";
  });
}
renderCameos();
// キャラクターの名前
const nameInput = $("#characterNameInput");
const nameStatus = $("#characterNameStatus");

nameInput.value = data.characterName || "うちのこ";

$("#saveCharacterName").onclick = () => {
  const name = nameInput.value.trim();

  if (!name) {
    nameStatus.textContent = "おなまえを入力してね ♡";
    return;
  }

  data.characterName = name;
  persist();

  nameStatus.textContent = `${name}ちゃん、よろしくね ♡`;
  renderCharacterName();
};

function renderCharacterName() {
  const name = data.characterName || "うちのこ";
const description = document.querySelector("#scheduleCameo p");
if (description) {
  description.textContent = `${name}も、きょうをのんびり過ごしているみたい ♡`;
}

const diaryCameo = document.querySelector(".diary-cameo b");
if (diaryCameo) {
  diaryCameo.textContent = `${name}と過ごす しずかな午後`;
}

const diaryDescription = document.querySelector(".diary-cameo p");
if (diaryDescription) {
  diaryDescription.textContent = `${name}も、にっき帳のそばでひと休み。`;
}
  const title = $("#characterPageTitle");
if (title) title.textContent = name;
  const placeholder = $("#characterPlaceholder");
  const cameoNames = document.querySelectorAll(".cameo b");

  if (placeholder) {
    const label = placeholder.querySelector("b");
    if (label) label.textContent = name;
  }

  cameoNames.forEach(el => {
    if (el.textContent.includes("ここにいたの？")) {
      el.textContent = `${name}がここにいたよ ♡`;
    }
  });
}

renderCharacterName();

const routineDefaults = {
  wake: "07:00",
  lunch: "12:00",
  rest: "14:00",
  dinner: "19:00",
  sleep: "22:00"
};

data.routine = { ...routineDefaults, ...(data.routine || {}) };

function renderRoutine() {
  const labels = {
    wake: "☀ おめざめ・おしたく",
    lunch: "♡ おひるごはん",
    rest: "✿ ひとやすみ",
    dinner: "♡ よるごはん",
    sleep: "☾ すやすや ねんね"
  };

  $("#routineTimeline").innerHTML = Object.keys(labels).map(key => `
    <div>
      <time>${data.routine[key]}</time>
      <span>${labels[key]}</span>
    </div>
  `).join("");

  $("#wakeTime").value = data.routine.wake;
  $("#lunchTime").value = data.routine.lunch;
  $("#restTime").value = data.routine.rest;
  $("#dinnerTime").value = data.routine.dinner;
  $("#sleepTime").value = data.routine.sleep;
}

$("#saveRoutine").onclick = () => {
  data.routine = {
    wake: $("#wakeTime").value,
    lunch: $("#lunchTime").value,
    rest: $("#restTime").value,
    dinner: $("#dinnerTime").value,
    sleep: $("#sleepTime").value
  };
  persist();
  renderRoutine();
};


// うちのこの生活時間 ♡
const routineDefaults = {
  wake: "07:00",
  lunch: "12:00",
  rest: "14:00",
  dinner: "19:00",
  sleep: "22:00"
};

data.routine = {
  ...routineDefaults,
  ...(data.routine || {})
};

function renderRoutine() {
  const labels = {
    wake: "☀ おめざめ・おしたく",
    lunch: "♡ おひるごはん",
    rest: "✿ ひとやすみ",
    dinner: "♡ よるごはん",
    sleep: "☾ すやすや ねんね"
  };

  $("#routineTimeline").innerHTML = Object.keys(labels).map(key => `
    <div>
      <time>${data.routine[key]}</time>
      <span>${labels[key]}</span>
    </div>
  `).join("");

  $("#wakeTime").value = data.routine.wake;
  $("#lunchTime").value = data.routine.lunch;
  $("#restTime").value = data.routine.rest;
  $("#dinnerTime").value = data.routine.dinner;
  $("#sleepTime").value = data.routine.sleep;
}

$("#saveRoutine").onclick = () => {
  data.routine = {
    wake: $("#wakeTime").value,
    lunch: $("#lunchTime").value,
    rest: $("#restTime").value,
    dinner: $("#dinnerTime").value,
    sleep: $("#sleepTime").value
  };

  persist();
  renderRoutine();
};

renderRoutine();
