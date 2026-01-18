import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  orderBy,
  deleteDoc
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

/* STATE */
let currentUserId = null;
let isAdmin = false;
let isMember = false;
let circleData = null;

/* CIRCLE ID — FIXED */
const circleId = new URLSearchParams(window.location.search).get("circleId");
if (!circleId) {
  window.location.href = "circles.html";
}

/* ELEMENTS */
const postTitle = document.getElementById("post-title");
const postText = document.getElementById("post-text");
const postBtn = document.getElementById("post-btn");
const postsDiv = document.getElementById("posts");
const postImageInput = document.getElementById("post-image-input");
const postImagePreview = document.getElementById("post-image-preview");
const circleTop = document.getElementById("circle-top");

let postImageBase64 = "";

/* USER CACHE */
const userCache = {};
async function getUser(uid) {
  if (userCache[uid]) return userCache[uid];
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return null;
  userCache[uid] = snap.data();
  return userCache[uid];
}

function formatTime(ts) {
  return ts?.toDate ? ts.toDate().toLocaleString() : "";
}

/* AUTH */
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  currentUserId = user.uid;

  /* LOAD CIRCLE */
  const circleSnap = await getDoc(doc(db, "circles", circleId));
  if (!circleSnap.exists()) {
    window.location.href = "circles.html";
    return;
  }

  circleData = circleSnap.data();
  isAdmin = circleData.admins?.includes(currentUserId);
  isMember = circleData.members?.includes(currentUserId);

  /* PRIVATE CIRCLE GUARD */
  if (circleData.visibility === "private" && !isMember) {
    alert("You can’t view posts of a private circle.");
    window.location.href = `circle-landing.html?circleId=${circleId}`;
    return;
  }

  /* PUBLIC BUT NOT MEMBER → READ ONLY */
  if (!isMember) {
    circleTop.style.display="none";
  }

  await loadPosts();

  postImageInput.onchange = () => {
    const file = postImageInput.files[0];
    if (!file) return;

    if (file.size > 200 * 1024) {
      alert("Image must be under 200KB");
      postImageInput.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      postImageBase64 = reader.result;
      postImagePreview.src = postImageBase64;
      postImagePreview.style.display = "block";
    };
    reader.readAsDataURL(file);
  };

  postBtn.onclick = async () => {
    if (!postText.value.trim() && !postImageBase64 && !postTitle.value.trim()) return;

    await addDoc(collection(db, "circlePosts"), {
      circleId,
      userId: currentUserId,
      title: postTitle.value.trim() || null,
      text: postText.value.trim(),
      image: postImageBase64 || null,
      createdAt: new Date()
    });

    postTitle.value = "";
    postText.value = "";
    postImageBase64 = "";
    postImageInput.value = "";
    postImagePreview.style.display = "none";

    loadPosts();
  };
});

/* LOAD POSTS */
async function loadPosts() {
  postsDiv.innerHTML = "Loading...";

  const q = query(
    collection(db, "circlePosts"),
    where("circleId", "==", circleId),
    orderBy("createdAt", "desc")
  );

  const snapshot = await getDocs(q);
  postsDiv.innerHTML = "";

  if (snapshot.empty) {
    postsDiv.innerHTML = "<p>No posts yet.</p>";
    return;
  }

  for (const docSnap of snapshot.docs) {
    const p = docSnap.data();
    const user = await getUser(p.userId);

    const canDelete =
      p.userId === currentUserId || isAdmin;

    postsDiv.innerHTML += `
      <div
        onclick="openPost('${docSnap.id}')"
        class="postcards"
      >
        <div style="display:flex; justify-content:space-between;">
          <div style="display:flex; gap:10px;">
            <img
              src="${user?.profilePic || "https://via.placeholder.com/40"}"
              style="width:40px;height:40px;border-radius:50%;object-fit:cover;"
            />
            <div>
              <strong>${user?.name ||user?.name|| "Anonymous"}</strong><br>
              <small style="color:gray;">${formatTime(p.createdAt)}</small>
            </div>
          </div>

          ${
            canDelete
              ? `<button
                   onclick="deletePost(event, '${docSnap.id}')"
                   style="color:red;"
                 >Delete</button>`
              : ""
          }
        </div>
        ${
          p.title
            ? `<h4 style="margin:6px 0;">${p.title}</h4>`
            : ""
        }

        ${
          p.image
            ? `<img src="${p.image}" style="max-width:100%; border-radius:8px; margin-top:8px;">`
            : ""
        }

        <p style="
          margin-top:8px;
          white-space:pre-wrap;
          word-break:break-word;
        ">${p.text}</p>
      </div>
    `;
  }
}

/* DELETE POST */
async function deletePost(e, postId) {
  e.stopPropagation();
  if (!confirm("Delete this post?")) return;

  await deleteDoc(doc(db, "circlePosts", postId));
  loadPosts();
}

/* OPEN INDIVIDUAL POST */
function openPost(postId) {
  if (!isMember) {
    alert("Join this circle to view individual posts.");
    return;
  }
  window.location.href = `circle-post.html?postId=${postId}`;
}

window.openPost = openPost;
window.deletePost = deletePost;
