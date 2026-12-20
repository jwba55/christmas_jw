"use strict";

const keepsakes = [
  { id: "pad", name: "게임패드", note: "티격태격해도 역시 같은 팀이 좋지!" },
  { id: "salmon", name: "연어회", note: "누나 몫은 제일 두툼한 연어회로!" },
  { id: "cake", name: "생일 케이크", note: "누나를 위한 특별한 케이크야!" },
  { id: "bun", name: "깨찰빵", note: "겉은 바삭, 속은 쫀득! 누나가 좋아하는 깨찰빵." }
];

function createBoard(onComplete) {
  const deck = document.querySelector("#deck");
  const stamps = document.querySelectorAll("#stamps li");
  const message = document.querySelector("#message");
  const score = document.querySelector("#score");
  let pending;
  let first;
  let locked;
  let pairs;

  function updateProgress() {
    score.textContent = pairs + " / " + keepsakes.length + " 쌍";
    stamps.forEach((stamp, i) => stamp.classList.toggle("lit", i < pairs));
  }

  function card(item, index) {
    const button = document.createElement("button");
    button.className = "tile";
    const back = document.createElement("span");
    back.className = "back";
    const front = document.createElement("span");
    front.className = "front";
    const image = new Image();
    image.alt = "";
    image.src = "img/" + item.id + ".svg";
    front.append(image);
    button.append(back, front);
    const label = (index + 1) + "번 카드, ";
    const tile = {
      item,
      show(state) {
        button.classList.toggle("flipped", state !== "down");
        button.classList.toggle("found", state === "found");
        button.setAttribute("aria-label", label + (state === "down" ? "뒷면" : item.name)
          + (state === "found" ? ", 짝 맞춤" : ""));
        if (state === "down") button.removeAttribute("aria-disabled");
        else button.setAttribute("aria-disabled", "true");
      }
    };
    tile.show("down");
    button.addEventListener("click", () => {
      if (!locked && !button.hasAttribute("aria-disabled")) select(tile);
    });
    return button;
  }

  function select(tile) {
    tile.show("up");
    if (!first) {
      first = tile;
      music.play("flip");
      message.textContent = tile.item.name + "! 같은 그림은 어디 있을까?";
      return;
    }

    const other = first;
    first = null;
    if (other.item !== tile.item) {
      music.play("miss");
      message.textContent = "아깝다! 둘의 자리를 기억해 둬.";
      locked = true;
      pending = setTimeout(() => {
        other.show("down");
        tile.show("down");
        locked = false;
      }, 980);
      return;
    }

    for (const match of [other, tile]) match.show("found");
    pairs++;
    updateProgress();
    music.play("pair");
    message.textContent = tile.item.note;
    if (pairs === keepsakes.length) {
      locked = true;
      pending = setTimeout(onComplete, 1650);
    }
  }

  function reset() {
    clearTimeout(pending);
    locked = false;
    first = null;
    pairs = 0;
    message.textContent = "먼저 카드 한 장을 골라 봐!";
    updateProgress();
    const items = [...keepsakes, ...keepsakes];
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    deck.replaceChildren(...items.map(card));
  }

  deck.addEventListener("keydown", event => {
    const index = [...deck.children].indexOf(event.target);
    const cols = getComputedStyle(deck).gridTemplateColumns.split(" ").length;
    const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[event.key];
    if (move) {
      event.preventDefault();
      deck.children[index + move]?.focus();
    }
  });
  return { reset, cancel: () => clearTimeout(pending) };
}
