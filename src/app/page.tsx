"use client";

import { useState, useEffect, useRef } from "react";
import { signOut } from "next-auth/react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";

// Types
interface ToolResult {
  type: 'html' | 'file' | 'code_execution' | 'error';
  data: {
    html?: string;
    title?: string;
    description?: string;
    filename?: string;
    content?: string;
    mimeType?: string;
    base64?: string;
    stdout?: string;
    stderr?: string;
    files?: Array<{ filename: string; base64: string; mimeType: string }>;
    error?: string;
  };
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  files?: UploadedFile[];
  toolResults?: ToolResult[];
}

interface UploadedFile {
  id?: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  content?: string;
  base64Data?: string;
}

interface Conversation {
  id: string;
  title: string;
  updatedAt: Date;
  lastMessage?: string;
}

interface Artifact {
  id: string;
  type: 'html' | 'file' | 'code_execution' | 'image' | 'markdown';
  title: string;
  data: ToolResult['data'];
}

// Icons
const Icons = {
  Sun: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
    </svg>
  ),
  Moon: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>
  ),
  Send: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  ),
  Paperclip: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
    </svg>
  ),
  Plus: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  History: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>
    </svg>
  ),
  Search: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  ),
  MessageSquare: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>
  ),
  Trash: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    </svg>
  ),
  X: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  Bot: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 8V4H8"/><rect x="8" y="8" width="8" height="8" rx="1"/><path d="M12 16v4"/><path d="M8 12H4"/><path d="M20 12h-4"/>
    </svg>
  ),
  User: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  LogOut: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
    </svg>
  ),
  Download: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  ),
  Expand: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>
    </svg>
  ),
  Layout: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/>
    </svg>
  ),
  Code: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
    </svg>
  ),
  File: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
    </svg>
  ),
  PanelRight: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="15" y1="3" x2="15" y2="21"/>
    </svg>
  ),
  ChevronLeft: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6"/>
    </svg>
  ),
  Menu: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>
    </svg>
  ),
  ChevronRight: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  ),
};

// Initial message
const INITIAL_MESSAGE: Message = {
  id: "initial",
  role: "assistant",
  content: `こんにちは！Bridge-Works AIアシスタントです。

採用・人事業務をサポートします。

**データ分析・ダッシュボード作成**
CSVファイルをアップロードしていただければ、データを分析してグラフやダッシュボードを作成します。

**その他のサポート**
• JD（求人票）の作成
• 履歴書・職務経歴書の評価（ファイル添付）
• 採用計画・DEIB施策のアドバイス

何かお手伝いできることはありますか？`,
  timestamp: new Date(),
};

export default function ChatPage() {
  const [isDark, setIsDark] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [sessionFiles, setSessionFiles] = useState<string[]>([]);

  // Artifacts state
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [selectedArtifactId, setSelectedArtifactId] = useState<string | null>(null);
  const [showArtifactPanel, setShowArtifactPanel] = useState(false);

  // History modal
  const [historyOpen, setHistoryOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");


  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Get selected artifact
  const selectedArtifact = artifacts.find(a => a.id === selectedArtifactId);

  // Theme handling
  useEffect(() => {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const savedTheme = localStorage.getItem("theme");
    const shouldBeDark = savedTheme ? savedTheme === "dark" : prefersDark;
    setIsDark(shouldBeDark);
    document.documentElement.classList.toggle("dark", shouldBeDark);
  }, []);

  // Fetch conversations from API
  useEffect(() => {
    const fetchConversations = async () => {
      try {
        const response = await fetch("/api/conversations");
        if (response.ok) {
          const data = await response.json();
          const convs: Conversation[] = data.conversations.map((c: { id: string; title: string; updatedAt: string; lastMessage?: string }) => ({
            id: c.id,
            title: c.title,
            updatedAt: new Date(c.updatedAt),
            lastMessage: c.lastMessage,
          }));
          setConversations(convs);
        }
      } catch (error) {
        console.error("Failed to fetch conversations:", error);
      }
    };
    fetchConversations();
  }, []);

  const toggleTheme = () => {
    const newValue = !isDark;
    setIsDark(newValue);
    document.documentElement.classList.toggle("dark", newValue);
    localStorage.setItem("theme", newValue ? "dark" : "light");
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + "px";
    }
  }, [input]);

  // File upload
  const handleFileUpload = async (file: File) => {
    setIsUploading(true);
    try {
      const isCSV = file.name.toLowerCase().endsWith(".csv") || file.type === "text/csv";
      const isImage = file.type.startsWith("image/");

      if (isCSV) {
        const text = await file.text();
        setUploadedFiles((prev) => [...prev, { filename: file.name, mimeType: "text/csv", sizeBytes: file.size, content: text }]);
      } else if (isImage) {
        const arrayBuffer = await file.arrayBuffer();
        const base64Data = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
        setUploadedFiles((prev) => [...prev, {
          filename: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          base64Data,
        }]);
      } else {
        const formData = new FormData();
        formData.append("file", file);
        const response = await fetch("/api/files", { method: "POST", body: formData });
        if (!response.ok) throw new Error("ファイルのアップロードに失敗しました");
        const uploadedFile = await response.json();
        setUploadedFiles((prev) => [...prev, uploadedFile]);
      }
    } catch (error) {
      console.error("File upload error:", error);
      alert(error instanceof Error ? error.message : "ファイルのアップロードに失敗しました");
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeFile = (fileIdOrFilename: string) => {
    setUploadedFiles((prev) => prev.filter((f) => (f.id ? f.id !== fileIdOrFilename : f.filename !== fileIdOrFilename)));
  };

  // Convert tool results to artifacts
  const addArtifactsFromToolResults = (toolResults: ToolResult[]) => {
    const newArtifacts: Artifact[] = [];

    for (const result of toolResults) {
      const id = `artifact-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      if (result.type === 'html' && result.data.html) {
        newArtifacts.push({
          id,
          type: 'html',
          title: result.data.title || 'ダッシュボード',
          data: result.data,
        });
      } else if (result.type === 'file' && result.data.filename) {
        const isMarkdown = result.data.filename.endsWith('.md') || result.data.mimeType === 'text/markdown';
        newArtifacts.push({
          id,
          type: isMarkdown ? 'markdown' : 'file',
          title: result.data.filename,
          data: result.data,
        });
      } else if (result.type === 'code_execution') {
        // Check for generated files
        if (result.data.files && result.data.files.length > 0) {
          for (const file of result.data.files) {
            const fileId = `artifact-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
            const isMarkdown = file.filename.endsWith('.md') || file.mimeType === 'text/markdown';
            const isImage = file.mimeType.startsWith('image/');
            let content = '';
            if (isMarkdown && file.base64) {
              try { content = atob(file.base64); } catch { content = ''; }
            }
            newArtifacts.push({
              id: fileId,
              type: isImage ? 'image' : isMarkdown ? 'markdown' : 'file',
              title: file.filename,
              data: { filename: file.filename, base64: file.base64, mimeType: file.mimeType, content },
            });
          }
        }
        // Add execution result
        if (result.data.stdout || result.data.stderr) {
          newArtifacts.push({
            id,
            type: 'code_execution',
            title: 'コード実行結果',
            data: result.data,
          });
        }
      }
    }

    if (newArtifacts.length > 0) {
      setArtifacts(prev => [...prev, ...newArtifacts]);
      setSelectedArtifactId(newArtifacts[newArtifacts.length - 1].id);
      setShowArtifactPanel(true);
    }
  };

  // Send message
  const handleSend = async () => {
    if ((!input.trim() && uploadedFiles.length === 0) || isLoading) return;

    const contentBlocks: Array<{
      type: string;
      text?: string;
      source?: { type: string; file_id?: string; media_type?: string; data?: string };
    }> = [];
    if (input.trim()) contentBlocks.push({ type: "text", text: input.trim() });

    for (const file of uploadedFiles) {
      if (file.content && file.mimeType === "text/csv") {
        contentBlocks.push({ type: "text", text: `以下はCSVファイル「${file.filename}」の内容です:\n\n${file.content}` });
      } else if (file.base64Data && file.mimeType.startsWith("image/")) {
        contentBlocks.push({
          type: "image",
          source: {
            type: "base64",
            media_type: file.mimeType,
            data: file.base64Data,
          },
        });
      } else if (file.id && file.mimeType) {
        contentBlocks.push({ type: file.mimeType.startsWith("image/") ? "image" : "document", source: { type: "file", file_id: file.id } });
      } else if (file.content) {
        contentBlocks.push({ type: "text", text: `以下はファイル「${file.filename}」の内容です:\n\n${file.content}` });
      }
    }

    const userMessage: Message = { id: Date.now().toString(), role: "user", content: input.trim(), timestamp: new Date(), files: [...uploadedFiles] };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");

    if (uploadedFiles.length > 0) {
      const newFileNames = uploadedFiles.map(f => f.filename);
      setSessionFiles(prev => [...new Set([...prev, ...newFileNames])]);
    }
    setUploadedFiles([]);
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: currentConversationId,
          messages: updatedMessages.filter((msg) => msg.id !== "initial").map((msg) => ({
            role: msg.role,
            content: contentBlocks.length > 0 && msg.id === userMessage.id ? contentBlocks : msg.content,
          })),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "APIリクエストに失敗しました");
      }

      const data = await response.json();

      if (data.conversationId && !currentConversationId) {
        setCurrentConversationId(data.conversationId);
        const newConv: Conversation = { id: data.conversationId, title: input.trim().slice(0, 30) || "新しい会話", updatedAt: new Date() };
        setConversations((prev) => [newConv, ...prev]);
      }

      // Add artifacts from tool results
      if (data.toolResults && data.toolResults.length > 0) {
        addArtifactsFromToolResults(data.toolResults);
      }

      setMessages((prev) => [...prev, {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: data.content,
        timestamp: new Date(),
        toolResults: data.toolResults || [],
      }]);
    } catch (error) {
      console.error("Error:", error);
      setMessages((prev) => [...prev, { id: (Date.now() + 1).toString(), role: "assistant", content: error instanceof Error ? `エラー: ${error.message}` : "エラーが発生しました。", timestamp: new Date() }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleNewConversation = () => {
    setCurrentConversationId(null);
    setMessages([INITIAL_MESSAGE]);
    setSessionFiles([]);
    setArtifacts([]);
    setSelectedArtifactId(null);
    setShowArtifactPanel(false);
    setHistoryOpen(false);
  };

  const handleSelectConversation = async (conv: Conversation) => {
    setCurrentConversationId(conv.id);
    setHistoryOpen(false);
    setArtifacts([]);
    setSelectedArtifactId(null);
    setShowArtifactPanel(false);
    try {
      const response = await fetch(`/api/conversations/${conv.id}`);
      if (response.ok) {
        const data = await response.json();
        const loadedMessages: Message[] = data.messages.map((m: { id: string; role: string; content: string; createdAt: string }) => ({
          id: m.id, role: m.role as "user" | "assistant", content: m.content, timestamp: new Date(m.createdAt),
        }));
        setMessages(loadedMessages.length > 0 ? loadedMessages : [INITIAL_MESSAGE]);
      } else {
        setMessages([INITIAL_MESSAGE]);
      }
    } catch (error) {
      console.error("Failed to fetch conversation:", error);
      setMessages([INITIAL_MESSAGE]);
    }
  };

  const handleDeleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (currentConversationId === id) { setCurrentConversationId(null); setMessages([INITIAL_MESSAGE]); }
    try { await fetch(`/api/conversations/${id}`, { method: "DELETE" }); } catch (error) { console.error("Failed to delete:", error); }
  };

  const filteredConversations = conversations.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.lastMessage && c.lastMessage.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const formatDate = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return "今日";
    if (days === 1) return "昨日";
    if (days < 7) return `${days}日前`;
    return date.toLocaleDateString("ja-JP", { month: "short", day: "numeric" });
  };

  const isWelcomeState = messages.length === 1 && messages[0].id === "initial";

  // Artifact click handler for inline references
  const handleArtifactClick = (artifactId: string) => {
    setSelectedArtifactId(artifactId);
    setShowArtifactPanel(true);
  };

  // Render artifact content
  const renderArtifactContent = (artifact: Artifact) => {
    switch (artifact.type) {
      case 'html':
        return (
          <iframe
            srcDoc={artifact.data.html}
            className="w-full h-full bg-white"
            sandbox="allow-scripts allow-same-origin"
            title={artifact.title}
          />
        );
      case 'image':
        return (
          <div className="w-full h-full flex items-center justify-center p-4">
            <img
              src={`data:${artifact.data.mimeType};base64,${artifact.data.base64}`}
              alt={artifact.title}
              className="max-w-full max-h-full object-contain rounded-lg"
            />
          </div>
        );
      case 'code_execution':
        return (
          <div className="p-4 font-mono text-sm overflow-auto h-full" style={{ background: "var(--bg-tertiary)", color: "var(--text-primary)" }}>
            {artifact.data.stdout && (
              <div>
                <div className="text-xs opacity-60 mb-2">実行結果:</div>
                <pre className="whitespace-pre-wrap">{artifact.data.stdout}</pre>
              </div>
            )}
            {artifact.data.stderr && (
              <div className="mt-4" style={{ color: "var(--error)" }}>
                <div className="text-xs mb-2">エラー出力:</div>
                <pre className="whitespace-pre-wrap">{artifact.data.stderr}</pre>
              </div>
            )}
          </div>
        );
      case 'file':
        return (
          <div className="w-full h-full flex flex-col items-center justify-center p-8">
            <div className="text-6xl mb-4">
              {artifact.data.filename?.endsWith('.csv') ? '📊' :
               artifact.data.filename?.endsWith('.xlsx') ? '📊' :
               artifact.data.filename?.endsWith('.pdf') ? '📄' :
               artifact.data.filename?.endsWith('.json') ? '📋' : '📁'}
            </div>
            <div className="text-lg font-medium mb-2" style={{ color: "var(--text-primary)" }}>{artifact.data.filename}</div>
            <div className="text-sm mb-4" style={{ color: "var(--text-secondary)" }}>{artifact.data.mimeType}</div>
            <button
              onClick={() => {
                if (artifact.data.base64) {
                  const binaryString = atob(artifact.data.base64);
                  const bytes = new Uint8Array(binaryString.length);
                  for (let i = 0; i < binaryString.length; i++) {
                    bytes[i] = binaryString.charCodeAt(i);
                  }
                  const blob = new Blob([bytes], { type: artifact.data.mimeType });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = artifact.data.filename || 'download';
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                } else if (artifact.data.content) {
                  const blob = new Blob([artifact.data.content], { type: artifact.data.mimeType });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = artifact.data.filename || 'download';
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                }
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all hover:scale-105"
              style={{ background: "var(--accent-gradient)", color: "white" }}
            >
              <Icons.Download />
              ダウンロード
            </button>
          </div>
        );
      case 'markdown':
        return (
          <div className="w-full h-full overflow-auto p-6" style={{ background: "var(--bg-primary)" }}>
            <div className="max-w-none markdown-preview" style={{ color: "var(--text-primary)" }}>
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeHighlight]}
                components={{
                  h1: ({ children }) => <h1 className="text-3xl font-bold mt-6 mb-4" style={{ color: "var(--text-primary)" }}>{children}</h1>,
                  h2: ({ children }) => <h2 className="text-2xl font-bold mt-5 mb-3" style={{ color: "var(--text-primary)" }}>{children}</h2>,
                  h3: ({ children }) => <h3 className="text-xl font-semibold mt-4 mb-2" style={{ color: "var(--text-primary)" }}>{children}</h3>,
                  h4: ({ children }) => <h4 className="text-lg font-semibold mt-3 mb-2" style={{ color: "var(--text-primary)" }}>{children}</h4>,
                  p: ({ children }) => <p className="text-base my-3 leading-relaxed">{children}</p>,
                  ul: ({ children }) => <ul className="list-disc list-inside my-3 space-y-1">{children}</ul>,
                  ol: ({ children }) => <ol className="list-decimal list-inside my-3 space-y-1">{children}</ol>,
                  li: ({ children }) => <li className="text-base">{children}</li>,
                  a: ({ href, children }) => <a href={href} className="text-[var(--accent-primary)] hover:underline">{children}</a>,
                  blockquote: ({ children }) => <blockquote className="border-l-4 border-[var(--accent-primary)] pl-4 my-4 italic" style={{ color: "var(--text-secondary)" }}>{children}</blockquote>,
                  code: ({ className, children }) => {
                    const isInline = !className;
                    return isInline
                      ? <code className="px-1.5 py-0.5 rounded text-sm" style={{ background: "var(--bg-tertiary)" }}>{children}</code>
                      : <code className={className}>{children}</code>;
                  },
                  pre: ({ children }) => <pre className="rounded-lg p-4 my-4 overflow-x-auto text-sm" style={{ background: "var(--bg-tertiary)" }}>{children}</pre>,
                  table: ({ children }) => <table className="w-full my-4 border-collapse">{children}</table>,
                  th: ({ children }) => <th className="border px-3 py-2 text-left font-semibold" style={{ borderColor: "var(--border-primary)", background: "var(--bg-tertiary)" }}>{children}</th>,
                  td: ({ children }) => <td className="border px-3 py-2" style={{ borderColor: "var(--border-primary)" }}>{children}</td>,
                  hr: () => <hr className="my-6" style={{ borderColor: "var(--border-primary)" }} />,
                }}
              >
                {artifact.data.content || ''}
              </ReactMarkdown>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="h-screen flex overflow-hidden" style={{ background: "var(--bg-primary)" }}>
      {/* Sidebar - expands on hover */}
      <div
        className="group/sidebar fixed left-0 top-0 h-full z-50 w-16 hover:w-52 flex flex-col py-4 gap-2 transition-all duration-300"
        style={{ background: "var(--bg-secondary)", borderRight: "1px solid var(--border-primary)" }}
      >
        <div className="flex items-center gap-3 px-3 mb-4 cursor-pointer">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform hover:scale-105" style={{ background: "var(--accent-gradient)" }}>
            <span className="text-white font-bold text-lg">B</span>
          </div>
          <span className="text-sm font-semibold whitespace-nowrap opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-300" style={{ color: "var(--text-primary)" }}>Bridge-Works</span>
        </div>
        <button onClick={handleNewConversation} className="flex items-center gap-3 px-3 py-2 mx-2 rounded-xl transition-all hover:scale-105" style={{ background: "var(--accent-gradient)", color: "white" }} title="新しいチャット">
          <div className="w-6 h-6 flex items-center justify-center flex-shrink-0"><Icons.Plus /></div>
          <span className="text-sm whitespace-nowrap opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-300">新しいチャット</span>
        </button>
        <button onClick={() => setHistoryOpen(true)} className="flex items-center gap-3 px-3 py-2 mx-2 rounded-xl transition-all hover:bg-[var(--bg-tertiary)]" style={{ color: "var(--text-secondary)" }} title="履歴">
          <div className="w-6 h-6 flex items-center justify-center flex-shrink-0"><Icons.History /></div>
          <span className="text-sm whitespace-nowrap opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-300">履歴</span>
        </button>
        <div className="flex-1" />
        {artifacts.length > 0 && (
          <button
            onClick={() => setShowArtifactPanel(!showArtifactPanel)}
            className={`flex items-center gap-3 px-3 py-2 mx-2 rounded-xl transition-all ${showArtifactPanel ? 'bg-[var(--accent-gradient)]' : 'hover:bg-[var(--bg-tertiary)]'}`}
            style={{ color: showArtifactPanel ? "white" : "var(--text-secondary)" }}
            title="プレビュー"
          >
            <div className="w-6 h-6 flex items-center justify-center flex-shrink-0"><Icons.PanelRight /></div>
            <span className="text-sm whitespace-nowrap opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-300">プレビュー</span>
          </button>
        )}
        <button onClick={toggleTheme} className="flex items-center gap-3 px-3 py-2 mx-2 rounded-xl transition-all hover:bg-[var(--bg-tertiary)]" style={{ color: "var(--text-secondary)" }} title={isDark ? "ライトモード" : "ダークモード"}>
          <div className="w-6 h-6 flex items-center justify-center flex-shrink-0">{isDark ? <Icons.Sun /> : <Icons.Moon />}</div>
          <span className="text-sm whitespace-nowrap opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-300">{isDark ? "ライトモード" : "ダークモード"}</span>
        </button>
        <button onClick={() => signOut({ callbackUrl: '/login' })} className="flex items-center gap-3 px-3 py-2 mx-2 rounded-xl transition-all hover:bg-red-500/10 hover:text-red-500" style={{ color: "var(--text-secondary)" }} title="ログアウト">
          <div className="w-6 h-6 flex items-center justify-center flex-shrink-0"><Icons.LogOut /></div>
          <span className="text-sm whitespace-nowrap opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-300">ログアウト</span>
        </button>
      </div>
      {/* Spacer for fixed sidebar */}
      <div className="w-16 flex-shrink-0" />

      {/* History Modal */}
      {historyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setHistoryOpen(false)}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
          <div className="relative w-full max-w-lg max-h-[80vh] mx-4 rounded-2xl overflow-hidden animate-slide-up" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-primary)" }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4" style={{ borderBottom: "1px solid var(--border-primary)" }}>
              <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>チャット履歴</h2>
              <button onClick={() => setHistoryOpen(false)} className="p-2 rounded-lg transition-all hover:bg-[var(--bg-tertiary)]" style={{ color: "var(--text-secondary)" }}>
                <Icons.X />
              </button>
            </div>
            <div className="p-4" style={{ borderBottom: "1px solid var(--border-primary)" }}>
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl" style={{ background: "var(--bg-tertiary)" }}>
                <Icons.Search />
                <input type="text" placeholder="検索..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="flex-1 bg-transparent outline-none text-sm" style={{ color: "var(--text-primary)" }} />
                {searchQuery && <button onClick={() => setSearchQuery("")} style={{ color: "var(--text-tertiary)" }}><Icons.X /></button>}
              </div>
            </div>
            <div className="overflow-y-auto max-h-[50vh] p-2">
              {filteredConversations.length === 0 ? (
                <div className="text-center py-8" style={{ color: "var(--text-tertiary)" }}>{searchQuery ? "検索結果がありません" : "履歴がありません"}</div>
              ) : (
                filteredConversations.map((conv) => (
                  <button key={conv.id} onClick={() => handleSelectConversation(conv)} className={`w-full flex items-start gap-3 p-3 rounded-xl mb-1 group transition-all text-left ${currentConversationId === conv.id ? "bg-[var(--bg-tertiary)]" : "hover:bg-[var(--bg-tertiary)]"}`}>
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: "var(--accent-gradient)", color: "white" }}><Icons.MessageSquare /></div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-sm truncate" style={{ color: "var(--text-primary)" }}>{conv.title}</span>
                        <span className="text-xs flex-shrink-0" style={{ color: "var(--text-tertiary)" }}>{formatDate(conv.updatedAt)}</span>
                      </div>
                      {conv.lastMessage && <p className="text-xs mt-0.5 truncate" style={{ color: "var(--text-secondary)" }}>{conv.lastMessage}</p>}
                    </div>
                    <button onClick={(e) => handleDeleteConversation(conv.id, e)} className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg transition-all hover:bg-red-500/20" style={{ color: "var(--error)" }}><Icons.Trash /></button>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Content + Artifact Panel */}
      <div className="flex-1 h-full flex overflow-hidden">
        {/* Chat Area */}
        <div className={`flex-1 h-full flex flex-col min-w-0 transition-all duration-300 ${showArtifactPanel && artifacts.length > 0 ? 'w-1/2' : 'w-full'}`}>
          {isWelcomeState ? (
            <div className="flex-1 flex flex-col items-center justify-center px-4">
              <div className="mb-8 text-center animate-fade-in">
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: "var(--accent-gradient)", boxShadow: "0 8px 32px -8px rgb(13 148 136 / 0.5)" }}>
                  <span className="text-white font-bold text-2xl">B</span>
                </div>
                <h1 className="text-2xl font-bold mb-2" style={{ color: "var(--text-primary)" }}>Bridge-Works</h1>
                <p className="text-sm" style={{ color: "var(--text-secondary)" }}>採用・人事業務をAIがサポートします</p>
              </div>
              <div className="flex flex-wrap gap-2 mb-6 justify-center max-w-2xl animate-slide-up">
                {["フロントエンドエンジニアのJDを作成", "採用計画を立てて", "候補者の評価基準を提案", "DEIB施策のアイデア"].map((suggestion) => (
                  <button key={suggestion} onClick={() => setInput(suggestion)} className="px-4 py-2 rounded-full text-sm transition-all hover:scale-105" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-primary)", color: "var(--text-secondary)" }}>
                    {suggestion}
                  </button>
                ))}
              </div>
              <div className="w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-slide-up" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-primary)" }}>
                {uploadedFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2 px-4 pt-4">
                    {uploadedFiles.map((file, index) => (
                      <div key={file.id || `${file.filename}-${index}`} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm" style={{ background: "var(--bg-tertiary)", color: "var(--text-primary)" }}>
                        <span className="max-w-[200px] truncate">{file.filename}</span>
                        <button onClick={() => removeFile(file.id || file.filename)} style={{ color: "var(--text-tertiary)" }}><Icons.X /></button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex items-end gap-3 p-4">
                  <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileSelect} accept=".pdf,.txt,.csv,.jpg,.jpeg,.png,.gif,.webp" />
                  <button onClick={() => fileInputRef.current?.click()} className="p-3 rounded-xl transition-all hover:scale-105" style={{ background: "var(--bg-tertiary)", color: "var(--text-secondary)" }}><Icons.Paperclip /></button>
                  <textarea ref={textareaRef} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown} placeholder="何でも聞いてください..." rows={1} className="flex-1 resize-none bg-transparent outline-none text-base py-3" style={{ color: "var(--text-primary)", minHeight: "48px", maxHeight: "200px" }} />
                  <button onClick={handleSend} disabled={!input.trim() && uploadedFiles.length === 0} className="p-3 rounded-xl transition-all hover:scale-105 disabled:opacity-50" style={{ background: "var(--accent-gradient)", color: "white" }}><Icons.Send /></button>
                </div>
              </div>
              <p className="text-xs mt-4" style={{ color: "var(--text-tertiary)" }}>Bridge-Works AIはミスをする場合があります。重要な情報は確認してください。</p>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto">
                <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
                  {sessionFiles.length > 0 && (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs" style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border-primary)" }}>
                      <span style={{ color: "var(--text-secondary)" }}>📎 セッション内のデータ:</span>
                      <div className="flex flex-wrap gap-1">
                        {sessionFiles.map((file, idx) => (
                          <span key={idx} className="px-2 py-0.5 rounded" style={{ background: "var(--accent-gradient)", color: "white" }}>{file}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {messages.filter(m => m.id !== "initial").map((message) => (
                    <div key={message.id} className={`flex gap-3 animate-slide-up ${message.role === "user" ? "flex-row-reverse" : ""}`}>
                      <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: message.role === "assistant" ? "var(--accent-gradient)" : "var(--bg-tertiary)", color: message.role === "assistant" ? "white" : "var(--text-secondary)" }}>
                        {message.role === "assistant" ? <Icons.Bot /> : <Icons.User />}
                      </div>
                      <div className={`flex-1 max-w-[85%] ${message.role === "user" ? "text-right" : ""}`}>
                        <div className="inline-block rounded-2xl px-4 py-3 text-sm" style={{ background: message.role === "user" ? "var(--accent-gradient)" : "var(--bg-secondary)", color: message.role === "user" ? "white" : "var(--text-primary)", border: message.role === "assistant" ? "1px solid var(--border-primary)" : "none", textAlign: "left" }}>
                          <div className="prose prose-sm dark:prose-invert max-w-none">
                            <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]} components={{
                              pre: ({ children }) => <pre className="bg-gray-900 rounded-lg p-4 overflow-x-auto text-sm my-2">{children}</pre>,
                              code: ({ className, children }) => { const isInline = !className; return isInline ? <code className="bg-gray-800 text-teal-300 px-1.5 py-0.5 rounded text-sm">{children}</code> : <code className={className}>{children}</code>; },
                              a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer" className="text-teal-500 hover:underline">{children}</a>,
                              ul: ({ children }) => <ul className="list-disc list-inside my-2 space-y-1">{children}</ul>,
                              ol: ({ children }) => <ol className="list-decimal list-inside my-2 space-y-1">{children}</ol>,
                              li: ({ children }) => <li className="text-inherit">{children}</li>,
                              p: ({ children }) => <p className="my-1.5">{children}</p>,
                              h1: ({ children }) => <h1 className="text-lg font-bold mt-4 mb-2">{children}</h1>,
                              h2: ({ children }) => <h2 className="text-base font-bold mt-3 mb-2">{children}</h2>,
                              h3: ({ children }) => <h3 className="text-sm font-bold mt-2 mb-1">{children}</h3>,
                              table: ({ children }) => <div className="overflow-x-auto my-2"><table className="min-w-full border-collapse text-sm">{children}</table></div>,
                              th: ({ children }) => <th className="border border-gray-600 px-3 py-1.5 bg-gray-800 font-semibold text-left">{children}</th>,
                              td: ({ children }) => <td className="border border-gray-700 px-3 py-1.5">{children}</td>,
                            }}>{message.content}</ReactMarkdown>
                          </div>
                          {message.files && message.files.length > 0 && (
                            <div className="mt-2 pt-2 text-xs opacity-80" style={{ borderTop: "1px solid rgba(255,255,255,0.2)" }}>添付: {message.files.map((f) => f.filename).join(", ")}</div>
                          )}
                        </div>
                        {/* Inline artifact references */}
                        {message.toolResults && message.toolResults.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {artifacts.filter(a => {
                              // Find artifacts that correspond to this message's tool results
                              return message.toolResults?.some(tr => {
                                if (tr.type === 'html' && a.type === 'html') return tr.data.title === a.data.title;
                                if (tr.type === 'file' && a.type === 'file') return tr.data.filename === a.data.filename;
                                return false;
                              });
                            }).map(artifact => (
                              <button
                                key={artifact.id}
                                onClick={() => handleArtifactClick(artifact.id)}
                                className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-all hover:scale-105"
                                style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border-primary)", color: "var(--text-primary)" }}
                              >
                                {artifact.type === 'html' && <Icons.Layout />}
                                {artifact.type === 'file' && <Icons.File />}
                                {artifact.type === 'image' && <span>🖼️</span>}
                                {artifact.type === 'code_execution' && <Icons.Code />}
                                {artifact.type === 'markdown' && <span>📝</span>}
                                <span className="truncate max-w-[150px]">{artifact.title}</span>
                                <Icons.ChevronRight />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {isLoading && (
                    <div className="flex gap-3 animate-slide-up">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "var(--accent-gradient)", color: "white" }}><Icons.Bot /></div>
                      <div className="rounded-2xl px-4 py-3" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-primary)" }}>
                        <div className="flex gap-1">
                          <div className="w-2 h-2 rounded-full animate-bounce" style={{ background: "var(--text-tertiary)" }} />
                          <div className="w-2 h-2 rounded-full animate-bounce" style={{ background: "var(--text-tertiary)", animationDelay: "150ms" }} />
                          <div className="w-2 h-2 rounded-full animate-bounce" style={{ background: "var(--text-tertiary)", animationDelay: "300ms" }} />
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              </div>
              <div className="p-4">
                <div className="max-w-3xl mx-auto rounded-2xl shadow-lg overflow-hidden" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-primary)" }}>
                  {uploadedFiles.length > 0 && (
                    <div className="flex flex-wrap gap-2 px-4 pt-3">
                      {uploadedFiles.map((file, index) => (
                        <div key={file.id || `${file.filename}-${index}`} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm" style={{ background: "var(--bg-tertiary)", color: "var(--text-primary)" }}>
                          <span className="max-w-[150px] truncate">{file.filename}</span>
                          <button onClick={() => removeFile(file.id || file.filename)} style={{ color: "var(--text-tertiary)" }}><Icons.X /></button>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex items-end gap-2 p-3">
                    <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileSelect} accept=".pdf,.txt,.csv,.jpg,.jpeg,.png,.gif,.webp" />
                    <button onClick={() => fileInputRef.current?.click()} disabled={isLoading} className="p-2.5 rounded-xl transition-all hover:scale-105" style={{ background: "var(--bg-tertiary)", color: "var(--text-secondary)" }}><Icons.Paperclip /></button>
                    <textarea ref={textareaRef} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown} placeholder="メッセージを入力..." rows={1} disabled={isLoading} className="flex-1 resize-none bg-transparent outline-none text-sm py-2.5" style={{ color: "var(--text-primary)", minHeight: "40px", maxHeight: "150px" }} />
                    <button onClick={handleSend} disabled={(!input.trim() && uploadedFiles.length === 0) || isLoading} className="p-2.5 rounded-xl transition-all hover:scale-105 disabled:opacity-50" style={{ background: "var(--accent-gradient)", color: "white" }}>
                      {isUploading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Icons.Send />}
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Artifact Panel (Right Side) */}
        {showArtifactPanel && artifacts.length > 0 && (
          <div className="w-1/2 h-full flex flex-col" style={{ background: "var(--bg-secondary)", borderLeft: "1px solid var(--border-primary)" }}>
            {/* Artifact Panel Header */}
            <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: "1px solid var(--border-primary)" }}>
              <div className="flex items-center gap-2 min-w-0">
                {selectedArtifact?.type === 'html' && <Icons.Layout />}
                {selectedArtifact?.type === 'file' && <Icons.File />}
                {selectedArtifact?.type === 'image' && <span>🖼️</span>}
                {selectedArtifact?.type === 'code_execution' && <Icons.Code />}
                {selectedArtifact?.type === 'markdown' && <span>📝</span>}
                <span className="font-medium text-sm truncate" style={{ color: "var(--text-primary)" }}>
                  {selectedArtifact?.title || 'プレビュー'}
                </span>
              </div>
              <div className="flex items-center gap-1">
                {selectedArtifact?.type === 'html' && (
                  <button
                    onClick={() => {
                      const newWindow = window.open('', '_blank');
                      if (newWindow && selectedArtifact.data.html) {
                        newWindow.document.write(selectedArtifact.data.html);
                        newWindow.document.close();
                      }
                    }}
                    className="p-2 rounded-lg transition-all hover:bg-[var(--bg-tertiary)]"
                    style={{ color: "var(--text-secondary)" }}
                    title="新しいウィンドウで開く"
                  >
                    <Icons.Expand />
                  </button>
                )}
                <button
                  onClick={() => setShowArtifactPanel(false)}
                  className="p-2 rounded-lg transition-all hover:bg-[var(--bg-tertiary)]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  <Icons.X />
                </button>
              </div>
            </div>

            {/* Artifact Tabs */}
            {artifacts.length > 1 && (
              <div className="flex gap-1 px-2 py-2 overflow-x-auto" style={{ borderBottom: "1px solid var(--border-primary)" }}>
                {artifacts.map((artifact, index) => (
                  <button
                    key={artifact.id}
                    onClick={() => setSelectedArtifactId(artifact.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-all ${
                      selectedArtifactId === artifact.id ? 'bg-[var(--accent-gradient)] text-white' : 'hover:bg-[var(--bg-tertiary)]'
                    }`}
                    style={{ color: selectedArtifactId === artifact.id ? 'white' : 'var(--text-secondary)' }}
                  >
                    {artifact.type === 'html' && <Icons.Layout />}
                    {artifact.type === 'file' && <Icons.File />}
                    {artifact.type === 'image' && <span>🖼️</span>}
                    {artifact.type === 'code_execution' && <Icons.Code />}
                    {artifact.type === 'markdown' && <span>📝</span>}
                    <span className="truncate max-w-[100px]">{artifact.title}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Artifact Content */}
            <div className="flex-1 min-h-0 overflow-hidden">
              {selectedArtifact && renderArtifactContent(selectedArtifact)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
