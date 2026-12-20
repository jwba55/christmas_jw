"use strict";

const byId = id => document.getElementById(id);
const guide = byId("guide");
const openLetter = byId("open");
const deliveryNote = byId("delivery-note");
let arrivalText = deliveryNote.textContent;
const board = createBoard(deliver);
let letterText;
let request;
let greetingTimer;

const giftHeaders = () => ({ "X-Gift-Key": location.hash.slice(1) });
async function personalize() {
  let recipient = window.localRecipient;
  if (location.protocol !== "file:") {
    const response = await fetch("api/recipient", { headers: giftHeaders(), cache: "no-store" });
    if (!response.ok) return;
    recipient = await response.json();
  }
  if (!recipient) return;
  const { name, nickname, birthday, type } = recipient;
  byId("dedication").textContent = nickname + "를 위한 크리스마스 카드";
  byId("story").textContent = "눈 마을에 " + nickname + "의 편지가 도착했어.";
  byId("recipient").textContent = "To. " + name + " 누나";
  arrivalText = type + " " + nickname + " 앞으로";
  document.querySelectorAll("#stamps li").forEach((el, i) => { el.textContent = type[i]; });
  keepsakes.find(item => item.id === "cake").note = birthday + ", 여름에 태어난 오늘의 주인공!";
}
personalize().catch(() => { /* The game can still run with the default dedication. */ });

function show(screen) {
  document.querySelectorAll(".screen").forEach(section => {
    section.hidden = section.id !== screen;
  });
  window.scrollTo(0, 0);
  if (screen !== "home") byId(screen).querySelector("h2").focus({ preventScroll: true });
}

function startGame() {
  byId("greeting").hidden = true;
  board.reset();
  music.play("start");
  show("game");
}

function deliver() {
  music.play("win");
  deliveryNote.textContent = arrivalText;
  openLetter.textContent = "편지 열기";
  show("delivery");
  openLetter.focus({ preventScroll: true });
}

function renderLetter(text) {
  const paragraphs = text.trim().split(/\r?\n+/).map((line, i, lines) => {
    const p = document.createElement("p");
    if (i && !/[.!?~ㅎㅋ]$/.test(lines[i - 1])) p.className = "continuation";
    p.textContent = line;
    return p;
  });
  byId("prose").replaceChildren(...paragraphs);
  byId("reread").hidden = false;
  music.play("letter");
  show("letter");
  document.querySelector(".paper-scroll").scrollTop = 0;
}

async function readLetter() {
  if (letterText) return renderLetter(letterText);
  const controller = new AbortController();
  request = controller;
  openLetter.disabled = true;
  openLetter.textContent = "가져오는 중…";
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    // A local preview can load a separate, private script without using a server.
    if (location.protocol === "file:" && window.localPreviewLetter) {
      letterText = window.localPreviewLetter;
    } else {
      const response = await fetch("api/letter", {
        headers: giftHeaders(),
        signal: controller.signal,
        cache: "no-store"
      });
      if (response.status === 403) {
        deliveryNote.textContent = "초대 링크가 필요해. 받은 주소의 # 뒤까지 모두 열어 줘!";
        return;
      }
      if (!response.ok || !response.headers.get("content-type")?.startsWith("text/plain")) {
        throw new Error("Letter unavailable");
      }
      letterText = await response.text();
    }
    renderLetter(letterText);
  } catch {
    deliveryNote.textContent = "편지를 가져오지 못했어. 잠시 후 다시 시도해 줘.";
  } finally {
    clearTimeout(timeout);
    request = null;
    openLetter.disabled = false;
    openLetter.textContent = "다시 시도";
  }
}

byId("start").addEventListener("click", startGame);
byId("shuffle").addEventListener("click", () => {
  board.reset();
  music.play("start");
  byId("deck").firstElementChild.focus();
});
openLetter.addEventListener("click", readLetter);
byId("reread").addEventListener("click", readLetter);
document.querySelectorAll(".go-home").forEach(button => button.addEventListener("click", () => {
  board.cancel();
  request?.abort();
  show("home");
  byId("start").focus({ preventScroll: true });
}));

byId("save").addEventListener("click", () => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\uFEFF", letterText], { type: "text/plain;charset=utf-8" }));
  link.download = "크리스마스 편지.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
});

const greetings = ["누나, 편지 왔다냥!", "깨찰빵 냄새가 난다냥…", "이번 판도 같이 할 거지?", "메리 크리스마스!"];
let meows = 0;
byId("cat").addEventListener("click", () => {
  music.play("pair");
  const bubble = byId("greeting");
  bubble.textContent = greetings[meows++ % greetings.length];
  bubble.hidden = false;
  clearTimeout(greetingTimer);
  greetingTimer = setTimeout(() => { bubble.hidden = true; }, 2200);
});

byId("help").addEventListener("click", () => guide.showModal());
byId("close-guide").addEventListener("click", () => guide.close());
byId("okay").addEventListener("click", () => guide.close());
guide.addEventListener("click", event => {
  const box = guide.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) guide.close();
});
document.addEventListener("keydown", event => {
  if (event.key !== "Enter" || event.repeat || guide.open || event.target !== document.body) return;
  if (!byId("home").hidden) startGame();
});
