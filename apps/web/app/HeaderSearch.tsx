"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

export default function HeaderSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) {
      router.push("/tri-thuc");
      return;
    }
    router.push(`/ichat?q=${encodeURIComponent(cleaned)}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="relative hidden md:flex items-center flex-1 max-w-md"
    >
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Tìm kiếm khóa học, chuyên đề, công thức..."
        className="w-full rounded-md bg-slate-100 border border-slate-200 pl-4 pr-10 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#0072bc] transition-colors"
      />
      <button
        type="submit"
        aria-label="Tìm kiếm"
        className="absolute right-2.5 text-[#0072bc] hover:text-blue-800 p-1 cursor-pointer"
      >
        <Search className="w-4 h-4" />
      </button>
    </form>
  );
}
