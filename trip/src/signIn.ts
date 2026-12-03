import { GoogleAuthProvider, signInWithPopup, signInWithRedirect, type Auth } from "firebase/auth";

// The installed app (standalone) can't rely on popups, notably on iOS, so it redirects; a browser tab keeps the popup.
export const signInMethod = (standalone: boolean) => (standalone ? "redirect" : "popup");

// Google sign-in by the method the display mode calls for. A redirect's result is read by getRedirectResult at startup (App).
export function googleSignIn(auth: Auth, { selectAccount = false } = {}) {
  const provider = new GoogleAuthProvider();
  if (selectAccount) provider.setCustomParameters({ prompt: "select_account" });
  const standalone = matchMedia("(display-mode: standalone)").matches;
  return signInMethod(standalone) === "redirect" ? signInWithRedirect(auth, provider) : signInWithPopup(auth, provider);
}
