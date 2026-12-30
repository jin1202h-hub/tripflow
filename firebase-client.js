// TRIPFLOW Firebase Auth + Firestore integration (Firebase Spark compatible).
import { firebaseConfig } from "./firebase-config.js";

try {
  const [{ initializeApp }, { getAuth, GoogleAuthProvider, signInWithRedirect, signInWithPopup, getRedirectResult, signInAnonymously, signOut, onAuthStateChanged }, { getFirestore, doc, setDoc, getDoc }] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js")
  ]);
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  window.TripflowAuthDiagnostics = {
    status: "ready",
    hostname: location.hostname,
    authDomain: firebaseConfig.authDomain,
    projectId: firebaseConfig.projectId,
    lastError: null
  };
  window.TripflowAuth = {
    enabled: true,
    get currentUser() { return auth.currentUser; },
    signIn: async () => {
      sessionStorage.setItem("tripflow-login-pending", "1");
      try {
        // Popup is initiated directly by the user's tap; this avoids mobile redirect loops.
        const result = await signInWithPopup(auth, provider);
        sessionStorage.removeItem("tripflow-login-pending");
        return result;
      } catch (popupError) {
        window.TripflowAuthDiagnostics.lastError = { code: popupError?.code, message: popupError?.message };
        const redirectFallbackCodes = ["auth/popup-blocked", "auth/operation-not-supported-in-this-environment", "auth/cancelled-popup-request"];
        if (redirectFallbackCodes.includes(popupError?.code)) {
          await signInWithRedirect(auth, provider);
          return null;
        }
        sessionStorage.removeItem("tripflow-login-pending");
        throw popupError;
      }
    },
    signInAnonymous: async () => signInAnonymously(auth),
    signOut: () => signOut(auth),
    onChange: (fn) => onAuthStateChanged(auth, fn)
  };
  window.TripflowCloud = {
    enabled: true,
    save: async (data) => {
      const user = auth.currentUser;
      if (!user) return false;
      await setDoc(doc(db, "users", user.uid, "workspace", "main"), { data, updatedAt: Date.now() });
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
  try {
    const result = await getRedirectResult(auth);
    if (result?.user || auth.currentUser) sessionStorage.removeItem("tripflow-login-pending");
  } catch (error) {
    sessionStorage.removeItem("tripflow-login-pending");
    window.TripflowAuthDiagnostics.lastError = { code: error?.code, message: error?.message };
    window.dispatchEvent(new CustomEvent("tripflow-auth-error", { detail: { code: error?.code, message: error?.message } }));
  }
  onAuthStateChanged(auth, (user) => {
    if (user) sessionStorage.removeItem("tripflow-login-pending");
    window.dispatchEvent(new CustomEvent("tripflow-auth-change", {
      detail: user ? { uid: user.uid, displayName: user.displayName || user.email || (user.isAnonymous ? "익명 사용자" : "사용자"), email: user.email, isAnonymous: user.isAnonymous } : null
    }));
  });
} catch (error) {
  console.error("TRIPFLOW Firebase initialization failed:", error);
  window.TripflowAuthDiagnostics = { status: "failed", lastError: { code: error?.code, message: error?.message }, hostname: location.hostname };
  window.dispatchEvent(new CustomEvent("tripflow-auth-error", { detail: { code: error?.code || "auth/initialization-failed", message: error?.message || "Firebase 초기화 실패" } }));
  window.dispatchEvent(new Event("tripflow-auth-ready"));
}
