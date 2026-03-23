import React from "react";
import { Users } from "lucide-react";

export default function ActiveUsers({ users = [] }) {
  return (
    <div className="flex items-center gap-2">
      <Users className="w-3.5 h-3.5 text-slate-400" />
      <div className="flex items-center -space-x-1.5">
        {users.slice(0, 6).map((u, i) => (
          <div
            key={i}
            title={u.name}
            className="w-6 h-6 rounded-full border-2 border-slate-900 flex items-center justify-center text-[9px] font-bold text-slate-900"
            style={{ backgroundColor: u.color, zIndex: 10 - i }}
          >
            {u.name?.charAt(0).toUpperCase()}
          </div>
        ))}
      </div>
      {users.length > 0 && (
        <span className="text-[10px] text-slate-500">{users.length} aktiv</span>
      )}
    </div>
  );
}