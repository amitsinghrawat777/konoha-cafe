import { createContext, useContext, useState, useEffect } from "react";
import api from "../utils/api";
import { auth } from "../utils/firebase";
import { onAuthStateChanged, signOut as firebaseSignOut } from "firebase/auth";
import toast from "react-hot-toast";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Pre-hydrate from cache so the UI has something to render while we verify
    const savedUser = localStorage.getItem("serveos_user");
    if (savedUser) {
      try { setUser(JSON.parse(savedUser)); } catch { /* ignore corrupt cache */ }
    }

    const syncWithBackend = async (firebaseUser) => {
      try {
        const firebaseToken = await firebaseUser.getIdToken(true);
        api.defaults.headers.common["Authorization"] = `Bearer ${firebaseToken}`;

        const res = await api.post("/auth/sync", {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          name: firebaseUser.displayName,
          avatar: firebaseUser.photoURL,
        });

        if (res.data.success) {
          const tokenToStore = res.data.token || firebaseToken;
          localStorage.setItem("serveos_token", tokenToStore);
          localStorage.setItem("serveos_user", JSON.stringify(res.data.user));
          setUser(res.data.user); // <-- user state populated
          api.defaults.headers.common["Authorization"] = `Bearer ${tokenToStore}`;
          toast.success('Welcome back!');
          return true;
        }

        throw new Error("Backend sync failed");
      } catch (error) {
        console.error("Backend sync failed:", error);
        toast.error("Login succeeded but server sync failed. Please try again.");

        await firebaseSignOut(auth);
        localStorage.removeItem("serveos_token");
        localStorage.removeItem("serveos_user");
        setUser(null);
        delete api.defaults.headers.common["Authorization"];
        return false;
      }
    };

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setLoading(true); // Start loading indicator during sync
        await syncWithBackend(firebaseUser);
        // setLoading(false) MUST be the last thing that happens
        setLoading(false);
      } else {
        if (!window.__PLAYWRIGHT_TEST_MODE__) {
          localStorage.removeItem("serveos_token");
          localStorage.removeItem("serveos_user");
          setUser(null);
          delete api.defaults.headers.common["Authorization"];
        }
        setLoading(false); // <-- also last here
      }
    });

    return () => unsubscribe();
  }, []);

  const login = () => {
    // login is now handled via Firebase components naturally, 
    // AuthContext will be updated via onAuthStateChanged side-effect
  };

  const logout = async () => {
    await firebaseSignOut(auth);
    localStorage.removeItem("serveos_token");
    localStorage.removeItem("serveos_user");
    setUser(null);
  };

  const updateUser = (data) => {
    const updated = { ...user, ...data };
    setUser(updated);
    localStorage.setItem("serveos_user", JSON.stringify(updated));
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);