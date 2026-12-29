import { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import ChatWindow from "./components/chat/ChatWindow";
import ChatHeader from "./components/chat/ChatHeader";
import LoginScreen from "./components/auth/LoginScreen";
import {
  fetchConversation,
  fetchMessages,
  createNewConversation,
  deleteConversation,
  getModels,
  getCurrentUserApi,
  logoutApi,
} from "./api/client";
import DeleteConfirmModal from "./components/chat/DeleteConfirmModal";


export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("auth_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [authToken, setAuthToken] = useState(() => {
    try {
      return localStorage.getItem("auth_token") || "";
    } catch {
      return "";
    }
  });
  const [model, setModel] = useState(() => {
    try {
      return localStorage.getItem("selected_model") || "auto";
    } catch {
      return "auto";
    }
  });
  const [lastRoutedInfo, setLastRoutedInfo] = useState(null);
  const [models, setModels] = useState([]);
  const [modelsByProvider, setModelsByProvider] = useState({});
  const [selectedConversationId, setSelectedConversationId] = useState("");
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth > 768);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem("theme");
      if (saved) return saved === "dark";
      return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    } catch {
      return false;
    }
  });
  const [, setModelsLoaded] = useState(false);
  const [, setConversationsLoaded] = useState(false);
  const [initializationError, setInitializationError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null); // { id, title }
  const [isDeletingChat, setIsDeletingChat] = useState(false);

  const selectedConversation = conversations.find(
    (conversation) => conversation.id === selectedConversationId
  );
  const isTitled = Boolean(
    selectedConversation?.title && selectedConversation.title !== "New Chat"
  );

  /* ── Dark mode sync & toggle ── */
  useEffect(() => {
    try {
      document.documentElement.classList.toggle("dark", darkMode);
      localStorage.setItem("theme", darkMode ? "dark" : "light");
    } catch (e) {
      console.warn("Could not save theme preference:", e);
    }
  }, [darkMode]);

  const toggleDark = () => {
    setDarkMode((prev) => !prev);
  };

  /* ── Model preference setter ── */
  const handleSetModel = (newModel) => {
    setModel(newModel);
    if (newModel !== "auto") {
      setLastRoutedInfo(null);
    }
    try {
      if (newModel) {
        localStorage.setItem("selected_model", newModel);
      }
    } catch (e) {
      console.warn("Could not save model preference:", e);
    }
  };

  /* ── Auth Handlers ── */
  const handleLoginSuccess = (userData, token) => {
    setUser(userData);
    if (token) setAuthToken(token);
    try {
      localStorage.setItem("auth_user", JSON.stringify(userData));
      if (token) localStorage.setItem("auth_token", token);
    } catch (e) {
      console.warn("Could not save session to storage:", e);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutApi();
    } catch (err) {
      console.warn("Logout error notice:", err);
    } finally {
      setUser(null);
      setAuthToken("");
      setConversations([]);
      setSelectedConversationId("");
      setMessages([]);
      setInitializationError("");
      try {
        localStorage.removeItem("auth_user");
        localStorage.removeItem("auth_token");
      } catch (e) {
        console.warn("Could not clear session storage:", e);
      }
    }
  };

  // Verify session on boot if user exists
  useEffect(() => {
    if (!user) return;
    getCurrentUserApi(authToken)
      .then((res) => {
        if (res?.user) {
          setUser(res.user);
          try {
            localStorage.setItem("auth_user", JSON.stringify(res.user));
          } catch (e) {
            console.warn("Could not update cached user:", e);
          }
        }
      })
      .catch((err) => {
        if (err?.status === 401) {
          console.info("Stored session expired or invalid; clearing auth state.");
          setUser(null);
          setAuthToken("");
          setConversations([]);
          setSelectedConversationId("");
          setMessages([]);
          try {
            localStorage.removeItem("auth_user");
            localStorage.removeItem("auth_token");
          } catch {
            // ignore storage errors
          }
        } else {
          console.warn("Session check notice:", err);
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── Load models (after sign-in) ── */
  const userId = user?.id || "";
  useEffect(() => {
    if (!userId) return;
    let isMounted = true;
    getModels()
      .then((data) => {
        if (!isMounted) return;
        setModelsByProvider(data || {});
        const all = Object.values(data || {}).flat();
        if (all && all.length > 0) {
          setModels(all);
          try {
            const savedModel = localStorage.getItem("selected_model");
            if (savedModel === "auto" || (savedModel && all.includes(savedModel))) {
              setModel(savedModel);
            } else {
              setModel((prev) => (prev === "auto" || all.includes(prev) ? prev : "auto"));
            }
          } catch {
            setModel((prev) => (prev === "auto" || all.includes(prev) ? prev : "auto"));
          }
        }
      })
      .catch((error) => {
        console.error("Could not load models list:", error);
      })
      .finally(() => {
        if (isMounted) setModelsLoaded(true);
      });

    return () => {
      isMounted = false;
    };
  }, [userId]);

  /* ── Init Chat (runs only for authenticated users and re-runs on login) ── */
  useEffect(() => {
    if (!userId) {
      setConversations([]);
      setSelectedConversationId("");
      setMessages([]);
      setInitializationError("");
      setConversationsLoaded(false);
      return;
    }

    let isMounted = true;

    async function initChat() {
      setInitializationError("");
      try {
        const data = await fetchConversation();
        if (!isMounted) return;

        if (Array.isArray(data) && data.length > 0) {
          setConversations(data);
          setSelectedConversationId(data[0].id);
          return;
        }

        // Create a new conversation thread on backend if none exist
        const newConversation = await createNewConversation();
        if (!isMounted) return;

        if (newConversation && newConversation.id) {
          setConversations([newConversation]);
          setSelectedConversationId(newConversation.id);
        } else {
          setInitializationError("Could not create a conversation thread. Please try again.");
        }
      } catch (error) {
        console.error("Error initialising chat:", error);
        if (!isMounted) return;

        if (error?.status === 401) {
          setUser(null);
          setAuthToken("");
          try {
            localStorage.removeItem("auth_user");
            localStorage.removeItem("auth_token");
          } catch {
            // ignore
          }
          return;
        }

        try {
          const fallbackConv = await createNewConversation();
          if (isMounted && fallbackConv && fallbackConv.id) {
            setConversations([fallbackConv]);
            setSelectedConversationId(fallbackConv.id);
            return;
          }
        } catch (fbErr) {
          console.error("Fallback creation failed:", fbErr);
        }

        if (isMounted) {
          setInitializationError(error?.message || "Unable to connect to the chat service. Please refresh or sign in again.");
        }
      } finally {
        if (isMounted) setConversationsLoaded(true);
      }
    }

    initChat();

    return () => {
      isMounted = false;
    };
  }, [userId]);

  useEffect(() => {
    const handleResize = () => setSidebarOpen(window.innerWidth > 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  /* ── Load messages when conversation switches ── */
  useEffect(() => {
    if (!selectedConversationId) return;

    let active = true;
    fetchMessages(selectedConversationId)
      .then((data) => {
        if (active) setMessages(data || []);
      })
      .catch((error) => {
        if (active) console.error(error);
      });

    return () => {
      active = false;
    };
  }, [selectedConversationId]);

  /* Called by Sidebar's New Chat button */
  const handleSetSelectedConversationId = (id) => {
    setMessages([]);
    setSelectedConversationId(id);
  };

  /* ── Delete Conversation Handlers ── */
  const handleRequestDelete = (conv) => {
    if (!conv) return;
    setDeleteTarget({ id: conv.id, title: conv.title || "New Chat" });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget?.id) return;
    setIsDeletingChat(true);
    try {
      try {
        await deleteConversation(deleteTarget.id);
      } catch (err) {
        console.warn("deleteConversation backend notice:", err);
      }

      const remaining = conversations.filter((c) => c.id !== deleteTarget.id);

      if (selectedConversationId === deleteTarget.id) {
        if (remaining.length > 0) {
          handleSetSelectedConversationId(remaining[0].id);
          setConversations(remaining);
        } else {
          // If the last chat was deleted, seamlessly create a fresh conversation
          try {
            const newConv = await createNewConversation();
            if (newConv && newConv.id) {
              setConversations([newConv]);
              handleSetSelectedConversationId(newConv.id);
            } else {
              const fallbackId = `conv-${Date.now()}`;
              const fallbackObj = { id: fallbackId, title: "New Chat", created_at: new Date().toISOString() };
              setConversations([fallbackObj]);
              handleSetSelectedConversationId(fallbackId);
            }
          } catch (createErr) {
            console.error("Failed to create new conversation after delete:", createErr);
            const fallbackId = `conv-${Date.now()}`;
            const fallbackObj = { id: fallbackId, title: "New Chat", created_at: new Date().toISOString() };
            setConversations([fallbackObj]);
            handleSetSelectedConversationId(fallbackId);
          }
        }
      } else {
        setConversations(remaining);
      }
      setDeleteTarget(null);
    } catch (err) {
      console.error("Error during deletion:", err);
    } finally {
      setIsDeletingChat(false);
    }
  };

  // Readiness condition: active model and selected conversation ID exist
  const isReady = Boolean(model && selectedConversationId);

  // If user is not authenticated with Google, show the LoginScreen
  if (!user) {
    return (
      <LoginScreen
        onLoginSuccess={handleLoginSuccess}
        darkMode={darkMode}
        toggleDark={toggleDark}
      />
    );
  }

  return (
    <div className="app">
      <Sidebar
        conversations={conversations}
        setConversations={setConversations}
        selectedConversationId={selectedConversationId}
        setSelectedConversationId={handleSetSelectedConversationId}
        onRequestDelete={handleRequestDelete}
        onTitleUpdate={(convId, title) => {
          setConversations((prev) =>
            prev.map((c) => (c.id === convId ? { ...c, title } : c))
          );
        }}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        user={user}
        onLogout={handleLogout}
      />

      <div className="main-content">
        <ChatHeader
          onToggleSidebar={() => setSidebarOpen((o) => !o)}
          sidebarOpen={sidebarOpen}
          model={model}
          setModel={handleSetModel}
          models={models}
          modelsByProvider={modelsByProvider}
          lastRoutedInfo={lastRoutedInfo}
          darkMode={darkMode}
          toggleDark={toggleDark}
          conversationTitle={selectedConversation?.title}
          selectedConversationId={selectedConversationId}
          user={user}
          onLogout={handleLogout}
          onDeleteCurrentChat={() =>
            handleRequestDelete(selectedConversation || { id: selectedConversationId, title: "New Chat" })
          }
        />

        <ChatWindow
          key={selectedConversationId || "no-conversation"}
          messages={messages}
          setMessages={setMessages}
          selectedConversationId={selectedConversationId}
          model={model}
          setModel={handleSetModel}
          models={models}
          modelsByProvider={modelsByProvider}
          onModelRouted={setLastRoutedInfo}
          isReady={isReady}
          initializationError={initializationError}
          isTitled={isTitled}
          user={user}
          onTitleUpdate={(convId, title) => {
            setConversations((prev) =>
              prev.map((c) => (c.id === convId ? { ...c, title } : c))
            );
          }}
        />
      </div>

      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        conversationTitle={deleteTarget?.title}
        onConfirm={handleConfirmDelete}
        onCancel={() => !isDeletingChat && setDeleteTarget(null)}
        isDeleting={isDeletingChat}
      />
    </div>
  );
}
