import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getFirestore,
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import {
  getAuth,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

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
const profileNameEl = document.getElementById("profile-name");
const profileBioEl = document.getElementById("profile-bio");
const postsFeed = document.getElementById("posts-feed");
const profilePicEl = document.getElementById("profile-pic");

/* ================= AUTH ================= */
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  // await loadProfile(user.uid);
  // await loadPublicContent(user.uid);
  const params = new URLSearchParams(window.location.search);
  const viewedUserId = params.get("userId") || user.uid;

  await loadProfile(viewedUserId);
  await loadPublicContent(viewedUserId);

});

/* ================= PROFILE ================= */
async function loadProfile(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return;

  const data = snap.data();
  profileNameEl.textContent = data.displayName || data.name || "";
  profileBioEl.textContent = data.bio || "";

  profilePicEl.src = data.profilePic || "https://via.placeholder.com/80";
}

/* ================= PUBLIC CONTENT ================= */
async function loadPublicContent(uid) {
  postsFeed.innerHTML = "Loading...";

  const feedItems = [];

  /* ---------- PUBLIC JOURNALS ---------- */
  const journalSnap = await getDocs(
    query(
      collection(db, "journals"),
      where("userId", "==", uid),
      where("visibility", "==", "public")
    )
  );

  journalSnap.forEach(d => {
    const j = d.data();
    feedItems.push({
      type: "journal",
      title: j.title,
      text: j.body,
      createdAt: j.createdAt
    });
  });

  /* ---------- PUBLIC MOODS ---------- */
  const moodSnap = await getDocs(
    query(
      collection(db, "moods"),
      where("userId", "==", uid),
      where("visibility", "==", "public")
    )
  );

  moodSnap.forEach(d => {
    const m = d.data();
    feedItems.push({
      type: "mood",
      title: "MOOD UPDATE:",
      text: `${m.mood.toUpperCase()} DAY`,
      createdAt: m.createdAt
    });
  });

  if (!feedItems.length) {
    postsFeed.innerHTML = "<p>No public posts yet.</p>";
    return;
  }

  /* ---------- SORT ---------- */
  feedItems.sort((a, b) => {
    const ta = a.createdAt?.seconds || 0;
    const tb = b.createdAt?.seconds || 0;
    return tb - ta;
  });

  /* ---------- RENDER ---------- */
  postsFeed.innerHTML = "";

  feedItems.forEach(item => {
    const time = item.createdAt?.seconds
      ? new Date(item.createdAt.seconds * 1000).toLocaleString()
      : "";

    postsFeed.innerHTML += `
      <div class="post-card">
        <h3>${item.title}</h3>
        <p>${item.text}</p>
        <small>${time}</small>
      </div>
    `;
  });

}

