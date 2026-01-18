import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { onSnapshot } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

import {
  getFirestore,
  collection,
  query,
  where,
  getDocs,
  orderBy
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDaZsF_9hY5fZsGZd-XzHY5J3DLkL8BdWM",
  authDomain: "mindbridge-c3ba0.firebaseapp.com",
  projectId: "mindbridge-c3ba0"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const notifCountEl = document.getElementById("notif-count");
const bellEl = document.getElementById("notification-bell");
const moodAlertEl = document.getElementById("mood-alert");
const feedEl = document.getElementById("dashboard-feed");
const recommendedCirclesEl = document.getElementById("recommended-circles");


/* AUTH */
onAuthStateChanged(auth, async (user) => {
  if (!user) return;

  await checkTodayMood(user.uid);
  listenToUnreadNotifications(user.uid);
  loadRecommendedCircles(user.uid); 
  loadDashboardFeed(user.uid);
});

/* MOOD */
async function checkTodayMood(uid) {
  const q = query(
    collection(db, "moods"),
    where("userId", "==", uid),
    where("date", "==", new Date().toISOString().slice(0, 10))
  );

  const snap = await getDocs(q);
  moodAlertEl.style.display = snap.empty ? "block" : "none";
}

/* NAV */
bellEl.onclick = () => {
  window.location.href = "notifications.html";
};

/* NOTIFICATION COUNT */
function listenToUnreadNotifications(uid) {
  const q = query(
    collection(db, "notifications"),
    where("userId", "==", uid),
    where("read", "==", false)
  );

  onSnapshot(q, (snapshot) => {
    if (snapshot.empty) {
      notifCountEl.style.display = "none";
    } else {
      notifCountEl.style.display = "inline-block";
      notifCountEl.innerText = snapshot.size;
    }
  });
}

/*DASHBOARD FEED*/
async function loadDashboardFeed(uid) {
  feedEl.innerHTML = "Loading feed...";

  const feedItems = [];

  // CIRCLE POSTS
  const circlesSnap = await getDocs(
    query(collection(db, "circles"), where("members", "array-contains", uid))
  );

  const circleIds = circlesSnap.docs.map(d => d.id);

  if (circleIds.length) {
    const postsSnap = await getDocs(
      query(
        collection(db, "circlePosts"),
        where("circleId", "in", circleIds),
        orderBy("createdAt", "desc")
      )
    );

    postsSnap.docs.forEach(d => {
      feedItems.push({
        type: "circle",
        id: d.id,
        ...d.data()
      });
    });
  }

  // PUBLIC JOURNALS
  const journalSnap = await getDocs(
    query(
      collection(db, "journals"),
      where("visibility", "==", "public"),
      orderBy("createdAt", "desc")
    )
  );

  journalSnap.docs.forEach(d => {
    const j = d.data();
    feedItems.push({
      type: "journal",
      id: d.id,
      userId: j.userId,
      title: j.title,
      text: j.body,
      createdAt: j.createdAt
    });
  });

  // PUBLIC MOODS
  const moodSnap = await getDocs(
    query(
      collection(db, "moods"),
      where("visibility", "==", "public"),
      orderBy("createdAt", "desc")
    )
  );

  moodSnap.docs.forEach(d => {
    const m = d.data();
    feedItems.push({
      type: "mood",
      id: d.id,
      userId: m.userId,
      title: "MOOD UPDATE:",
      text: `${m.mood.toUpperCase()} DAY`,
      createdAt: m.createdAt
    });
  });


  if (!feedItems.length) {
    feedEl.innerHTML = "<p>No activity yet.</p>";
    return;
  }
  // SORT BY DATE
  feedItems.sort((a, b) => {
    const ta = a.createdAt?.seconds || a.createdAt?.getTime() / 1000;
    const tb = b.createdAt?.seconds || b.createdAt?.getTime() / 1000;
    return tb - ta;
  });

  // RENDER
  feedEl.innerHTML = "";

  for (const post of feedItems) {
    const userSnap = await getDocs(
      query(collection(db, "users"), where("uid", "==", post.userId))
    );

    const userData = userSnap.docs[0]?.data() || {};
    const username = userData.displayName || "User";
    const avatar = userData.profilePic || "";

    const time = post.createdAt?.seconds
      ? new Date(post.createdAt.seconds * 1000).toLocaleString()
      : new Date(post.createdAt).toLocaleString();

    let meta = "";
    let click = "";

    if (post.type === "circle") {
      const circleSnap = await getDocs(
        query(collection(db, "circles"), where("__name__", "==", post.circleId))
      );
      const circleName = circleSnap.docs[0]?.data()?.title || "Circle";
      meta = `${circleName} • ${time}`;
      click = `onclick="openCircleFeed('${post.circleId}')"`;
    } else if (post.type === "journal") {
    meta = `<span class="public-journal-badge">PUBLIC JOURNAL</span> • ${time}`;
    click = `onclick="openPosts('${post.userId}')"`
  } else if (post.type === "mood") {
    meta = `<span class="public-mood-badge">PUBLIC MOOD</span> • ${time}`;
    click = `onclick="openPosts('${post.userId}')"`
  }

    feedEl.innerHTML += `
      <div class="feed-card" ${click}>
        <div class="feed-header">
          <img src="${avatar}" class="feed-avatar">
          <div>
            <strong>${username}</strong>
            <div class="feed-meta">${meta}</div>
          </div>
        </div>

        <h4>${post.title || ""}</h4>
        ${
          post.image
            ? `<img src="${post.image}" class="feed-image">`
            : ""
        }
        <p style="white-space:pre-wrap;word-break:break-word;">
          ${post.text || ""}
        </p>
      </div>
    `;
  }
}
// HELPERS
window.openCircleFeed = function (circleId) {
  window.location.href = `circle-feed.html?circleId=${circleId}`;
};
window.openCircleLanding = function (circleId) {
  window.location.href = `circle-landing.html?circleId=${circleId}`;
};
window.openPosts = function (userId) {
  window.location.href = `posts.html?userId=${userId}`;
};

/* RECOMMENDED CIRCLES */
async function loadRecommendedCircles(uid) {
  if (!recommendedCirclesEl) return;

  // Get user interests
  const userSnap = await getDocs(
    query(collection(db, "users"), where("uid", "==", uid))
  );

  if (userSnap.empty) return;

  const userData = userSnap.docs[0].data();
  const interests = (userData.interests || []).map(i => i.toLowerCase());

  if (!interests.length) {
    recommendedCirclesEl.innerHTML = "<p>No recommendations yet.</p>";
    return;
  }

  // Get all circles
  const circlesSnap = await getDocs(collection(db, "circles"));

  const matches = [];

  circlesSnap.forEach(docSnap => {
    const c = docSnap.data();
    const tags = (c.tags || []).map(t => t.toLowerCase());

    const overlap = tags.some(tag => interests.includes(tag));

    if (overlap) {
      matches.push({
        id: docSnap.id,
        ...c
      });
    }
  });

  if (!matches.length) {
    recommendedCirclesEl.innerHTML = "<p>No recommendations yet.</p>";
    return;
  }

  // Render
  recommendedCirclesEl.innerHTML = "";

  matches.slice(0, 6).forEach(c => {
    recommendedCirclesEl.innerHTML += `
      <div class="circle-card" onclick="openCircleLanding('${c.id}')">
        ${
          c.profilePic
            ? `<img src="${c.profilePic}">`
            : `<div class="circle-placeholder"></div>`
        }
        <div class="circle-title">${c.title}</div>
      </div>
    `;
  });
}
