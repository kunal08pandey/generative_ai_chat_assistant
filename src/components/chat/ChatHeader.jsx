import { useState, useRef, useEffect } from "react";
import {
  Moon,
  Sun,
  PanelLeftClose,
  PanelLeft,
  ChevronDown,
  Sparkles,
  Cpu,
  Box,
  Check,
  Image as ImageIcon,
  Trash2,
  Zap,
} from "lucide-react";
import UserProfileMenu from "../auth/UserProfileMenu";

export default function ChatHeader({
  onToggleSidebar,
  sidebarOpen,
  model,
  setModel,
  models = [],
  modelsByProvider = {},
  lastRoutedInfo = null,
  darkMode,
  toggleDark,
  conversationTitle,
  onDeleteCurrentChat,
  selectedConversationId,
  user,
  onLogout,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Categorize models by provider
  const groupedModels = (() => {
    const hasProviderData = Object.keys(modelsByProvider).length > 0;
    if (hasProviderData) {
      const order = ["groq", "gemini", "ollama", "llama_cpp"];
      const sortedKeys = Object.keys(modelsByProvider).sort((a, b) => {
        const idxA = order.indexOf(a);
        const idxB = order.indexOf(b);
        return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
      });

      return sortedKeys.map((providerKey) => {
        let label = "Ollama Local";
        let iconType = "ollama";
        if (providerKey === "groq") {
          label = "Groq Cloud";
          iconType = "groq";
        } else if (providerKey === "gemini") {
          label = "Google Gemini";
          iconType = "gemini";
        } else if (providerKey === "llama_cpp") {
          label = "Llama.cpp";
          iconType = "llama";
        }
        return {
          provider: providerKey,
          label,
          iconType,
          models: (modelsByProvider[providerKey] || []).filter((m) => {
            const l = (m || "").toLowerCase();
            return !l.includes("whisper") && !l.includes("orpheus") && !l.includes("prompt-guard") && !l.includes("safeguard");
          }),
        };
      });
    }

    // Fallback heuristic if modelsByProvider is not yet populated
    const groqList = models.filter(
      (m) =>
        m.toLowerCase().includes("llama-3") ||
        m.toLowerCase().includes("qwen") ||
        m.toLowerCase().includes("canopylabs") ||
        m.toLowerCase().includes("orpheus") ||
        m.toLowerCase().includes("gpt-oss") ||
        m.toLowerCase().includes("whisper") ||
        m.toLowerCase().includes("prompt-guard")
    );
    const geminiList = models.filter(
      (m) => !groqList.includes(m) && (m.toLowerCase().includes("gemini") || m.toLowerCase().includes("argon"))
    );
    const llamaList = models.filter((m) => m.toLowerCase().includes("gguf"));
    const ollamaList = models.filter(
      (m) => !groqList.includes(m) && !geminiList.includes(m) && !llamaList.includes(m)
    );

    const groups = [];
    if (groqList.length > 0) {
      groups.push({ provider: "groq", label: "Groq Cloud", iconType: "groq", models: groqList });
    }
    if (geminiList.length > 0) {
      groups.push({ provider: "gemini", label: "Google Gemini", iconType: "gemini", models: geminiList });
    }
    if (ollamaList.length > 0) {
      groups.push({ provider: "ollama", label: "Ollama Local", iconType: "ollama", models: ollamaList });
    }
    if (llamaList.length > 0) {
      groups.push({ provider: "llama_cpp", label: "Llama.cpp", iconType: "llama", models: llamaList });
    }
    return groups;
  })();

  const getProviderIcon = (modelName) => {
    const lower = (modelName || "").toLowerCase();
    if (lower === "auto") {
      return <Sparkles className="model-icon auto-icon" style={{ color: "#6366F1" }} />;
    }
    if (
      lower.includes("llama-3") ||
      lower.includes("qwen") ||
      lower.includes("canopylabs") ||
      lower.includes("orpheus") ||
      lower.includes("gpt-oss") ||
      lower.includes("whisper") ||
      lower.includes("prompt-guard") ||
      lower.includes("groq")
    ) {
      return <Zap className="model-icon groq-icon" style={{ color: "#F55036" }} />;
    }
    if (lower.includes("gemini") || lower.includes("argon")) {
      return <Sparkles className="model-icon gemini-icon" />;
    }
    if (lower.includes("flux")) {
      return <ImageIcon className="model-icon" />;
    }
    if (lower.includes("gguf")) {
      return <Box className="model-icon llama-icon" />;
    }
    return <Cpu className="model-icon ollama-icon" />;
  };

  const getModelBadge = (modelName) => {
    const lower = (modelName || "").toLowerCase();
    if (lower === "auto") return { label: "Smart", type: "auto" };
    // Audio models (check whisper first so whisper-large-v3-turbo is Audio, not Vision)
    if (lower.includes("whisper") || lower.includes("orpheus")) return { label: "Audio", type: "audio" };
    if (lower.includes("prompt-guard") || lower.includes("safeguard")) return { label: "Safety", type: "code" };
    if (lower.includes("flux") || lower.includes("imagen")) return { label: "Image", type: "image" };
    if (lower.includes("argon")) return { label: "Frontier", type: "frontier" };
    if (lower.includes("pro")) return { label: "Pro", type: "pro" };
    if (lower.includes("flash-lite")) return { label: "Lite", type: "lite" };
    if (lower.includes("flash") || lower.includes("versatile") || lower.includes("instant")) return { label: "Fast", type: "fast" };
    if (lower.includes("coder")) return { label: "Code", type: "code" };
    if (lower.includes("image") || lower.includes("vision")) return { label: "Vision", type: "vision" };
    return null;
  };

  const handleSelectModel = (m) => {
    setModel(m);
    setIsOpen(false);
  };

  const activeBadge = getModelBadge(model);

  return (
    <header className="chat-header">
      {/* Left: toggle + title */}
      <div className="chat-header-left">
        <button
          className="icon-btn"
          onClick={onToggleSidebar}
          title={sidebarOpen ? "Close sidebar" : "Open sidebar"}
          aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
          type="button"
        >
          {sidebarOpen ? <PanelLeftClose /> : <PanelLeft />}
        </button>
        <div>
          <div className="chat-header-title" title={conversationTitle || "Kshitiz AI Labs Assistant"}>
            {conversationTitle || "Kshitiz AI Labs Assistant"}
          </div>
          <div className="chat-header-subtitle">Studio AI Workspace</div>
        </div>
      </div>

      {/* Right: Model dropdown selector + dark mode */}
      <div className="chat-header-right">
        {(models.length > 0 || model) && (
          <div className="model-dropdown-container" ref={dropdownRef}>
            <button
              className={`model-dropdown-trigger ${isOpen ? "active" : ""}`}
              onClick={() => setIsOpen(!isOpen)}
              aria-haspopup="listbox"
              aria-expanded={isOpen}
              title="Select AI Model"
              type="button"
            >
              <div className="trigger-content">
                {getProviderIcon(model)}
                <span className="trigger-model-name">
                  {model === "auto"
                    ? (lastRoutedInfo?.model ? `Auto · ${lastRoutedInfo.model}` : "Auto")
                    : (model || "Select Model")}
                </span>
                {activeBadge && (
                  <span className={`model-badge badge-${activeBadge.type}`}>
                    {activeBadge.label}
                  </span>
                )}
              </div>
              <ChevronDown className={`chevron-icon ${isOpen ? "rotate" : ""}`} />
            </button>

            {isOpen && (
              <div className="model-dropdown-popover" role="listbox">
                <div className="dropdown-scroll-container">
                  {/* Auto (Smart Task Routing) */}
                  <div className="model-group-section">
                    <div className="model-group-header">
                      <Sparkles className="group-header-icon gemini-header-icon" />
                      <span>Recommended</span>
                    </div>
                    <div className="model-group-items">
                      <button
                        key="auto"
                        className={`model-dropdown-item ${model === "auto" ? "selected" : ""}`}
                        onClick={() => handleSelectModel("auto")}
                        role="option"
                        aria-selected={model === "auto"}
                        type="button"
                      >
                        <div className="item-left">
                          <Sparkles className="model-icon auto-icon" style={{ color: "#6366F1" }} />
                          <span className="item-model-name">Auto (Smart Routing)</span>
                          <span className="model-badge badge-auto">Smart</span>
                        </div>
                        {model === "auto" && <Check className="item-check-icon" />}
                      </button>
                    </div>
                  </div>
                  {groupedModels.map((group) => {
                    if (!group.models || group.models.length === 0) return null;
                    return (
                      <div key={group.provider} className="model-group-section">
                        <div className="model-group-header">
                          {group.iconType === "gemini" && <Sparkles className="group-header-icon gemini-header-icon" />}
                          {group.iconType === "ollama" && <Cpu className="group-header-icon ollama-header-icon" />}
                          {group.iconType === "llama" && <Box className="group-header-icon llama-header-icon" />}
                          <span>{group.label}</span>
                        </div>
                        <div className="model-group-items">
                          {group.models.map((m) => {
                            const isSelected = model === m;
                            const badge = getModelBadge(m);
                            return (
                              <button
                                key={m}
                                className={`model-dropdown-item ${isSelected ? "selected" : ""}`}
                                onClick={() => handleSelectModel(m)}
                                role="option"
                                aria-selected={isSelected}
                                type="button"
                              >
                                <div className="item-left">
                                  {getProviderIcon(m)}
                                  <span className="item-model-name">{m}</span>
                                  {badge && (
                                    <span className={`model-badge badge-${badge.type}`}>
                                      {badge.label}
                                    </span>
                                  )}
                                </div>
                                {isSelected && <Check className="item-check-icon" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Delete current chat button */}
        {selectedConversationId && onDeleteCurrentChat && (
          <button
            className="icon-btn delete-chat-header-btn"
            onClick={onDeleteCurrentChat}
            title="Delete this chat"
            aria-label="Delete this chat"
            type="button"
          >
            <Trash2 size={18} />
          </button>
        )}

        {/* Dark mode toggle */}
        <button
          className="icon-btn"
          onClick={toggleDark}
          title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
          aria-label={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
          type="button"
        >
          {darkMode ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        {/* User profile dropdown */}
        {user && <UserProfileMenu user={user} onLogout={onLogout} />}
      </div>
    </header>
  );
}
