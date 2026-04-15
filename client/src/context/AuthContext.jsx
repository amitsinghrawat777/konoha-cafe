import { createContext, useContext, useState, useEffect } from "react";
import api, { setAccessToken, getAccessToken } from "../utils/api";
import { auth } from "../utils/firebase";
import { onAuthStateChanged, signOut as firebaseSignOut } from "firebase/auth";
import toast from "react-hot-toast";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Initialize with any local user data if refresh token might still be valid
  useEffect(() => {
    const savedUser = localStorage.getItem("serveos_user");
    if (savedUser) {
      try { setUser(JSON.parse(savedUser)); } catch { /* ignore corrupt cache */ }
    }

    const syncWithBackend = async (firebaseUser) => {
      try {
        const firebaseToken = await firebaseUser.getIdToken(true);
        setAccessToken(firebaseToken); // temporary token to allow /sync call

        const res = await api.post("/auth/sync", {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          name: firebaseUser.displayName,
          avatar: firebaseUser.photoURL,
        });

        if (res.data.success) {
          setAccessToken(res.data.token); // Custom Backend JWT
          localStorage.setItem("serveos_user", JSON.stringify(res.data.user));
          setUser(res.data.user);
          toast.success('Welcome back!');
          return true;
        }

        throw new Error("Backend sync failed");
      } catch (error) {
        console.error("Backend sync failed:", error);
        if (error.response?.status === 403) {
          toast.error(error.response.data?.message || "Account pending approval. Please contact an admin.");
        } else {
          toast.error("Login succeeded but server sync failed. Please try again.");
        }

        await firebaseSignOut(auth);
        setAccessToken(null);
        localStorage.removeItem("serveos_user");
        setUser(null);
        return false;
      }
    };

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setLoading(true);
        // Only run sync on login or if we don't have our own access token loaded via API interceptor yet
        if (!getAccessToken()) {
          await syncWithBackend(firebaseUser);
        }
        setLoading(false);
      } else {
        if (!window.__PLAYWRIGHT_TEST_MODE__) {
          setAccessToken(null);
          localStorage.removeItem("serveos_user");
          setUser(null);
          // Only clear cookies by explicit logout or on next /refresh fail
        }
        setLoading(false);
      }
    });

    // Try an initial token refresh when app mounts to see if session is still alive
    const initSession = async () => {
      try {
        const res = await api.post("/auth/refresh");
        if (res.data.success && res.data.token) {
          setAccessToken(res.data.token);
        }
      } catch (err) {
        if (err.response?.status === 403) {
          // Force active firebase users out if their refresh token died via role demotion
          await firebaseSignOut(auth);
        }
        // If refresh fails on mount and no firebase connection, clear user cache
        if (!auth.currentUser) {
          localStorage.removeItem("serveos_user");
          setUser(null);
        }
      } finally {
        setLoading(false);
      }
    };

    initSession();
    return () => unsubscribe();
  }, []);

  const login = () => {
    // login is handled via Firebase UI, triggering onAuthStateChanged
  };

  const logout = async () => {
    await firebaseSignOut(auth);
    await api.post("/auth/logout").catch(() => {}); // Clear HTTP cookie on backend
    setAccessToken(null);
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