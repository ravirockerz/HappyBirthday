const $ = (selector) => document.querySelector(selector);
const ENCRYPTED_DATA_URL = "birthday-data.enc";
const PBKDF2_ITERATIONS = 310000;
const COUNTDOWN_TARGET = Date.UTC(2026, 11, 6, 18, 30, 0); // 7 Dec 2026, 00:00 IST

function updateCountdown() {
  const output = $("#countdownTime");
  const remaining = COUNTDOWN_TARGET - Date.now();
  if (remaining <= 0) {
    output.textContent = "The day is here! 💖";
    return;
  }

  const totalSeconds = Math.floor(remaining / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const minutes = Math.floor((totalSeconds % 86400) / 60);
  const seconds = totalSeconds % 60;
  const parts = [];
  if (days > 0) parts.push(`${days} d`);
  if (minutes > 0) parts.push(`${minutes} min`);
  if (seconds > 0) parts.push(`${seconds} sec`);
  output.textContent = `${parts.join(", ")} remaining`;
}

updateCountdown();
setInterval(updateCountdown, 1000);

function decodeBase64(value) {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function decryptBirthdayData(password) {
  const response = await fetch(ENCRYPTED_DATA_URL, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(response.status === 404 ? "The encrypted birthday data file is not set up yet. Follow the private setup steps in the README." : "Could not load the encrypted birthday data.");
  }

  const envelope = await response.json();
  if (envelope.version !== 1 || envelope.algorithm !== "AES-256-GCM" || envelope.kdf !== "PBKDF2-SHA-256") {
    throw new Error("This birthday data file has an unsupported format. Regenerate it with encrypt.mjs.");
  }

  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: decodeBase64(envelope.salt), iterations: envelope.iterations || PBKDF2_ITERATIONS, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );
  const cleartext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: decodeBase64(envelope.iv) },
    key,
    decodeBase64(envelope.ciphertext)
  );
  return JSON.parse(new TextDecoder().decode(cleartext));
}

function applyBirthdayData(data) {
  if (!data || typeof data.name !== "string" || !Array.isArray(data.moments) || !Array.isArray(data.letter)) {
    throw new Error("The decrypted birthday data is incomplete. Check your private JSON template.");
  }
  const name = data.name.trim() || "My Love";
  ["#gfNameDisplay", "#cakeName", "#letterName"].forEach((selector) => { $(selector).textContent = name; });
  document.title = `Happy Birthday, ${name}`;

  const messageContainer = $("#letterMessages");
  messageContainer.replaceChildren();
  data.letter.forEach((message) => {
    const paragraph = document.createElement("p");
    paragraph.textContent = String(message);
    messageContainer.appendChild(paragraph);
  });
  $("#letterSignature").textContent = data.signature || "Forever yours ♥";

  const moments = data.moments.filter((moment) => moment && typeof moment.image === "string");
  window.birthdayMoments = moments;
  if (!moments.length) {
    $("#photoPlaceholder").textContent = "Add your favorite photos to the private data file";
  }
}

$("#unlockForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("#unlockButton");
  const status = $("#unlockStatus");
  const password = $("#passwordInput").value;
  button.disabled = true;
  status.textContent = "Unlocking your surprise…";

  try {
    const data = await decryptBirthdayData(password);
    applyBirthdayData(data);
    $("#unlockScreen").classList.add("hidden");
    $("#app").classList.remove("app-locked");
    $("#app").setAttribute("aria-hidden", "false");
    $("#app").focus();
  } catch (error) {
    status.textContent = error.name === "OperationError"
      ? "That password did not unlock the surprise. Please try again."
      : error.message || "Sorry, the birthday surprise could not be opened.";
    $("#passwordInput").select();
  } finally {
    button.disabled = false;
  }
});

function showScreen(id) {
  document.querySelectorAll(".screen").forEach((screen) => screen.classList.remove("active"));
  $(id).classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

$("#startBtn").addEventListener("click", () => showScreen("#balloons"));

const balloons = [...document.querySelectorAll(".balloon")];
let popped = 0;
balloons.forEach((balloon, index) => {
  balloon.addEventListener("click", (event) => {
    if (balloon.disabled || index !== popped) return;
    balloon.classList.add("popped");
    balloon.disabled = true;
    popped += 1;

    const word = document.createElement("span");
    word.textContent = balloon.dataset.word;
    $("#words").appendChild(word);
    for (let i = 0; i < 5; i += 1) createFloatingHeart(event.clientX, event.clientY);

    if (popped < balloons.length) {
      balloons[popped].disabled = false;
      $("#balloonHint").textContent = `Now tap balloon ${popped + 1} 💗`;
    } else {
      $("#balloonHint").textContent = "You are very special ✨";
      $("#toCake").classList.remove("hidden");
    }
  });
});

$("#toCake").addEventListener("click", () => showScreen("#cakeScreen"));

$("#blowBtn").addEventListener("click", () => {
  $("#flame").classList.add("out");
  $("#blowBtn").disabled = true;
  $("#blowBtn").textContent = "Your wish is on its way ✨";
  setTimeout(() => {
    showScreen("#wishScreen");
    setTimeout(() => { $("#wishText").textContent = "May god fulfill all your wishes"; }, 6000);
    setTimeout(() => {
      showScreen("#bouquetScreen");
      startPetals(70);
    }, 12000);
  }, 900);
});

$("#toHighlights").addEventListener("click", () => {
  showScreen("#moments");
  startMoments();
});

let momentIndex = 0;
function startMoments() {
  const moments = window.birthdayMoments || [];
  const dots = $("#dots");
  dots.replaceChildren();
  $("#toLetter").classList.add("hidden");
  $("#nextMoment").classList.add("hidden");
  moments.forEach((_, index) => {
    const dot = document.createElement("span");
    dot.className = `dot${index === 0 ? " active" : ""}`;
    dot.setAttribute("aria-label", `Photo ${index + 1}`);
    dots.appendChild(dot);
  });
  momentIndex = 0;
  if (!moments.length) {
    $("#momentPhoto").hidden = true;
    $("#photoPlaceholder").hidden = false;
    $("#momentCaption").textContent = "";
    $("#toLetter").classList.remove("hidden");
    return;
  }
  renderMoment();
  if (moments.length > 1) $("#nextMoment").classList.remove("hidden");
  else $("#toLetter").classList.remove("hidden");
}

$("#nextMoment").addEventListener("click", () => {
  const moments = window.birthdayMoments || [];
  if (momentIndex >= moments.length - 1) return;
  momentIndex += 1;
  renderMoment();
  if (momentIndex === moments.length - 1) {
    $("#nextMoment").classList.add("hidden");
    $("#toLetter").classList.remove("hidden");
  }
});

function renderMoment() {
  const moments = window.birthdayMoments || [];
  const moment = moments[momentIndex];
  const image = $("#momentPhoto");
  image.src = moment.image;
  image.alt = moment.caption ? `Memory: ${moment.caption}` : "A sweet memory";
  image.hidden = false;
  $("#photoPlaceholder").hidden = true;
  $("#momentCaption").textContent = moment.caption || "";
  [...document.querySelectorAll(".dot")].forEach((dot, index) => dot.classList.toggle("active", index === momentIndex));
}

$("#toLetter").addEventListener("click", () => showScreen("#letterScreen"));
$("#letterCover").addEventListener("click", () => {
  $("#letterCover").classList.add("hidden");
  $("#letterPaper").classList.remove("hidden");
  $("#toGift").classList.remove("hidden");
  startPetals(25);
});
$("#toGift").addEventListener("click", () => showScreen("#giftScreen"));
$("#giftBox").addEventListener("click", () => {
  $("#giftBox").classList.add("hidden");
  $("#giftReveal").classList.remove("hidden");
  startPetals(55);
});

function createFloatingHeart(x, y) {
  const heart = document.createElement("span");
  heart.className = "pop-heart";
  heart.textContent = Math.random() > 0.5 ? "♥" : "💗";
  heart.style.left = `${x + (Math.random() * 50 - 25)}px`;
  heart.style.top = `${y + (Math.random() * 20 - 10)}px`;
  heart.style.fontSize = `${14 + Math.random() * 20}px`;
  document.body.appendChild(heart);
  setTimeout(() => heart.remove(), 1000);
}

function startPetals(count) {
  const container = $("#petals");
  const symbols = ["🌸", "🌷", "♥", "♡", "🌺"];
  for (let i = 0; i < count; i += 1) {
    const petal = document.createElement("span");
    petal.className = "petal";
    petal.textContent = symbols[Math.floor(Math.random() * symbols.length)];
    petal.style.left = `${Math.random() * 100}vw`;
    petal.style.fontSize = `${12 + Math.random() * 18}px`;
    petal.style.opacity = String(0.5 + Math.random() * 0.5);
    petal.style.animationDuration = `${3 + Math.random() * 3}s`;
    petal.style.animationDelay = `${Math.random() * 1.5}s`;
    petal.style.setProperty("--drift", `${Math.random() * 180 - 90}px`);
    container.appendChild(petal);
    setTimeout(() => petal.remove(), 6500);
  }
}
