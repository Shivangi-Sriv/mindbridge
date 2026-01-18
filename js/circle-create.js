import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc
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
const titleEl = document.getElementById("circle-title");
const descEl = document.getElementById("circle-description");
const tagsEl = document.getElementById("circle-tags");
const visibilityEl = document.getElementById("circle-visibility");
const createBtn = document.getElementById("create-circle-btn");

const profileInput = document.getElementById("circle-profile-input");
const profilePreview = document.getElementById("circle-profile-preview");
const removeProfileBtn = document.getElementById("remove-profile-btn");

let currentUser = null;
let circleProfileBase64 = null;

/* AUTH */
onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  currentUser = user;
  createBtn.onclick = createCircle;
});

/* PROFILE IMAGE INPUT */
profileInput.addEventListener("change", () => {
  const file = profileInput.files[0];
  if (!file) return;

  if (file.size > 200 * 1024) {
    alert("Image must be under 200KB");
    profileInput.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    circleProfileBase64 = reader.result;
    profilePreview.src = circleProfileBase64;
    removeProfileBtn.style.display = "inline-block";
  };
  reader.readAsDataURL(file);
});

/* REMOVE PROFILE IMAGE */
removeProfileBtn.onclick = () => {
  circleProfileBase64 = null;
  profilePreview.src = "";
  profileInput.value = "";
  removeProfileBtn.style.display = "none";
};

/* CREATE CIRCLE */
async function createCircle() {
  const title = titleEl.value.trim();
  const description = descEl.value.trim();
  const tags = tagsEl.value
    .split(",")
    .map(t => t.trim())
    .filter(Boolean);

  if (!title) {
    alert("Circle title is required");
    return;
  }

  await addDoc(collection(db, "circles"), {
    title,
    description,
    profilePic: circleProfileBase64 || null,
    admins: [currentUser.uid],
    members: [currentUser.uid],
    tags,
    visibility: visibilityEl.value,
    createdAt: new Date()
  });

  window.location.href = "circles.html";
}
