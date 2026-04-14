// app/(auth)/register/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Sparkles, Eye, EyeOff, Loader2, Check } from "lucide-react";
import toast from "react-hot-toast";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const passwordStrength = (() => {
    if (password.length === 0) return 0;
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  })();

  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"][passwordStrength];
  const strengthColor = ["", "bg-red-500", "bg-yellow-500", "bg-blue-500", "bg-green-500"][passwordStrength];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) return;
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error ?? "Registration failed");
        return;
      }

      // Auto sign-in after registration
      const signInResult = await signIn("credentials", {
        email: email.toLowerCase(),
        password,
        redirect: false,
      });

      if (signInResult?.ok) {
        toast.success("Account created! Welcome 🎉");
        router.push("/");
        router.refresh();
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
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
        <h1 className="text-2xl font-bold text-[rgb(var(--foreground))]">Create an account</h1>
        <p className="text-sm text-[rgb(var(--muted))] mt-1">Start chatting for free</p>
      </div>

      {/* Card */}
      <div className="bg-[rgb(var(--input-bg))] border border-[rgb(var(--border))] rounded-2xl p-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-[rgb(var(--foreground))] mb-1.5">
              Full name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jane Smith"
              required
              autoComplete="name"
              className="w-full bg-[rgb(var(--background))] border border-[rgb(var(--border))]
                         rounded-xl px-4 py-3 text-sm text-[rgb(var(--foreground))]
                         placeholder-[rgb(var(--muted))] focus:outline-none
                         focus:ring-2 focus:ring-[rgb(var(--accent))] transition"
            />
          </div>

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
                placeholder="Min. 8 characters"
                required
                autoComplete="new-password"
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

            {/* Password strength indicator */}
            {password.length > 0 && (
              <div className="mt-2">
                <div className="flex gap-1 mb-1">
                  {[1, 2, 3, 4].map((level) => (
                    <div
                      key={level}
                      className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                        level <= passwordStrength ? strengthColor : "bg-white/10"
                      }`}
                    />
                  ))}
                </div>
                <p className="text-xs text-[rgb(var(--muted))]">
                  Password strength: <span className="font-medium">{strengthLabel}</span>
                </p>
              </div>
            )}
          </div>

          {/* Terms */}
          <p className="text-xs text-[rgb(var(--muted))]">
            By signing up, you agree to our{" "}
            <span className="text-[rgb(var(--accent))]">Terms of Service</span> and{" "}
            <span className="text-[rgb(var(--accent))]">Privacy Policy</span>.
          </p>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading || !name || !email || !password}
            className="w-full bg-[rgb(var(--accent))] hover:bg-[rgb(var(--accent-hover))]
                       disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold
                       rounded-xl py-3 text-sm transition-all duration-150 flex items-center
                       justify-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? "Creating account…" : "Create account"}
          </button>
        </form>
      </div>

      {/* Footer */}
      <p className="text-center text-sm text-[rgb(var(--muted))] mt-6">
        Already have an account?{" "}
        <Link href="/login" className="text-[rgb(var(--accent))] hover:underline font-medium">
          Sign in
        </Link>
      </p>
    </motion.div>
  );
}
