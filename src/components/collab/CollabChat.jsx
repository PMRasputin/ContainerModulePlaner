import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, MessageSquare } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { de } from "date-fns/locale";

export default function CollabChat({ events, onSend, currentUser }) {
  const [text, setText] = useState("");
  const bottomRef = useRef(null);

  const chatEvents = events.filter((e) => e.type === "chat");

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatEvents.length]);

  const handleSend = () => {
    if (!text.trim()) return;
    onSend(text);
    setText("");
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-700/50">
        <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
        <span className="text-xs font-semibold text-slate-300">Team-Chat</span>
        <span className="ml-auto text-[10px] text-slate-500">{chatEvents.length} Nachrichten</span>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-2.5 min-h-0">
        {chatEvents.length === 0 && (
          <p className="text-[11px] text-slate-500 text-center mt-4">
            Noch keine Nachrichten. Starte die Unterhaltung!
          </p>
        )}
        {chatEvents.map((evt) => {
          const isMe = evt.author === currentUser;
          return (
            <div key={evt.id} className={`flex flex-col gap-0.5 ${isMe ? "items-end" : "items-start"}`}>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-semibold" style={{ color: evt.author_color }}>
                  {evt.author}
                </span>
                <span className="text-[9px] text-slate-600">
                  {evt.created_date
                    ? formatDistanceToNow(new Date(evt.created_date), { addSuffix: true, locale: de })
                    : ""}
                </span>
              </div>
              <div
                className={`max-w-[85%] rounded-xl px-3 py-1.5 text-xs leading-relaxed ${
                  isMe
                    ? "bg-amber-500/20 text-amber-100 rounded-tr-sm"
                    : "bg-slate-700/60 text-slate-200 rounded-tl-sm"
                }`}
              >
                {evt.message}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className="px-3 py-2 border-t border-slate-700/50 flex gap-2">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          placeholder="Nachricht..."
          className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 text-xs h-8"
        />
        <Button
          size="sm"
          onClick={handleSend}
          disabled={!text.trim()}
          className="h-8 w-8 p-0 bg-amber-500 hover:bg-amber-600 text-slate-900"
        >
          <Send className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
}