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

/* ELEMENT */
const membersDiv = document.getElementById("members");

let currentUserId = null;
let isAdmin = false;
let circleData = null;

/* AUTH */
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  currentUserId = user.uid;
  await loadCircle();
  renderMembers();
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
}

/* RENDER MEMBERS */
async function renderMembers() {
  membersDiv.innerHTML = "";

  for (const uid of circleData.members) {
    const userSnap = await getDoc(doc(db, "users", uid));
    const u = userSnap.exists() ? userSnap.data() : null;

    const adminBadge = circleData.admins.includes(uid)
      ? " 👑"
      : "";

    membersDiv.innerHTML += `
      <div style="
        border:1px solid #ccc;
        padding:12px;
        margin-bottom:12px;
        border-radius:8px;
        display:flex;
        align-items:center;
        justify-content:space-between;
      ">
        <div style="display:flex; gap:10px; align-items:center;">
          <img
            src="${u?.profilePic || "https://via.placeholder.com/40"}"
            style="width:40px;height:40px;border-radius:50%;object-fit:cover;"
          />
          <strong>${u?.name || "Anonymous"}${adminBadge}</strong>
        </div>

        ${
          isAdmin && uid !== currentUserId
            ? renderAdminButtons(uid)
            : ""
        }
      </div>
    `;
  }
}

function renderAdminButtons(uid) {
  const alreadyAdmin = circleData.admins.includes(uid);

  return `
    <div style="display:flex; gap:8px;">
      ${
        alreadyAdmin
          ? `<button onclick="demoteFromAdmin('${uid}')">Demote</button>`
          : `<button onclick="promoteToAdmin('${uid}')">Promote</button>`
      }
      <button onclick="removeMember('${uid}')" style="color:red;">
        Remove
      </button>
    </div>
  `;
}


/* PROMOTE */
async function promoteToAdmin(uid) {
  if (!confirm("Promote member to admin?")) return;
  
  await updateDoc(doc(db, "circles", circleId), {
    admins: [...circleData.admins, uid]
  });

  circleData.admins.push(uid);
  renderMembers();
}
/* DEMOTE */
async function demoteFromAdmin(uid) {
  if (!confirm("Remove admin rights from this member?")) return;

  await updateDoc(doc(db, "circles", circleId), {
    admins: circleData.admins.filter(id => id !== uid)
  });

  circleData.admins = circleData.admins.filter(id => id !== uid);
  renderMembers();
}


/* REMOVE */
async function removeMember(uid) {
  if (!confirm("Remove this member?")) return;

  await updateDoc(doc(db, "circles", circleId), {
    members: circleData.members.filter(id => id !== uid),
    admins: circleData.admins.filter(id => id !== uid)
  });

  circleData.members = circleData.members.filter(id => id !== uid);
  circleData.admins = circleData.admins.filter(id => id !== uid);

  renderMembers();
}

/* GLOBAL */
window.promoteToAdmin = promoteToAdmin;
window.removeMember = removeMember;
window.demoteFromAdmin = demoteFromAdmin;

