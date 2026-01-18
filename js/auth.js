import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js"; 
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js"; 
import {
  getFirestore,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js"; 

const firebaseConfig = {
  apiKey: "AIzaSyDaZsF_9hY5fZsGZd-XzHY5J3DLkL8BdWM",
  authDomain: "mindbridge-c3ba0.firebaseapp.com",
  projectId: "mindbridge-c3ba0",
  storageBucket: "mindbridge-c3ba0.firebasestorage.app",
  messagingSenderId: "1030675571490",
  appId: "1:1030675571490:web:79ca84b2327e2d59293b7b"
}; 

// Init 
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app); 

// Elements 
const showSignup = document.getElementById("show-signup");
const showLogin = document.getElementById("show-login");

const signupForm = document.getElementById("signup-form");
const loginForm = document.getElementById("login-form");

const signupBtn = document.getElementById("signup-btn");
const loginBtn = document.getElementById("login-btn");

const signupBackBtn = document.getElementById("signup-back-btn");
const loginBackBtn = document.getElementById("login-back-btn");

// Reset to initial view
function resetView() {
  signupForm.style.display = "none";
  loginForm.style.display = "none";
}

showSignup.addEventListener("click", () => {
  signupForm.style.display = "block";
  loginForm.style.display = "none";
});

// 🔹 Show login
showLogin.addEventListener("click", () => {
  loginForm.style.display = "block";
  signupForm.style.display = "none";
});

signupBackBtn.addEventListener("click", resetView);
loginBackBtn.addEventListener("click", resetView);
// SIGN UP
signupBtn.addEventListener("click", async () => {
  const email = document.getElementById("signup-email").value;
  const password = document.getElementById("signup-password").value;

  if (!email || !password) {
    alert("Please fill all fields");
    return;
  }

  try {
    await createUserWithEmailAndPassword(auth, email, password);
    window.location.href = "profile.html";
  } catch (err) {
    alert(err.message);
  }
});
// LOGIN
loginBtn.addEventListener("click", async () => {
  const email = document.getElementById("login-email").value;
  const password = document.getElementById("login-password").value;

  if (!email || !password) {
    alert("Please fill all fields");
    return;
  }

  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const user = cred.user;
    const userRef = doc(db, "users", user.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists() || !userSnap.data().name) {
      window.location.href = "profile.html";
    } else {
      window.location.href = "dashboard.html";
    }
  } catch (err) {
    alert(err.message);
  }
});


