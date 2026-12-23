// الإعدادات: يمكنك تغييرها من هنا
const SHEET_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSnnlImrOzKgNA1Zby1NUycXSgOyGLUf-b_AfxPdiw1gGaHa8vX8ax2hXQWecnFknk_zFU0qEOH8Sk2/pub?gid=0&single=true&output=csv";
const WHATSAPP = "212777497771";
const CURRENCY = "درهم";

let games = [];
const $ = (id) => document.getElementById(id);

// قراءة CSV مع مراعاة الفواصل داخل علامات الاقتباس
function parseCSV(text) {
  const rows = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const row = rows[rows.length - 1];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') { row[row.length - 1] += '"'; i++; }
      else quoted = !quoted;
    } else if (c === "," && !quoted) row.push("");
    else if (c === "\n" && !quoted) rows.push([""]);
    else if (c !== "\r") row[row.length - 1] += c;
  }
  const headers = rows.shift().map((h) => h.trim().toLowerCase());
  return rows.map((r) =>
    Object.fromEntries(headers.map((h, i) => [h, (r[i] || "").trim()]))
  );
}

// اسم ملف فقط => من مجلد images ، ورابط كامل => يستعمل كما هو
function imageURL(value) {
  if (/^https?:\/\//i.test(value)) return value;
  return "images/" + encodeURIComponent(value);
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function card(game) {
  const sold = game.status.toLowerCase() === "out";
  const box = el("article", sold ? "card sold" : "card");

  const cover = el("div", "cover", game.image ? "" : "لا توجد صورة");
  if (game.image) {
    const img = el("img");
    img.src = imageURL(game.image);
    img.alt = game.name;
    img.loading = "lazy";
    img.onerror = () => { cover.textContent = "لا توجد صورة"; };
    cover.append(img);
  }

  const condition = { new: "جديد", used: "مستعمل" }[game.condition.toLowerCase()] || game.condition;
  const info = el("div", "info");
  info.append(
    el("h2", "", game.name),
    el("span", "cond", condition),
    el("span", "price", game.price ? `${game.price} ${CURRENCY}` : "")
  );

  const button = el("a", "btn", sold ? "غير متوفر" : "اطلب عبر واتساب");
  if (!sold) {
    const msg = `السلام عليكم، أريد لعبة ${game.name} بثمن ${game.price} ${CURRENCY}`;
    button.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
    button.target = "_blank";
    button.rel = "noopener";
  }
  info.append(button);
  box.append(cover, info);
  return box;
}

function render() {
  const query = $("search").value.trim().toLowerCase();
  const condition = $("condition").value;
  const onlyAvailable = $("status").value === "available";

  const list = games.filter((g) =>
    g.name.toLowerCase().includes(query) &&
    (!condition || g.condition.toLowerCase() === condition) &&
    (!onlyAvailable || g.status.toLowerCase() !== "out")
  );

  $("games").replaceChildren(...list.map(card));
  $("message").textContent = list.length ? "" : "لا توجد ألعاب مطابقة";
}

async function load() {
  try {
    const response = await fetch(SHEET_URL, { cache: "no-store" });
    if (!response.ok) throw new Error(response.status);
    games = parseCSV(await response.text())
      .filter((g) => g.name)
      .map((g) => ({ image: "", price: "", condition: "", status: "", ...g }));
    ["search", "condition", "status"].forEach((id) => $(id).addEventListener("input", render));
    render();
  } catch (error) {
    console.error(error);
    $("message").textContent = "تعذر تحميل الألعاب. حدّث الصفحة بعد قليل.";
  }
}

load();
