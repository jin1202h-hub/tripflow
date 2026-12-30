// TRIPFLOW Firebase Auth + Firestore integration (Firebase Spark compatible).
import { firebaseConfig } from "./firebase-config.js";

const [{ initializeApp }, { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged },
       { getFirestore, doc, setDoc, getDoc }] = await Promise.all([
  import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),
  import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js"),
  import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js")
]);

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();

window.TripflowAuth = {
  enabled: true,
  get currentUser() { return auth.currentUser; },
  signIn: async () => {
    provider.setCustomParameters({ prompt: "select_account" });
    await signInWithRedirect(auth, provider);
    return null;
  },
  completeRedirect: () => getRedirectResult(auth),
  signOut: () => signOut(auth),
  onChange: (fn) => onAuthStateChanged(auth, fn)
};
window.TripflowCloud = {
  enabled: true,
  save: async (data) => {
    const user = auth.currentUser;
    if (!user) return false;
    await setDoc(doc(db, "users", user.uid, "workspace", "main"), {
      data,
      updatedAt: Date.now()
    });
    return true;
  },
  load: async () => {
    const user = auth.currentUser;
    if (!user) return null;
    const snapshot = await getDoc(doc(db, "users", user.uid, "workspace", "main"));
    return snapshot.exists() ? snapshot.data().data : null;
  }
};

window.dispatchEvent(new Event("tripflow-auth-ready"));

getRedirectResult(auth).catch((error) => {
  console.error("TRIPFLOW Google redirect sign-in failed:", error);
});

onAuthStateChanged(auth, (user) => {
  window.dispatchEvent(new CustomEvent("tripflow-auth-change", {
    detail: user ? { uid: user.uid, displayName: user.displayName || user.email || "사용자", email: user.email } : null
  }));
});
