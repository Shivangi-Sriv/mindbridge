import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getFirestore,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import {
  getAuth,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

/* FIREBASE */
const firebaseConfig = {
  apiKey: "AIzaSyDaZsF_9hY5fZsGZd-XzHY5J3DLkL8BdWM",
  authDomain: "mindbridge-c3ba0.firebaseapp.com",
  projectId: "mindbridge-c3ba0"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

const circleId = new URLSearchParams(window.location.search).get("circleId");
const container = document.getElementById("admins-list");

onAuthStateChanged(auth, async (user) => {
  if (!user || !circleId) return;

  const snap = await getDoc(doc(db, "circles", circleId));
  if (!snap.exists()) {
    container.innerHTML = "<p>Circle not found</p>";
    return;
  }

  const circle = snap.data();
  const admins = circle.admins || [];

  if (admins.length === 0) {
    container.innerHTML = "<p>No admins</p>";
    return;
  }

  container.innerHTML = "";

  for (const uid of admins) {
    const userSnap = await getDoc(doc(db, "users", uid));
    const u = userSnap.exists() ? userSnap.data() : null;

    container.innerHTML += `
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
        <img
          src="${u?.profilePic || "https://via.placeholder.com/40"}"
          style="width:40px;height:40px;border-radius:50%;object-fit:cover;"
        />
        <strong>${u?.name || "Unknown Admin"}</strong>
      </div>
    `;
  }
});
