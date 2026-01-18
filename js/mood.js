import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  getDocs,
  collection,
  query,
  where,
  addDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

/* ================= FIREBASE ================= */
const firebaseConfig = {
  apiKey: "AIzaSyDaZsF_9hY5fZsGZd-XzHY5J3DLkL8BdWM",
  authDomain: "mindbridge-c3ba0.firebaseapp.com",
  projectId: "mindbridge-c3ba0"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

/* ================= ELEMENTS ================= */
const todayDateEl = document.getElementById("today-date");
const pastMoodsEl = document.getElementById("past-moods");
const saveBtn = document.getElementById("save-mood-btn");
const visibilityEl = document.getElementById("mood-visibility");
const circleShareBox = document.getElementById("circle-share-box");
const circleCheckboxesEl = document.getElementById("circle-checkboxes");

/* ================= DATE ================= */
function getLocalDateString(date = new Date()) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

const todayStr = getLocalDateString();
todayDateEl.textContent = new Date().toDateString();

/* ================= MOOD SELECTION ================= */
const moodCircles = document.querySelectorAll(".mood-circle");
let selectedMood = null;

moodCircles.forEach(circle => {
  circle.onclick = () => {
    moodCircles.forEach(c => c.classList.remove("selected"));
    circle.classList.add("selected");
    selectedMood = circle.dataset.mood;
  };
});

/* ================= AUTH ================= */
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  await loadUserCircles(user.uid);

  visibilityEl.onchange = () => {
    circleShareBox.style.display =
      visibilityEl.value === "share" ? "block" : "none";
  };

  saveBtn.onclick = async () => {
    if (!selectedMood) {
      alert("Please select a mood");
      return;
    }

    const visibility = visibilityEl.value;
    const sharedCircles =
      visibility === "share" ? getSelectedCircleIds() : [];

    try {
      // Save mood
      await setDoc(doc(db, "moods", `${user.uid}_${todayStr}`), {
        userId: user.uid,
        date: todayStr,
        mood: selectedMood,
        visibility,
        sharedCircles,
        createdAt: new Date()
      });
      if (visibility === "public") {
        await addDoc(collection(db, "posts"), {
          userId: user.uid,
          title: "MOOD UPDATE:",
          text: `${selectedMood.toUpperCase()} DAY`,
          visibility: "public",
          source: "mood",
          createdAt: new Date()
        });
      }

      // Share ONLY to selected circles
      for (const circleId of sharedCircles) {
        await addDoc(collection(db, "circlePosts"), {
          circleId,
          userId: user.uid,
          title: "Mood Update:",
          text: `${selectedMood.toUpperCase()} DAY`,
          image: null,
          createdAt: new Date(),
          source: "mood"
        });
      }

      loadPastMoods(user.uid);
    } catch (err) {
      alert(err.message);
      console.error(err);
    }
  };

  loadPastMoods(user.uid);
});

/* ================= LOAD CIRCLES ================= */
async function loadUserCircles(uid) {
  const q = query(
    collection(db, "circles"),
    where("members", "array-contains", uid)
  );

  const snap = await getDocs(q);
  circleCheckboxesEl.innerHTML = "";

  if (snap.empty) {
    circleCheckboxesEl.innerHTML = "<small>No circles joined.</small>";
    return;
  }

  snap.forEach(d => {
    circleCheckboxesEl.innerHTML += `
      <label style="display:flex;align-items:center;gap:8px;">
        <input type="checkbox" value="${d.id}">
        <span>${d.data().title}</span>
      </label>
    `;
  });
}

/* ================= HELPERS ================= */
function getSelectedCircleIds() {
  return Array.from(
    document.querySelectorAll("#circle-checkboxes input:checked")
  ).map(cb => cb.value);
}

// /* ================= LOAD PAST MOODS ================= */
async function loadPastMoods(userId) {
  pastMoodsEl.innerHTML = "Loading...";

  try {
    const q = query(
      collection(db, "moods"),
      where("userId", "==", userId)
    );

    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      pastMoodsEl.innerHTML = "<p>No moods logged yet.</p>";
      return;
    }

    const moodMap = {};
    const visibilityMap = {};
    let earliestDate = null;

    snapshot.forEach(docSnap => {
      const data = docSnap.data();
      moodMap[data.date] = data.mood;
      visibilityMap[data.date] = data.visibility || "private";

      if (!earliestDate || data.date < earliestDate) {
        earliestDate = data.date;
      }
    });

    pastMoodsEl.innerHTML = "";

    let current = new Date(todayStr);
    const start = new Date(earliestDate);

    while (current >= start) {
      const dateStr = getLocalDateString(current);

      if (moodMap[dateStr]) {
        pastMoodsEl.innerHTML += `
          <p>
            📅 ${dateStr} —
            <strong>${moodMap[dateStr].toUpperCase()}</strong>
            <span style="color:gray;font-size:12px;">
              (${visibilityMap[dateStr]})
            </span>
          </p>
        `;
      } else {
        pastMoodsEl.innerHTML += `
          <p>
            📅 ${dateStr} —
            <em style="color: gray;">NOT ADDED</em>
          </p>
        `;
      }

      current.setDate(current.getDate() - 1);
    }

  } catch (err) {
    console.error(err);
    pastMoodsEl.innerHTML = "<p>Error loading moods</p>";
  }
}

