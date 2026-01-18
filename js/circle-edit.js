import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getFirestore,
  doc,
  getDoc,
  updateDoc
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

/* GET CIRCLE ID */
const circleId = new URLSearchParams(window.location.search).get("circleId");
if (!circleId) {
  alert("Circle ID missing");
  window.location.href = "circles.html";
}

/* ELEMENTS */
const titleEl = document.getElementById("title");
const descEl = document.getElementById("description");
const tagsEl = document.getElementById("tags");
const visibilityEl = document.getElementById("visibility");
const saveBtn = document.getElementById("save-btn");

const profileInput = document.getElementById("profile-input");
const profilePreview = document.getElementById("profile-preview");
const removeProfileBtn = document.getElementById("remove-profile-btn");

let circleRef;
let circleData;
let profileBase64 = null;

const resourceTitleEl = document.getElementById("resource-title");
const resourceLinkEl = document.getElementById("resource-link");
const addResourceBtn = document.getElementById("add-resource-btn");
const resourcePreviewEl = document.getElementById("resource-preview");

let resources = [];


/* AUTH */
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  circleRef = doc(db, "circles", circleId);
  const snap = await getDoc(circleRef);

  if (!snap.exists()) {
    alert("Circle not found");
    window.location.href = "circles.html";
    return;
  }

  circleData = snap.data();
  resources = circleData.resources || [];
  renderResourcePreview();


  // ADMIN CHECK
  if (!circleData.admins?.includes(user.uid)) {
    alert("Not authorized");
    window.location.href = `circle-landing.html?circleId=${circleId}`;
    return;
  }

  // PREFILL
  titleEl.value = circleData.title || "";
  descEl.value = circleData.description || "";
  tagsEl.value = (circleData.tags || []).join(", ");
  visibilityEl.value = circleData.visibility || "public";

  // PROFILE IMAGE
  if (circleData.profilePic) {
    profilePreview.src = circleData.profilePic;
    profilePreview.style.display = "block";
    profileBase64 = circleData.profilePic;
  }
});

/* IMAGE UPLOAD */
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
    profileBase64 = reader.result;
    profilePreview.src = profileBase64;
    profilePreview.style.display = "block";
  };
  reader.readAsDataURL(file);
});

/* REMOVE IMAGE */
removeProfileBtn.onclick = () => {
  profileBase64 = null;
  profilePreview.src = "";
  profilePreview.style.display = "none";
  profileInput.value = "";
};

/* SAVE */
saveBtn.onclick = async () => {
  const title = titleEl.value.trim();
  const description = descEl.value.trim();
  const tags = tagsEl.value.split(",").map(t => t.trim()).filter(Boolean);
  const visibility = visibilityEl.value;

  if (!title) {
    alert("Circle title is required");
    return;
  }

  await updateDoc(circleRef, {
    title,
    description,
    tags,
    visibility,
    profilePic: profileBase64 || null,
    resources
  });


  window.location.href = `circle-landing.html?circleId=${circleId}`;
};
function renderResourcePreview() {
  resourcePreviewEl.innerHTML = "";

  if (!resources.length) {
    resourcePreviewEl.innerHTML = "<li>No resources added</li>";
    return;
  }

  resources.forEach((r, i) => {
    resourcePreviewEl.innerHTML += `
      <li>
        <a href="${r.link}" target="_blank">${r.title}</a>
        <button onclick="removeResource(${i})">✖</button>
      </li>
    `;
  });
}

window.removeResource = (index) => {
  resources.splice(index, 1);
  renderResourcePreview();
};
addResourceBtn.onclick = () => {
  const title = resourceTitleEl.value.trim();
  const link = resourceLinkEl.value.trim();

  if (!title || !link) {
    alert("Both title and link required");
    return;
  }

  resources.push({
    title,
    link,
    addedAt: new Date()
  });

  resourceTitleEl.value = "";
  resourceLinkEl.value = "";

  renderResourcePreview();
};
