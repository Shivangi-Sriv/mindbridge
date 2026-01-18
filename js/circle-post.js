import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  collection,
  addDoc,
  query,
  where,
  orderBy,
  getDocs,
  updateDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { deleteDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

/* ================= FIREBASE ================= */
const firebaseConfig = {
  apiKey: "AIzaSyDaZsF_9hY5fZsGZd-XzHY5J3DLkL8BdWM",
  authDomain: "mindbridge-c3ba0.firebaseapp.com",
  projectId: "mindbridge-c3ba0"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

/* ================= STATE ================= */
let currentUser = null;
let postOwnerId = null;
let isAdmin = false;
let isEditingPost = false;


/* ================= GET POST ID ================= */
const postId = new URLSearchParams(window.location.search).get("postId");

/* ================= ELEMENTS ================= */
const postDiv = document.getElementById("post");
const commentInput = document.getElementById("comment-text");
const commentBtn = document.getElementById("comment-btn");
const commentsDiv = document.getElementById("comments");

/* ================= TIME FORMAT ================= */
function formatTime(ts) {
  if (!ts?.toDate) return "";

  const diff = Date.now() - ts.toDate().getTime();
  const mins = Math.floor(diff / 60000);

  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;

  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;

  const days = Math.floor(hrs / 24);
  return `${days} day${days > 1 ? "s" : ""} ago`;
}

/* ================= AUTH ================= */
onAuthStateChanged(auth, async (user) => {
  if (!user || !postId) {
    postDiv.innerText = "Invalid access";
    return;
  }

  currentUser = user;

  await loadPost();
  await loadComments();

  commentBtn.onclick = postComment;
});

/* ================= LOAD POST ================= */
async function loadPost() {
  const snap = await getDoc(doc(db, "circlePosts", postId));
  if (!snap.exists()) {
    postDiv.innerText = "Post not found";
    return;
  }

  const p = snap.data();
  postOwnerId = p.userId;

  const userSnap = await getDoc(doc(db, "users", p.userId));
  const author = userSnap.exists() ? userSnap.data() : null;

  if (p.circleId) {
    const circleSnap = await getDoc(doc(db, "circles", p.circleId));
    if (circleSnap.exists()) {
      isAdmin = circleSnap.data().admins?.includes(currentUser.uid);
    }
  }
  postDiv.innerHTML = `
    <div style="border:1px solid #ccc; padding:14px; border-radius:8px;">

      <div style="display:flex; justify-content:space-between; align-items:flex-start;">
        <div style="display:flex; gap:10px;">
          <img
            src="${author?.profilePic || "https://via.placeholder.com/40"}"
            style="width:40px;height:40px;border-radius:50%;object-fit:cover;"
          />
          <div>
            <strong>${author?.name || "Anonymous"}</strong><br>
            <small style="color:gray">${formatTime(p.createdAt)}</small>
          </div>
        </div>

        ${
          currentUser.uid === postOwnerId
            ? `<button
                style="background:none;border:none;cursor:pointer;"
                onclick="enablePostEdit()"
              >Edit</button>`
            : ""
        }
      </div>
      <div id="post-title-container">
        <h3 style="margin:10px 0 6px 0;">
          ${p.title || ""}
        </h3>
      </div>

      ${
        p.image
          ? `<img
              src="${p.image}"
              style="max-width:100%; border-radius:8px; margin:10px 0;"
            />`
          : ""
      }

      <div id="post-text-container">
        <p style="white-space:pre-wrap; word-break:break-word;">
          ${p.text}
        </p>
      </div>

    </div>
  `;

}


/* ================= POST COMMENT ================= */
async function postComment() {
  const text = commentInput.value.trim();
  if (!text) return;

  await addDoc(collection(db, "comments"), {
    postId,
    userId: currentUser.uid,
    text,
    createdAt: new Date()
  });

  if (currentUser.uid !== postOwnerId) {
    await addDoc(collection(db, "notifications"), {
      userId: postOwnerId,
      fromUserId: currentUser.uid,
      postId,
      type: "comment",
      text: "commented on your post",
      read: false,
      createdAt: new Date()
    });
  }

  commentInput.value = "";
  loadComments();
}

/* ================= LOAD COMMENTS ================= */
async function loadComments() {
  commentsDiv.innerHTML = "Loading comments...";

  const q = query(
    collection(db, "comments"),
    where("postId", "==", postId),
    orderBy("createdAt", "desc")
  );

  const snapshot = await getDocs(q);
  commentsDiv.innerHTML = "";

  if (snapshot.empty) {
    commentsDiv.innerHTML = "<p>No comments yet.</p>";
    return;
  }

  for (const d of snapshot.docs) {
    const c = d.data();
    const uSnap = await getDoc(doc(db, "users", c.userId));
    const u = uSnap.exists() ? uSnap.data() : null;

    const canDelete =
      c.userId === currentUser.uid ||
      postOwnerId === currentUser.uid ||
      isAdmin;

    const canEdit = c.userId === currentUser.uid;

    commentsDiv.innerHTML += `
      <div style="margin-bottom:12px">

        <div style="display:flex; justify-content:space-between;">
          <div style="display:flex;gap:8px">
            <img
              src="${u?.profilePic || "https://via.placeholder.com/30"}"
              style="width:30px;height:30px;border-radius:50%"
            />
            <div>
              <strong>${u?.name || "Anonymous"}</strong><br>
              <small style="color:gray">${formatTime(c.createdAt)}</small>
            </div>
          </div>

          <div>
            ${
              canEdit
                ? `<button
                    style="background:none;border:none;cursor:pointer;margin-right:8px;"
                    onclick="enableEditComment('${d.id}', \`${c.text.replace(/`/g, "\\`")}\`)"
                  >Edit</button>`
                : ""
            }
            ${
              canDelete
                ? `<button
                    style="color:red;background:none;border:none;cursor:pointer;"
                    onclick="deleteComment(event,'${d.id}')"
                  >Delete</button>`
                : ""
            }
          </div>
        </div>

        <div id="comment-text-${d.id}">
          <p style="margin:4px 0 0 38px; white-space:pre-wrap; word-break:break-word;">
            ${c.text}
          </p>
        </div>
      </div>
    `;
  }
}

/* ================= EDIT COMMENT ================= */
function enableEditComment(commentId, oldText) {
  const el = document.getElementById(`comment-text-${commentId}`);
  el.innerHTML = `
    <textarea id="edit-input-${commentId}" rows="3" style="width:100%;">${oldText}</textarea>
    <div style="margin-top:6px;">
      <button onclick="saveEditedComment('${commentId}')">Save</button>
      <button onclick="cancelEditComment()">Cancel</button>

    </div>
  `;
}
function cancelEditComment() {
  loadComments();
}
window.cancelEditComment = cancelEditComment;


async function saveEditedComment(commentId) {
  const input = document.getElementById(`edit-input-${commentId}`);
  const newText = input.value.trim();

  if (!newText) {
    alert("Comment cannot be empty");
    return;
  }

  await updateDoc(doc(db, "comments", commentId), {
    text: newText,
    editedAt: new Date()
  });

  loadComments();
}

/* ================= DELETE COMMENT ================= */
async function deleteComment(e, commentId) {
  e.stopPropagation();
  if (!confirm("Delete this comment?")) return;

  await deleteDoc(doc(db, "comments", commentId));
  loadComments();
}

window.deleteComment = deleteComment;
window.enableEditComment = enableEditComment;
window.saveEditedComment = saveEditedComment;
// * ================= BACK ================= */
document.getElementById("back-btn").onclick = () => {
  history.back();
};
function enablePostEdit() {
  if (isEditingPost) return;
  isEditingPost = true;

  // const container = document.getElementById("post-text-container");
  // const oldText = container.innerText;
  const titleContainer = document.getElementById("post-title-container");
  const textContainer = document.getElementById("post-text-container");

  const oldTitle = titleContainer.innerText;
  const oldText = textContainer.innerText;
  titleContainer.innerHTML = `
    <input
      id="edit-post-title"
      type="text"
      value="${oldTitle}"
      style="width:100%; margin-bottom:8px;"
    />
  `;

  textContainer.innerHTML = `
    <textarea
      id="edit-post-input"
      rows="4"
      style="width:100%;"
    >${oldText}</textarea>

    <div style="margin-top:8px;">
      <button onclick="savePostEdit()">Save</button>
      <button onclick="cancelPostEdit()">Cancel</button>
      <p style="color:gray;font-size:12px;">
        Image cannot be edited
      </p>
    </div>
  `;
}

async function savePostEdit() {
  const newTitle = document.getElementById("edit-post-title").value.trim();
  const newText = document.getElementById("edit-post-input").value.trim();

  if (!newTitle || !newText) {
    alert("Title and text cannot be empty");
    return;
  }

  await updateDoc(doc(db, "circlePosts", postId), {
    title: newTitle,
    text: newText,
    editedAt: new Date()
  });

  isEditingPost = false;
  loadPost(); // reload updated post
}

function cancelPostEdit() {
  isEditingPost = false;
  loadPost();
}

window.enablePostEdit = enablePostEdit;
window.savePostEdit = savePostEdit;
window.cancelPostEdit = cancelPostEdit;
