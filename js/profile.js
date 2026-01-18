import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc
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
const nameInput = document.getElementById("profile-name");
const bioInput = document.getElementById("profile-bio");
const interestsInput = document.getElementById("profile-interests");
const saveBtn = document.getElementById("save-profile-btn");
const logoutBtn = document.getElementById("logout-btn");

const profilePicInput = document.getElementById("profile-pic-input");
const profilePicPreview = document.getElementById("profile-pic-preview");

/* ================= HELPERS ================= */
function getInitials(name = "") {
  return name
    .trim()
    .split(" ")
    .slice(0, 2)
    .map(w => w[0])
    .join("")
    .toUpperCase();
}

function generateInitialsAvatar(name) {
  const initials = getInitials(name || "U");
  const size = 120;

  // palette excludes white
  const colors = [
    "#6C63FF", // purple
    "#FF6B6B", // red
    "#4CAF50", // green
    "#FF9800", // orange
    "#2196F3", // blue
    "#9C27B0", // violet
    "#009688", // teal
    "#795548"  // brown
  ];

  const bgColor = colors[Math.floor(Math.random() * colors.length)];

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext("2d");

  // background circle
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.fill();

  // initials text (WHITE)
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 48px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(initials, size / 2, size / 2);

  return canvas.toDataURL("image/png");
}


/* ================= AUTH ================= */
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  const userRef = doc(db, "users", user.uid);
  let profilePic = null;

  const snap = await getDoc(userRef);
  if (snap.exists()) {
    const data = snap.data();

    const name = data.name || data.displayName || "";
    nameInput.value = name;
    bioInput.value = data.bio || "";
    interestsInput.value = (data.interests || []).join(", ");

    if (data.profilePic) {
      profilePic = data.profilePic;
      profilePicPreview.src = profilePic;
    } else if (name) {
      profilePic = generateInitialsAvatar(name);
      profilePicPreview.src = profilePic;
    }
  }

  /* ================= PROFILE PIC UPLOAD ================= */
  profilePicInput.addEventListener("change", () => {
    const file = profilePicInput.files[0];
    if (!file) return;

    if (file.size > 200 * 1024) {
      alert("Image must be under 200KB");
      profilePicInput.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      profilePic = reader.result;
      profilePicPreview.src = profilePic;
    };
    reader.readAsDataURL(file);
  });

  /* ================= SAVE PROFILE ================= */
  saveBtn.onclick = async () => {
    const name = nameInput.value.trim();
    if (!name) {
      alert("Name required");
      return;
    }

    // ensure avatar ALWAYS exists
    if (!profilePic) {
      profilePic = generateInitialsAvatar(name);
    }

    await setDoc(
      userRef,
      {
        displayName: name,
        name: name,
        bio: bioInput.value.trim(),
        interests: interestsInput.value
          .split(",")
          .map(i => i.trim())
          .filter(Boolean),
        profilePic,
        uid: user.uid,
      },
      { merge: true }
    );

    window.location.href = "dashboard.html";
  };

  /* ================= LOGOUT ================= */
  logoutBtn.onclick = async () => {
    await signOut(auth);
    window.location.href = "index.html";
  };
});




