// app/(auth)/login/page.tsx
"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Sparkles, Eye, EyeOff, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    setLoading(true);
    try {
      const result = await signIn("credentials", {
        email: email.toLowerCase(),
        password,
        redirect: false,
      });

      if (result?.error) {
        toast.error("Invalid email or password");
      } else {
        toast.success("Welcome back!");
        router.push("/");
        router.refresh();
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      {/* Logo */}
      <div className="flex flex-col items-center mb-8">
        <div className="w-12 h-12 rounded-xl bg-[rgb(var(--accent))] flex items-center justify-center mb-4 shadow-lg shadow-[rgb(var(--accent))]/30">
          <Sparkles className="w-6 h-6 text-white" />
        </div>
        <h1 className="text-2xl font-bold text-[rgb(var(--foreground))]">Welcome back</h1>
        <p className="text-sm text-[rgb(var(--muted))] mt-1">Sign in to your account</p>
      </div>

      {/* Card */}
      <div className="bg-[rgb(var(--input-bg))] border border-[rgb(var(--border))] rounded-2xl p-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-[rgb(var(--foreground))] mb-1.5">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              autoComplete="email"
              className="w-full bg-[rgb(var(--background))] border border-[rgb(var(--border))]
                         rounded-xl px-4 py-3 text-sm text-[rgb(var(--foreground))]
                         placeholder-[rgb(var(--muted))] focus:outline-none
                         focus:ring-2 focus:ring-[rgb(var(--accent))] transition"
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-[rgb(var(--foreground))] mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoComplete="current-password"
                className="w-full bg-[rgb(var(--background))] border border-[rgb(var(--border))]
                           rounded-xl px-4 py-3 pr-11 text-sm text-[rgb(var(--foreground))]
                           placeholder-[rgb(var(--muted))] focus:outline-none
                           focus:ring-2 focus:ring-[rgb(var(--accent))] transition"
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[rgb(var(--muted))]
                           hover:text-[rgb(var(--foreground))] transition-colors"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading || !email || !password}
            className="w-full bg-[rgb(var(--accent))] hover:bg-[rgb(var(--accent-hover))]
                       disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold
                       rounded-xl py-3 text-sm transition-all duration-150 flex items-center
                       justify-center gap-2 mt-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>

      {/* Footer link */}
      <p className="text-center text-sm text-[rgb(var(--muted))] mt-6">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="text-[rgb(var(--accent))] hover:underline font-medium">
          Sign up
        </Link>
      </p>
    </motion.div>
  );
}
