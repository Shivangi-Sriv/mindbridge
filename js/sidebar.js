const logoutBtn = document.getElementById("logout-btn");
const sidebar = document.getElementById("sidebar");
const sidebarToggle = document.getElementById("sidebar-toggle");
if (sidebarToggle) {
  sidebarToggle.onclick = () => {
    sidebar.classList.toggle("closed");
    
  };
}
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

/* FIREBASE */
const firebaseConfig = {
  apiKey: "AIzaSyDaZsF_9hY5fZsGZd-XzHY5J3DLkL8BdWM",
  authDomain: "mindbridge-c3ba0.firebaseapp.com",
  projectId: "mindbridge-c3ba0"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

/* SIDEBAR USER INFO */
const avatarEl = document.getElementById("sidebar-avatar");
const usernameEl = document.getElementById("sidebar-username");

onAuthStateChanged(auth, async (user) => {
  if (!user || !avatarEl || !usernameEl) return;

  const snap = await getDoc(doc(db, "users", user.uid));
  if (!snap.exists()) return;

  const data = snap.data();
  const name = data.displayName || data.name || "User";

  usernameEl.textContent = name;

  if (data.profilePic) {
    avatarEl.innerHTML = `<img src="${data.profilePic}" />`;
  } else {
    avatarEl.textContent = name[0].toUpperCase();
    avatarEl.style.display = "flex";
    avatarEl.style.alignItems = "center";
    avatarEl.style.justifyContent = "center";
    avatarEl.style.fontWeight = "600";
    avatarEl.style.color = "#fff";
    avatarEl.style.background = "#4a6fa5";
  }
});

/* LOGOUT */
if (logoutBtn) {
  logoutBtn.onclick = async () => {
    await signOut(auth);
    window.location.href = "index.html";
  };
}
