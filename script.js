const $ = (selector) => document.querySelector(selector);

// Add your girlfriend's name here
const girlfriendName = "My Love";

// Replace these image URLs with your own photos (online URLs or local files)
const moments = [
  { image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=900&q=85", caption: "That beautiful smile" },
  { image: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=85", caption: "One of my favorite faces" },
  { image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=85", caption: "A moment worth keeping" }
];

["#gfNameDisplay", "#cakeName", "#letterName"].forEach(selector => {
  $(selector).textContent = girlfriendName;
});

function showScreen(id) {
  document.querySelectorAll(".screen").forEach(screen => screen.classList.remove("active"));
  $(id).classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

$("#startBtn").addEventListener("click", () => showScreen("#balloons"));

const balloons = [...document.querySelectorAll(".balloon")];
let popped = 0;
balloons.forEach((balloon, index) => {
  balloon.addEventListener("click", (event) => {
    balloon.classList.add("popped");
    popped++;
    const words = balloon.dataset.word;
    const word = document.createElement("span");
    word.textContent = words;
    $("#words").appendChild(word);
    for (let i = 0; i < 5; i++) createFloatingHeart(event.clientX, event.clientY);

    if (popped === balloons.length) {
      $("#balloonHint").textContent = "You are one of a kind ✨";
      $("#toCake").classList.remove("hidden");
    }
  });
});

$("#toCake").addEventListener("click", () => showScreen("#cakeScreen"));

$("#blowBtn").addEventListener("click", () => {
  $("#flame").classList.add("out");
  $("#blowBtn").disabled = true;
  $("#blowBtn").textContent = "Your wish is on its way ✨";
  setTimeout(() => showScreen("#wishScreen"), 900);
  setTimeout(() => {
    $("#wishText").textContent = "May god fulfill all your wishes";
  }, 2900);
  setTimeout(() => showScreen("#bouquetScreen"), 5200);
});

$("#toHighlights").addEventListener("click", () => {
  showScreen("#moments");
  startMoments();
});

let momentIndex = 0;
let momentTimer;
function startMoments() {
  if (momentTimer) clearInterval(momentTimer);
  const dots = $("#dots");
  dots.innerHTML = "";
  moments.forEach((_, i) => {
    const dot = document.createElement("span");
    dot.className = "dot" + (i === 0 ? " active" : "");
    dots.appendChild(dot);
  });
  momentIndex = 0;
  renderMoment();
  momentTimer = setInterval(() => {
    momentIndex++;
    if (momentIndex < moments.length) renderMoment();
    else {
      clearInterval(momentTimer);
      $("#toLetter").classList.remove("hidden");
    }
  }, 2600);
}
function renderMoment() {
  $("#momentPhoto").src = moments[momentIndex].image;
  $("#momentCaption").textContent = moments[momentIndex].caption;
  [...document.querySelectorAll(".dot")].forEach((dot, i) => dot.classList.toggle("active", i === momentIndex));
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
  heart.textContent = Math.random() > .5 ? "♥" : "💗";
  heart.style.left = x + (Math.random() * 50 - 25) + "px";
  heart.style.top = y + (Math.random() * 20 - 10) + "px";
  heart.style.fontSize = (14 + Math.random() * 20) + "px";
  document.body.appendChild(heart);
  setTimeout(() => heart.remove(), 1000);
}

function startPetals(count) {
  const container = $("#petals");
  const symbols = ["🌸", "🌷", "♥", "♡", "🌺"];
  for (let i = 0; i < count; i++) {
    const petal = document.createElement("span");
    petal.className = "petal";
    petal.textContent = symbols[Math.floor(Math.random() * symbols.length)];
    petal.style.left = Math.random() * 100 + "vw";
    petal.style.fontSize = (12 + Math.random() * 18) + "px";
    petal.style.opacity = .5 + Math.random() * .5;
    petal.style.animationDuration = (3 + Math.random() * 3) + "s";
    petal.style.animationDelay = Math.random() * 1.5 + "s";
    petal.style.setProperty("--drift", (Math.random() * 180 - 90) + "px");
    container.appendChild(petal);
    setTimeout(() => petal.remove(), 6500);
  }
}
