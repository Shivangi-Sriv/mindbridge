import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getFirestore,
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  setDoc,
  arrayUnion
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
  window.location.href = "circles.html";
}

/* ELEMENT */
const requestsDiv = document.getElementById("join-requests");

/* AUTH */
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  // Admin check
  const circleSnap = await getDoc(doc(db, "circles", circleId));
  if (!circleSnap.exists()) {
    window.location.href = "circles.html";
    return;
  }

  const circle = circleSnap.data();
  if (!circle.admins?.includes(user.uid)) {
    alert("Not authorized");
    window.location.href = `circle-landing.html?circleId=${circleId}`;
    return;
  }

  loadJoinRequests();
});

/* LOAD JOIN REQUESTS */
async function loadJoinRequests() {
  requestsDiv.innerHTML = "Loading...";

  const q = query(
    collection(db, "circleJoinRequests"),
    where("circleId", "==", circleId),
    where("status", "==", "pending")
  );

  const snap = await getDocs(q);

  if (snap.empty) {
    requestsDiv.innerHTML = "<p>No pending join requests.</p>";
    return;
  }

  requestsDiv.innerHTML = "";

  for (const docSnap of snap.docs) {
    const req = docSnap.data();
    const userSnap = await getDoc(doc(db, "users", req.userId));
    const user = userSnap.exists() ? userSnap.data() : null;

    requestsDiv.innerHTML += `
      <div class="request-card">
        <strong>${user?.name || "Unknown User"}</strong>
        <p>requested to join your circle</p>

        <div class="request-actions">
          <button onclick="approveRequest('${docSnap.id}', '${req.userId}')">
            Approve
          </button>
          <button onclick="rejectRequest('${docSnap.id}')">
            Reject
          </button>
        </div>
      </div>
    `;
  }
}

/* APPROVE */
async function approveRequest(requestId, userId) {
  // Add member
  await updateDoc(doc(db, "circles", circleId), {
    members: arrayUnion(userId)
  });

  // Update request
  await updateDoc(doc(db, "circleJoinRequests", requestId), {
    status: "approved"
  });

  loadJoinRequests();
}

/* REJECT */
async function rejectRequest(requestId) {
  await updateDoc(doc(db, "circleJoinRequests", requestId), {
    status: "rejected"
  });

  loadJoinRequests();
}

/* GLOBALS */
window.approveRequest = approveRequest;
window.rejectRequest = rejectRequest;
