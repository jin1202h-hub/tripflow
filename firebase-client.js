// Optional Firebase integration. Leave placeholders until a Firebase Spark web app is configured.
import { firebaseConfig } from "./firebase-config.js";
const ready = firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith("YOUR_") && firebaseConfig.projectId && !firebaseConfig.projectId.startsWith("YOUR_");
if (!ready) {
  window.TripflowCloud = { enabled:false, save:()=>Promise.resolve(false) };
  window.TripflowAuth = { enabled:false };
} else {
  const [{initializeApp},{getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged},{getFirestore,doc,setDoc,getDoc}] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js")
  ]);
  const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),provider=new GoogleAuthProvider();
  window.TripflowAuth={enabled:true,signIn:()=>signInWithPopup(auth,provider),signOut:()=>signOut(auth),onChange:fn=>onAuthStateChanged(auth,fn)};
  window.TripflowCloud={enabled:true,save:async data=>{if(!auth.currentUser)return false;await setDoc(doc(db,"users",auth.currentUser.uid,"workspace","main"),{data,updatedAt:Date.now()});return true;},load:async()=>{if(!auth.currentUser)return null;const s=await getDoc(doc(db,"users",auth.currentUser.uid,"workspace","main"));return s.exists()?s.data().data:null;}};
}
