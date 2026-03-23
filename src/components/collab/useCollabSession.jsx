import { useState, useEffect, useRef, useCallback } from "react";
import { base44 } from "@/api/base44Client";

const USER_COLORS = [
  "#f59e0b", "#60a5fa", "#34d399", "#f87171",
  "#a78bfa", "#fb923c", "#e879f9", "#2dd4bf",
];

function randomColor() {
  return USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)];
}

/**
 * Hook that manages a real-time collaboration session.
 * @param {string} sessionId
 * @param {string} userName
 */
export function useCollabSession(sessionId, userName) {
  const [session, setSession] = useState(null);
  const [events, setEvents] = useState([]);
  const [config, setConfigState] = useState(null);
  const authorColor = useRef(randomColor());

  // Load session + events on mount
  useEffect(() => {
    if (!sessionId) return;

    base44.entities.CollabSession.filter({ id: sessionId }).then((rows) => {
      if (rows[0]) {
        setSession(rows[0]);
        try { setConfigState(JSON.parse(rows[0].config || "{}")); } catch { /* ignore */ }
      }
    });

    base44.entities.CollabEvent.filter({ session_id: sessionId }, "created_date", 200)
      .then(setEvents);

    // Real-time subscriptions
    const unsubSession = base44.entities.CollabSession.subscribe((evt) => {
      if (evt.data?.id === sessionId || evt.id === sessionId) {
        const updated = evt.data;
        setSession(updated);
        try { setConfigState(JSON.parse(updated.config || "{}")); } catch { /* ignore */ }
      }
    });

    const unsubEvents = base44.entities.CollabEvent.subscribe((evt) => {
      if (evt.data?.session_id === sessionId) {
        if (evt.type === "create") {
          setEvents((prev) => [...prev, evt.data]);
        }
      }
    });

    return () => {
      unsubSession();
      unsubEvents();
    };
  }, [sessionId]);

  // Apply a config change and broadcast it
  const applyChange = useCallback(async (key, oldVal, newVal, newConfig) => {
    if (!sessionId) return;
    // Update session config
    await base44.entities.CollabSession.update(sessionId, {
      config: JSON.stringify(newConfig),
    });
    // Log change event
    await base44.entities.CollabEvent.create({
      session_id: sessionId,
      type: "change",
      author: userName,
      author_color: authorColor.current,
      message: `hat "${key}" geändert`,
      field_key: key,
      old_value: String(oldVal ?? ""),
      new_value: String(newVal ?? ""),
    });
  }, [sessionId, userName]);

  // Send a chat message
  const sendMessage = useCallback(async (text) => {
    if (!sessionId || !text.trim()) return;
    await base44.entities.CollabEvent.create({
      session_id: sessionId,
      type: "chat",
      author: userName,
      author_color: authorColor.current,
      message: text.trim(),
    });
  }, [sessionId, userName]);

  return {
    session,
    events,
    config,
    authorColor: authorColor.current,
    applyChange,
    sendMessage,
  };
}