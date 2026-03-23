import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Users, Plus, Link2, Copy, Check, MessageSquare, History, Settings } from "lucide-react";
import { toast } from "sonner";
import { useCollabSession } from "@/components/collab/useCollabSession";
import CollabChat from "@/components/collab/CollabChat";
import CollabHistory from "@/components/collab/CollabHistory";
import ActiveUsers from "@/components/collab/ActiveUsers";
import Config3DPanel from "@/components/configurator3d/Config3DPanel";
import Container3DViewer from "@/components/configurator3d/Container3DViewer";
import { calculateCosts3D, DEFAULT_3D_CONFIG } from "@/components/configurator3d/calculator3d";

const USER_COLORS = ["#f59e0b","#60a5fa","#34d399","#f87171","#a78bfa","#fb923c","#e879f9","#2dd4bf"];

export default function Collab() {
  // ── Identity ───────────────────────────────────────────────────────────────
  const [userName, setUserName] = useState(() => localStorage.getItem("collab_name") || "");
  const [userColor] = useState(() => {
    let c = localStorage.getItem("collab_color");
    if (!c) { c = USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)]; localStorage.setItem("collab_color", c); }
    return c;
  });
  const [nameInput, setNameInput] = useState("");
  const [showNameDialog, setShowNameDialog] = useState(!userName);

  // ── Session ────────────────────────────────────────────────────────────────
  const [sessionId, setSessionId] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("session") || null;
  });
  const [sessions, setSessions] = useState([]);
  const [showNewSession, setShowNewSession] = useState(false);
  const [newSessionName, setNewSessionName] = useState("");
  const [creatingSession, setCreatingSession] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const presenceRef = useRef(null);

  const { session, events, config, applyChange, sendMessage } = useCollabSession(
    sessionId,
    userName
  );

  const localConfig = useMemo(
    () => (config && Object.keys(config).length > 0 ? config : { ...DEFAULT_3D_CONFIG }),
    [config]
  );
  const costs = useMemo(() => calculateCosts3D(localConfig), [localConfig]);

  // ── Active users from events (heuristic: last 3 min) ──────────────────────
  const activeUsers = useMemo(() => {
    const cutoff = Date.now() - 3 * 60 * 1000;
    const seen = new Map();
    [...events].reverse().forEach((e) => {
      if (!e.author) return;
      if (new Date(e.created_date).getTime() < cutoff) return;
      if (!seen.has(e.author)) seen.set(e.author, { name: e.author, color: e.author_color });
    });
    // add self
    if (userName && !seen.has(userName)) seen.set(userName, { name: userName, color: userColor });
    return [...seen.values()];
  }, [events, userName, userColor]);

  // ── Load session list ──────────────────────────────────────────────────────
  useEffect(() => {
    base44.entities.CollabSession.filter({ is_active: true }, "-created_date", 30).then(setSessions);
  }, []);

  // ── Presence ping: update session so others can see we're active ───────────
  useEffect(() => {
    if (!sessionId || !userName) return;
    const ping = async () => {
      const users = activeUsers.map((u) => ({ name: u.name, color: u.color }));
      await base44.entities.CollabSession.update(sessionId, {
        active_users: JSON.stringify(users),
      }).catch(() => {});
    };
    ping();
    presenceRef.current = setInterval(ping, 30000);
    return () => clearInterval(presenceRef.current);
  }, [sessionId, userName, activeUsers]);

  // ── Config change handler ──────────────────────────────────────────────────
  const handleConfigChange = useCallback(
    (newConfig) => {
      if (!sessionId) return;
      const changed = Object.entries(newConfig).find(
        ([k, v]) => localConfig[k] !== v
      );
      if (changed) {
        const [key, newVal] = changed;
        applyChange(key, localConfig[key], newVal, newConfig);
      }
    },
    [sessionId, localConfig, applyChange]
  );

  // ── Sharing link ──────────────────────────────────────────────────────────
  const shareLink = sessionId
    ? `${window.location.origin}/Collab?session=${sessionId}`
    : null;

  const copyLink = () => {
    navigator.clipboard.writeText(shareLink);
    setLinkCopied(true);
    toast.success("Link kopiert!");
    setTimeout(() => setLinkCopied(false), 2000);
  };

  // ── Create new session ────────────────────────────────────────────────────
  const createSession = async () => {
    if (!newSessionName.trim()) return;
    setCreatingSession(true);
    const created = await base44.entities.CollabSession.create({
      session_name: newSessionName.trim(),
      config: JSON.stringify({ ...DEFAULT_3D_CONFIG }),
      is_active: true,
    });
    setSessions((prev) => [created, ...prev]);
    setSessionId(created.id);
    window.history.replaceState({}, "", `?session=${created.id}`);
    setShowNewSession(false);
    setNewSessionName("");
    setCreatingSession(false);
    toast.success("Session erstellt!");
  };

  // ── Name confirmation ─────────────────────────────────────────────────────
  const confirmName = () => {
    if (!nameInput.trim()) return;
    const n = nameInput.trim();
    localStorage.setItem("collab_name", n);
    setUserName(n);
    setShowNameDialog(false);
  };

  // ── Name dialog ───────────────────────────────────────────────────────────
  if (!userName) {
    return (
      <Dialog open={showNameDialog} onOpenChange={() => {}}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-sm" hideClose>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-400" /> Willkommen zur Live-Kollaboration
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-sm text-slate-400">Wie sollen andere Sie sehen?</p>
            <Input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && confirmName()}
              placeholder="Ihr Name oder Alias"
              className="bg-slate-800 border-slate-600 text-white"
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button
              onClick={confirmName}
              disabled={!nameInput.trim()}
              className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold w-full"
            >
              Beitreten
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <div className="h-screen bg-slate-950 text-white flex flex-col overflow-hidden">
      {/* ── Top Bar ── */}
      <div className="shrink-0 border-b border-slate-800/60 px-4 py-2.5 flex items-center gap-3 bg-slate-950/90 backdrop-blur-md">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shrink-0">
          <Users className="w-3.5 h-3.5 text-slate-900" />
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-sm font-bold leading-tight truncate">
            Live-Kollaboration
            {session && <span className="text-amber-400 ml-1.5">· {session.session_name}</span>}
          </h1>
        </div>

        {sessionId && (
          <>
            <ActiveUsers users={activeUsers} />
            <Button
              variant="outline"
              size="sm"
              onClick={copyLink}
              className="border-slate-600 text-slate-400 hover:text-white hover:bg-slate-800 text-xs h-7 px-2.5"
            >
              {linkCopied ? <Check className="w-3.5 h-3.5 mr-1" /> : <Link2 className="w-3.5 h-3.5 mr-1" />}
              Link teilen
            </Button>
          </>
        )}

        <div className="flex items-center gap-1.5">
          <div className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold text-slate-900" style={{ backgroundColor: userColor }}>
            {userName.charAt(0).toUpperCase()}
          </div>
          <span className="text-xs text-slate-400">{userName}</span>
        </div>
      </div>

      {/* ── Body ── */}
      {!sessionId ? (
        // Session Picker
        <div className="flex-1 overflow-y-auto p-6 max-w-2xl mx-auto w-full">
          <div className="text-center mb-8">
            <Users className="w-12 h-12 text-slate-700 mx-auto mb-3" />
            <h2 className="text-lg font-semibold mb-1">Session auswählen oder erstellen</h2>
            <p className="text-sm text-slate-400">Arbeiten Sie in Echtzeit gemeinsam an Container-Konfigurationen.</p>
          </div>

          <Button
            onClick={() => setShowNewSession(true)}
            className="w-full mb-4 bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold"
          >
            <Plus className="w-4 h-4 mr-2" />
            Neue Session erstellen
          </Button>

          {sessions.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs text-slate-500 mb-2">Aktive Sessions beitreten:</p>
              {sessions.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setSessionId(s.id);
                    window.history.replaceState({}, "", `?session=${s.id}`);
                  }}
                  className="w-full text-left p-3 bg-slate-900/60 border border-slate-700/50 rounded-xl hover:border-amber-500/50 hover:bg-slate-800/60 transition-all"
                >
                  <div className="font-medium text-sm">{s.session_name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Erstellt {new Date(s.created_date).toLocaleDateString("de-DE")}
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* New session dialog */}
          <Dialog open={showNewSession} onOpenChange={setShowNewSession}>
            <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-sm">
              <DialogHeader><DialogTitle>Neue Kollaborations-Session</DialogTitle></DialogHeader>
              <div className="space-y-3 py-2">
                <Label className="text-slate-300 text-sm">Session-Name</Label>
                <Input
                  value={newSessionName}
                  onChange={(e) => setNewSessionName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && createSession()}
                  placeholder="z.B. Bürocontainer Projekt XY"
                  className="bg-slate-800 border-slate-600 text-white"
                  autoFocus
                />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowNewSession(false)} className="border-slate-600 text-slate-300">Abbrechen</Button>
                <Button onClick={createSession} disabled={creatingSession || !newSessionName.trim()} className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold">
                  {creatingSession ? "Erstellt..." : "Erstellen"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      ) : (
        // Collaboration workspace
        <div className="flex-1 flex overflow-hidden min-h-0">
          {/* Left: Config Panel */}
          <div className="w-56 xl:w-64 shrink-0 border-r border-slate-800/50 overflow-y-auto bg-slate-900/50 p-3">
            <Config3DPanel config={localConfig} onChange={handleConfigChange} />
          </div>

          {/* Center: 3D Viewer */}
          <div className="flex-1 relative min-w-0">
            <Container3DViewer config={localConfig} viewMode="exterior" buildPhase={5} />

            {/* Cost badge */}
            <div className="absolute bottom-4 right-4 bg-slate-900/80 backdrop-blur-sm border border-slate-700/50 rounded-xl px-3 py-2 pointer-events-none">
              <p className="text-[10px] text-slate-400">Gesamtpreis (netto)</p>
              <p className="text-sm font-bold text-amber-400">{costs.total?.toLocaleString("de-DE")} €</p>
            </div>

            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-slate-900/70 backdrop-blur-sm border border-slate-700/40 rounded-full px-4 py-1.5 pointer-events-none">
              <p className="text-[10px] text-slate-500 whitespace-nowrap">🖱 Ziehen: drehen · Scrollen: zoomen</p>
            </div>
          </div>

          {/* Right: Chat + History */}
          <div className="w-72 xl:w-80 shrink-0 border-l border-slate-800/50 flex flex-col bg-slate-900/50">
            <Tabs defaultValue="chat" className="flex flex-col flex-1 overflow-hidden">
              <TabsList className="shrink-0 bg-slate-800/60 rounded-none border-b border-slate-700/50 h-9 px-2 gap-1">
                <TabsTrigger value="chat" className="text-xs data-[state=active]:bg-slate-700 data-[state=active]:text-white text-slate-400 h-7">
                  <MessageSquare className="w-3 h-3 mr-1" />
                  Chat
                  {events.filter(e => e.type === "chat").length > 0 && (
                    <span className="ml-1 bg-amber-500 text-slate-900 rounded-full text-[9px] w-4 h-4 flex items-center justify-center font-bold">
                      {events.filter(e => e.type === "chat").length}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="history" className="text-xs data-[state=active]:bg-slate-700 data-[state=active]:text-white text-slate-400 h-7">
                  <History className="w-3 h-3 mr-1" />
                  Historie
                  {events.filter(e => e.type === "change").length > 0 && (
                    <span className="ml-1 bg-blue-500 text-white rounded-full text-[9px] w-4 h-4 flex items-center justify-center font-bold">
                      {events.filter(e => e.type === "change").length}
                    </span>
                  )}
                </TabsTrigger>
              </TabsList>
              <TabsContent value="chat" className="flex-1 overflow-hidden mt-0 flex flex-col">
                <CollabChat events={events} onSend={sendMessage} currentUser={userName} />
              </TabsContent>
              <TabsContent value="history" className="flex-1 overflow-hidden mt-0 flex flex-col">
                <CollabHistory events={events} />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      )}
    </div>
  );
}