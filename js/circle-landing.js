import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getFirestore,
  doc,
  getDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  arrayUnion,
  arrayRemove,
  setDoc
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
const activityBadge = document.getElementById("activity-badge");
const resourcesListEl = document.getElementById("resources-list");



/* STATE */
let currentUserId = null;
let circleData = null;
let isAdmin = false;
let isMember = false;

/* GET CIRCLE ID */
const circleId = new URLSearchParams(window.location.search).get("circleId");
if (!circleId) {
  alert("Circle not found");
  window.location.href = "circles.html";
}

/* ELEMENTS */
const titleEl = document.getElementById("circle-title");
const descEl = document.getElementById("circle-description");
const tagsEl = document.getElementById("circle-tags");
const visibilityEl = document.getElementById("circle-visibility");
const profileEl = document.getElementById("circle-profile");

const postsCountEl = document.getElementById("posts-count");
const membersCountEl = document.getElementById("members-count");
const adminsCountEl = document.getElementById("admins-count");

const joinBar = document.getElementById("join-bar");
const joinBtn = document.getElementById("join-btn");

const postsCard = document.getElementById("posts-card");
const membersCard = document.getElementById("members-card");
const adminsCard = document.getElementById("admins-card");

const adminControlsEl = document.getElementById("admin-controls");

/* AUTH */
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  currentUserId = user.uid;
  await loadCircle();
});

/* LOAD CIRCLE */
async function loadCircle() {
  const snap = await getDoc(doc(db, "circles", circleId));
  if (!snap.exists()) {
    alert("Circle not found");
    window.location.href = "circles.html";
    return;
  }
 


  circleData = snap.data();
  isAdmin = circleData.admins?.includes(currentUserId);
  isMember = circleData.members?.includes(currentUserId);

  /* PROFILE */
  profileEl.innerHTML = circleData.profilePic
    ? `<img src="${circleData.profilePic}" style="width:60px;height:60px;border-radius:50%;object-fit:cover;">`
    : `<div style="width:60px;height:60px;border-radius:50%;background:#e0e0e0;"></div>`;

  titleEl.textContent = circleData.title;
  descEl.textContent = circleData.description;
  tagsEl.textContent = `Tags: ${circleData.tags?.join(", ") || ""}`;
  visibilityEl.textContent = `Visibility: ${circleData.visibility.toUpperCase()}`;
  membersCountEl.textContent = circleData.members?.length || 0;
  adminsCountEl.textContent = circleData.admins?.length || 0;

  setupJoinBar();
  setupAdminControls();
  loadPostCount();
   if (isAdmin) {
    loadPendingRequestsCount();
  }
  renderResources();

}

/* JOIN BAR LOGIC */
function setupJoinBar() {
  joinBar.style.display = "block";

  if (isMember) {
    joinBtn.textContent = "Leave Circle";
    joinBtn.onclick = leaveCircle;
    return;
  }

  if (circleData.visibility === "public") {
    joinBtn.textContent = "Join Circle";
    joinBtn.onclick = joinCircle;
  } else {
    joinBtn.textContent = "Send Join Request";
    joinBtn.onclick = sendJoinRequest;
  }
}

/* JOIN / LEAVE */
async function joinCircle() {
  await updateDoc(doc(db, "circles", circleId), {
    members: arrayUnion(currentUserId)
  });
  location.reload();
}

async function leaveCircle() {
  if (!confirm("Leave this circle?")) return;
  await updateDoc(doc(db, "circles", circleId), {
    members: arrayRemove(currentUserId)
  });
  location.reload();
}

/* SEND JOIN REQUEST (PRIVATE CIRCLE) */
async function sendJoinRequest() {
  const requestId = `${circleId}_${currentUserId}`;

  await setDoc(doc(db, "circleJoinRequests", requestId), {
    circleId,
    userId: currentUserId,
    status: "pending",
    requestedAt: new Date()
  });

  alert("Join request sent");
  location.reload();
}

/* ADMIN CONTROLS */
function setupAdminControls() {
  if (!isAdmin) return;

  adminControlsEl.style.display = "block";
  document.getElementById("admin-actions").style.display = "block";

  document.getElementById("edit-circle-btn").onclick = () => {
    window.location.href = `circle-edit.html?circleId=${circleId}`;
  };

  document.getElementById("circle-activity-btn").onclick = () => {
    window.location.href = `circle-activity.html?circleId=${circleId}`;
  };
}

/* POSTS COUNT */
async function loadPostCount() {
  const q = query(
    collection(db, "circlePosts"),
    where("circleId", "==", circleId)
  );
  const snap = await getDocs(q);
  postsCountEl.textContent = snap.size;
}

/* NAV GUARDS */
postsCard.onclick = () => {
  if (circleData.visibility === "private" && !isMember) {
    alert("You can’t view posts of a private circle.");
    return;
  }
  window.location.href = `circle-feed.html?circleId=${circleId}`;
};

membersCard.onclick = () => {
  window.location.href = `circle-members.html?circleId=${circleId}`;
};

adminsCard.onclick = () => {
  window.location.href = `circle-admins.html?circleId=${circleId}`;
};

async function loadPendingRequestsCount() {
  const q = query(
    collection(db, "circleJoinRequests"),
    where("circleId", "==", circleId),
    where("status", "==", "pending")
  );

  const snap = await getDocs(q);

  if (snap.size > 0) {
    activityBadge.textContent = snap.size;
    activityBadge.style.display = "inline-block";
  } else {
    activityBadge.style.display = "none";
  }
}
function renderResources() {
  if (!resourcesListEl) return;
  if (circleData.visibility === "private" && !isMember) {
    resourcesListEl.innerHTML =
      "<p class='muted'>Join the circle to view resources.</p>";
    return;
  }

  const resources = circleData.resources || [];

  if (!resources.length) {
    resourcesListEl.innerHTML = "<p class='muted'>No resources added yet.</p>";
    return;
  }

  resourcesListEl.innerHTML = "";

  resources.forEach(r => {
    resourcesListEl.innerHTML += `
      <div class="resource-item">
        <a href="${r.link}" target="_blank">${r.title}</a>
      </div>
    `;
  });
}
