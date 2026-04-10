import { createContext, useContext, useState, useEffect } from "react";
import api from "../utils/api";
import { auth } from "../utils/firebase";
import { onAuthStateChanged, signOut as firebaseSignOut } from "firebase/auth";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem("serveos_user");
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setLoading(true); // Prevent Route guard bounce while we sync MongoDB!
        try {
          const token = await firebaseUser.getIdToken(true); // Force refresh to ensure token is valid
          localStorage.setItem("serveos_token", token);

          // Refresh our API headers before syncing
          api.defaults.headers.common["Authorization"] = `Bearer ${token}`;

          // Sync with MongoDB mapping
          const res = await api.post("/auth/sync");
          const u = res.data.user;
          localStorage.setItem("serveos_user", JSON.stringify(u));
          setUser(u);
        } catch (error) {
          console.error("Firebase sync error (logging out locally to prevent ghost state):", error);
          // If the backend fails to sync (e.g. timeout or rejected token), sign out of Firebase
          await firebaseSignOut(auth);
          localStorage.removeItem("serveos_token");
          localStorage.removeItem("serveos_user");
          setUser(null);
          delete api.defaults.headers.common["Authorization"];
        }
      } else {
        if (!window.__PLAYWRIGHT_TEST_MODE__) {
          localStorage.removeItem("serveos_token");
          localStorage.removeItem("serveos_user");
          setUser(null);
          delete api.defaults.headers.common["Authorization"];
        }
      }
      setLoading(false);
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