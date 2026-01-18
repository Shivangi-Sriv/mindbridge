import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  getFirestore,
  collection,
  query,
  where,
  orderBy,
  getDocs,
  updateDoc,
  doc,
  getDoc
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

/* ================= ELEMENT ================= */
const container = document.getElementById("notifications");

/* ================= AUTH ================= */
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    container.innerHTML = "<p>Please log in</p>";
    return;
  }

  const q = query(
    collection(db, "notifications"),
    where("userId", "==", user.uid),
    orderBy("createdAt", "desc")
  );

  const snapshot = await getDocs(q);

  if (snapshot.empty) {
    container.innerHTML = "<p>No notifications 🎉</p>";
    return;
  }

  container.innerHTML = "";

  for (const docSnap of snapshot.docs) {
    const n = docSnap.data();

    /* 🔹 fetch commenter profile */
    let name = "Someone";
    let pic = "https://via.placeholder.com/40";

    if (n.fromUserId) {
      const userSnap = await getDoc(doc(db, "users", n.fromUserId));
      if (userSnap.exists()) {
        const u = userSnap.data();
        name = u.name || name;
        pic = u.profilePic || pic;
      }
    }

    container.innerHTML += `
      <div
        onclick="openNotification('${docSnap.id}', '${n.postId}')"
        style="
          display:flex;
          align-items:center;
          gap:12px;
          border:1px solid #ddd;
          padding:12px;
          margin-bottom:10px;
          border-radius:10px;
          cursor:pointer;
          background:${n.read ? "#ffffff" : "#eef2ff"};
        "
      >
        <img
          src="${pic}"
          style="
            width:40px;
            height:40px;
            border-radius:50%;
            object-fit:cover;
            flex-shrink:0;
          "
        />

        <div>
          <p style="margin:0;">
            <strong>${name}</strong> ${n.text}
          </p>
        </div>
      </div>
    `;

    /* mark as read */
    if (!n.read) {
      await updateDoc(doc(db, "notifications", docSnap.id), {
        read: true
      });
    }
  }
});

/* ================= OPEN ================= */
window.openNotification = async function (notifId, postId) {
  await updateDoc(doc(db, "notifications", notifId), {
    read: true
  });

  window.location.href = `circle-post.html?postId=${postId}`;
};

