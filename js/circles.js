import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  getFirestore,
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

/* FIREBASE */
const firebaseConfig = {
  apiKey: "AIzaSyDaZsF_9hY5fZsGZd-XzHY5J3DLkL8BdWM",
  authDomain: "mindbridge-c3ba0.firebaseapp.com",
  projectId: "mindbridge-c3ba0"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

/* ELEMENTS */
const circleGridEl = document.getElementById("circle-grid");
let allCircles = [];
let currentUserId = null;
let selectedTags = [];



/* AUTH */

onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  currentUserId = user.uid;
  loadCircles();
});


/* LOAD CIRCLES */
async function loadCircles() {
  const snapshot = await getDocs(collection(db, "circles"));

  allCircles = snapshot.docs.map(d => ({
    id: d.id,
    ...d.data()
  }));

  renderMyCircles();
  renderTagFilters(); 
  renderAllCircles(allCircles);
}


/* CLICK → LANDING PAGE */
function attachClickHandlers() {
  document.querySelectorAll(".circle-card").forEach(card => {
    card.onclick = () => {
      window.location.href =
        `circle-landing.html?circleId=${card.dataset.id}`;
    };
  });
}

const myCirclesGrid = document.getElementById("my-circles-grid");

function renderMyCircles() {
  myCirclesGrid.innerHTML = "";

  const myCircles = allCircles.filter(c =>
    c.members?.includes(currentUserId)
  );

  if (!myCircles.length) {
    myCirclesGrid.innerHTML = "<p>You are not in any circles yet.</p>";
    return;
  }

  myCircles.forEach(c => {
    myCirclesGrid.innerHTML += circleCardHTML(c);
  });

  attachClickHandlers();
}

function renderAllCircles(circles) {
  circleGridEl.innerHTML = "";

  if (!circles.length) {
    circleGridEl.innerHTML = "<p>No circles found.</p>";
    return;
  }

  circles.forEach(c => {
    circleGridEl.innerHTML += circleCardHTML(c);
  });

  attachClickHandlers();
}
function renderTagFilters() {
  const tagSet = new Set();

  allCircles.forEach(c => {
    (c.tags || []).forEach(tag => tagSet.add(tag));
  });

  const container = document.getElementById("tag-filters");
  container.innerHTML = "";

  if (!tagSet.size) return;

  tagSet.forEach(tag => {
    const label = document.createElement("label");
    label.style.marginRight = "10px";
    label.className = "tag-pill";
    label.innerHTML = `
  <input type="checkbox" value="${tag}" class="tag-checkbox">
  <span class="tag-text">${tag}</span>
`;


    label.querySelector("input").onchange = () => {
      updateTagFilters();
    };

    container.appendChild(label);
  });
}

function circleCardHTML(c) {
  return `
    <div class="circle-card" data-id="${c.id}">
      ${
        c.profilePic
          ? `<img src="${c.profilePic}">`
          : `<div class="circle-placeholder"></div>`
      }
      <div class="circle-title">${c.title}</div>
    </div>
  `;
}
const searchInput = document.getElementById("circle-search");
searchInput.addEventListener("input", applyFilters);

function updateTagFilters() {
  selectedTags = Array.from(
    document.querySelectorAll("#tag-filters input:checked")
  ).map(cb => cb.value);

  applyFilters();
}

function applyFilters() {
  const q = searchInput.value.toLowerCase();

  const filtered = allCircles.filter(c => {
    const matchesText =
      c.title.toLowerCase().includes(q) ||
      c.description?.toLowerCase().includes(q);

    const matchesTags =
      selectedTags.length === 0 ||
      selectedTags.every(tag => c.tags?.includes(tag));

    return matchesText && matchesTags;
  });

  renderAllCircles(filtered);
}

