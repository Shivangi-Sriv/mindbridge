import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { 
  getFirestore, 
  collection, 
  addDoc, 
  query, 
  where, 
  getDocs,
  deleteDoc,
  doc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDaZsF_9hY5fZsGZd-XzHY5J3DLkL8BdWM",
  authDomain: "mindbridge-c3ba0.firebaseapp.com",
  projectId: "mindbridge-c3ba0"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

/*ELEMENTS */
const titleEl = document.getElementById("journal-title");
const bodyEl = document.getElementById("journal-body");
const visibilityEl = document.getElementById("journal-visibility");
const saveBtn = document.getElementById("save-journal-btn");
const journalListEl = document.getElementById("journal-list");
const todayDateEl = document.getElementById("today-date");
const circleShareBox = document.getElementById("circle-share-box");//
const circleCheckboxesEl = document.getElementById("circle-checkboxes");//

let userCircles = [];

/* ================= AUTH ================= */
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  // Date
  todayDateEl.textContent = `Today • ${new Date().toLocaleDateString()}`;

  // Load circles
  await loadUserCircles(user.uid);

  // Toggle share UI
  visibilityEl.onchange = () => {
    circleShareBox.style.display =
      visibilityEl.value === "share" ? "block" : "none";
  };

  // Save journal
  saveBtn.onclick = async () => {
    const title = titleEl.value.trim();
    const body = bodyEl.value.trim();
    const visibility = visibilityEl.value;

    if (!title || !body) {
      alert("Title and body required");
      return;
    }

    const sharedCircles =
      visibility === "share" ? getSelectedCircleIds() : [];

    try {
      // Save journal
      await addDoc(collection(db, "journals"), {
        userId: user.uid,
        title,
        body,
        visibility,
        sharedCircles,
        createdAt: new Date()
      });
      if (visibility === "public") {
        await addDoc(collection(db, "posts"), {
          userId: user.uid,
          title,
          text: body,
          visibility: "public",
          source: "journal",
          createdAt: new Date(),
        });
      }

      // Share as circle posts
      for (const circleId of sharedCircles) {
        await addDoc(collection(db, "circlePosts"), {
          circleId,
          userId: user.uid,
          title,
          text: body,
          image: null,
          createdAt: new Date(),
          source: "journal"
        });
      }

      // Reset UI
      titleEl.value = "";
      bodyEl.value = "";
      visibilityEl.value = "private";
      circleShareBox.style.display = "none";

      loadJournals(user.uid);

    } catch (err) {
      alert(err.message);
      console.error(err);
    }
  };

  loadJournals(user.uid);
});

/* ================= LOAD JOURNALS ================= */
async function loadJournals(userId) {
  journalListEl.innerHTML = "Loading...";

  const q = query(
    collection(db, "journals"),
    where("userId", "==", userId)
  );

  const snap = await getDocs(q);
  journalListEl.innerHTML = "";

  if (snap.empty) {
    journalListEl.innerHTML = "<p>No journals yet.</p>";
    return;
  }

  const journals = snap.docs.map(d => ({ id: d.id, ...d.data() }))
    .sort((a, b) => b.createdAt.seconds - a.createdAt.seconds);

  journals.forEach(j => {
    const date = new Date(j.createdAt.seconds * 1000).toLocaleDateString();
    journalListEl.innerHTML += `
      <div style="border-bottom:1px solid #ccc;margin-bottom:12px;">
        <h4>${j.title}</h4>
        <small>${date} • ${j.visibility}</small>
        <p>${j.body}</p>
        <button onclick="deleteJournal('${j.id}','${userId}')">🗑 Delete</button>
      </div>
    `;
  });
}

/* ================= DELETE ================= */
async function deleteJournal(id, uid) {
  if (!confirm("Delete journal?")) return;
  await deleteDoc(doc(db, "journals", id));
  loadJournals(uid);
}
window.deleteJournal = deleteJournal;

/* ================= CIRCLES ================= */
async function loadUserCircles(uid) {
  const q = query(
    collection(db, "circles"),
    where("members", "array-contains", uid)
  );

  const snap = await getDocs(q);
  userCircles = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  circleCheckboxesEl.innerHTML = "";

  if (!userCircles.length) {
    circleCheckboxesEl.innerHTML = "<small>No circles joined.</small>";
    return;
  }

  userCircles.forEach(c => {
    circleCheckboxesEl.innerHTML += `
      <label style="display:flex;align-items:center;gap:8px;">
        <input type="checkbox" value="${c.id}">
        <span>${c.title}</span>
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
