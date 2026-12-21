"use strict";

// Paint the live letter at print resolution without moving the reader's scroll position.
(() => {
  const save = document.getElementById("save");
  const paper = document.querySelector(".paper");
  const bounds = el => el.getBoundingClientRect();

  async function artwork(src) {
    const image = new Image();
    // file:// previews have an opaque origin. Their build supplies canvas-safe copies.
    const name = src.split("/").pop();
    image.src = window.previewArt?.[name] || src;
    await image.decode();
    return image;
  }

  function font(ctx, element) {
    const style = getComputedStyle(element);
    ctx.font = style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
    ctx.letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
    ctx.fillStyle = style.color;
    ctx.textBaseline = "middle";
  }

  // Reuse the browser's line breaks, including Korean word wrapping and punctuation.
  function drawParagraph(ctx, paragraph) {
    const node = paragraph.firstChild;
    const range = document.createRange();
    const box = bounds(paragraph);
    font(ctx, paragraph);
    let top, line = "", offset = 0;
    const draw = () => ctx.fillText(line, box.left, top, box.width);
    for (const char of node.data) {
      range.setStart(node, offset);
      offset += char.length;
      range.setEnd(node, offset);
      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && char === " ") continue;
      const mid = rect.top + rect.height / 2;
      if (line && Math.abs(mid - top) > rect.height / 2) {
        draw();
        line = "";
      }
      if (!line) top = mid;
      line += char;
    }
    if (line) draw();
  }

  function drawBackground(ctx, width, height, village, mail) {
    const sky = "#030942";
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    const imageHeight = Math.min(height, width * village.naturalHeight / village.naturalWidth);
    const y = height - imageHeight;
    ctx.drawImage(village, 0, y, width, imageHeight);
    const fade = ctx.createLinearGradient(0, y, 0, y + imageHeight * .14);
    fade.addColorStop(0, sky);
    fade.addColorStop(1, "transparent");
    ctx.fillStyle = fade;
    ctx.fillRect(0, y, width, imageHeight * .14);
    ctx.fillStyle = "rgba(2,8,39,.55)";
    ctx.fillRect(0, 0, width, height);
    const snow = document.getElementById("snow");
    for (let dy = 0; snow.height && dy < height; dy += snow.height) {
      ctx.drawImage(snow, 0, dy, width, snow.height);
    }

    const brand = document.querySelector(".brand");
    const icon = bounds(brand.querySelector("img"));
    const x = Math.round(width * .036);
    ctx.drawImage(mail, x, icon.top, icon.width, icon.height);
    font(ctx, brand);
    ctx.fillText(brand.textContent.trim(), x + icon.width + parseFloat(getComputedStyle(brand).gap),
      icon.top + icon.height / 2);
  }

  function drawPaper(ctx, x, y, width, height) {
    const style = getComputedStyle(paper);
    const edge = parseFloat(style.borderTopWidth);
    ctx.fillStyle = "#10102e88";
    ctx.fillRect(x, y + 8, width, height);
    ctx.fillStyle = style.borderColor;
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = style.backgroundColor;
    ctx.fillRect(x + edge, y + edge, width - edge * 2, height - edge * 2);
    ctx.fillStyle = "#edc89c";
    ctx.fillRect(x + edge, y + height - edge - 5, width - edge * 2, 5);

    ctx.save();
    ctx.translate(x + edge, y + edge);
    ctx.beginPath();
    ctx.rect(0, 0, width - edge * 2, 10);
    ctx.clip();
    ctx.rotate(Math.PI / 4);
    for (let start = 0; start < width; start += 60) {
      ctx.fillStyle = "#d83b47";
      ctx.fillRect(start, -width, 15, width + 20);
      ctx.fillStyle = "#18816a";
      ctx.fillRect(start + 30, -width, 15, width + 20);
    }
    ctx.restore();
  }

  function drawHeader(ctx, cat) {
    const title = document.getElementById("recipient");
    const heading = document.querySelector(".letter-head");
    const head = bounds(heading);
    font(ctx, title);
    ctx.fillText(title.textContent, bounds(title).left, bounds(title).top + bounds(title).height / 2);
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = getComputedStyle(heading).borderBottomColor;
    ctx.beginPath();
    ctx.moveTo(head.left, head.bottom - 1);
    ctx.lineTo(head.right, head.bottom - 1);
    ctx.stroke();

    const stamp = document.querySelector(".stamp");
    const style = getComputedStyle(stamp);
    const rect = bounds(stamp);
    const w = stamp.offsetWidth, h = stamp.offsetHeight;
    ctx.translate(rect.left + rect.width / 2, rect.top + rect.height / 2);
    ctx.rotate(7 * Math.PI / 180);
    ctx.fillStyle = style.backgroundColor;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = style.borderColor;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2);
    const picture = stamp.querySelector("img");
    ctx.drawImage(cat, -picture.offsetWidth / 2, -h / 2 + 8, picture.offsetWidth, picture.offsetHeight);
    font(ctx, stamp);
    ctx.textAlign = "center";
    ctx.fillText(stamp.textContent.trim(), 0, h / 2 - 5 - parseFloat(style.lineHeight) / 2);
    ctx.restore();
  }

  async function makePostcard() {
    const background = getComputedStyle(document.querySelector(".village")).backgroundImage;
    const [village, mail, cat, heart] = await Promise.all([
      artwork(background.replace(/^url\(["']?|["']?\)$/g, "")),
      artwork(document.querySelector(".brand img").src),
      artwork(document.querySelector(".stamp img").src),
      artwork(document.querySelector(".seal").src),
      document.fonts.ready
    ]);
    const frame = bounds(paper);
    const head = bounds(document.querySelector(".letter-head"));
    const seal = bounds(document.querySelector(".seal"));
    // Leave a little of the village visible around the paper on narrow phones.
    const width = Math.round(Math.max(frame.width * 1.16, Math.min(innerWidth, frame.width * 1.8)));
    const margin = (width - frame.width) / 2;
    const y = Math.round(bounds(document.querySelector(".hud")).bottom + 24);
    const style = getComputedStyle(paper);
    const inset = parseFloat(style.borderTopWidth) + parseFloat(style.paddingTop)
      + parseFloat(getComputedStyle(document.querySelector(".paper-scroll")).paddingTop);
    const paperHeight = Math.ceil(inset + seal.bottom - head.top + 36);
    const footer = width * (village.naturalHeight > village.naturalWidth ? .32 : .09);
    const height = Math.ceil(y + paperHeight + Math.max(44, footer));
    // Bound memory and the longest canvas side on mobile browsers.
    const scale = Math.min(3, 4096 / Math.max(width, height),
      Math.sqrt(10000000 / (width * height)), Math.max(2, 1200 / width));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    drawBackground(ctx, width, height, village, mail);
    drawPaper(ctx, margin, y, frame.width, paperHeight);
    ctx.translate(margin - frame.left, y + inset - head.top);
    drawHeader(ctx, cat);
    paper.querySelectorAll("#prose p").forEach(p => drawParagraph(ctx, p));
    ctx.drawImage(heart, seal.left, seal.top, seal.width, seal.height);
    return new Promise((resolve, reject) => canvas.toBlob(blob => {
      canvas.width = canvas.height = 0;
      if (blob) resolve(blob);
      else reject(new Error("PNG encoding failed"));
    }, "image/png"));
  }

  save.addEventListener("click", async () => {
    if (save.disabled) return;
    const status = document.getElementById("save-status");
    const label = save.textContent;
    status.hidden = true;
    save.disabled = true;
    save.textContent = "저장 중…";
    try {
      const blob = await makePostcard();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "크리스마스 편지.png";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch {
      status.hidden = false;
    } finally {
      save.textContent = label;
      save.disabled = false;
    }
  });
})();
