"use client";

import { useState } from "react";
import { MessageSquare, Send, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ContactPage() {
  const [formType, setFormType] = useState<"feedback" | "suggest" | "price">("feedback");
  const [name, setName] = useState("");
  const [emailOrHandle, setEmailOrHandle] = useState("");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) {
      setErrorMessage("Please enter your message or details before submitting.");
      return;
    }
    setErrorMessage(null);
    setSubmitted(true);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper-dim px-3 py-1 text-xs font-semibold text-ink-soft">
          <MessageSquare className="h-3.5 w-3.5 text-curry-600" />
          <span>Community &amp; Feedback</span>
        </div>
        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl">
          Get in touch with the team.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-ink-soft">
          Khao Hatke is actively built and refined for diners across the Tricity and Delhi. Have feedback, spotted an
          outdated price, or want to suggest your favorite neighborhood cafe? Let us know below.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-3">
        {/* Contact Form */}
        <div className="lg:col-span-2">
          {submitted ? (
            <div className="glass-card rounded-3xl border border-curry/40 bg-curry/15 p-8 text-center sm:p-12 shadow-glow-orange backdrop-blur-md">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-curry/20 text-curry">
                <CheckCircle2 className="h-7 w-7" />
              </span>
              <h3 className="mt-4 font-display text-xl font-bold text-ink">Thank you for your note!</h3>
              <p className="mt-2 text-xs sm:text-sm text-ink-soft max-w-md mx-auto leading-relaxed">
                Your feedback has been logged locally in this session. Community submissions help keep Khao Hatke accurate
                and independent.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setMessage("");
                }}
                className="mt-6 inline-flex h-9 items-center justify-center rounded-full border border-white/15 bg-white/5 px-5 text-xs font-semibold text-ink hover:bg-white/10 transition-colors"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="glass-card rounded-3xl border border-white/10 bg-[#16120E]/85 p-6 sm:p-8 shadow-card backdrop-blur-md space-y-5">
              {/* Category pills */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-soft">
                  Topic
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setFormType("feedback")}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
                      formType === "feedback"
                        ? "bg-chili text-white shadow-glow-orange font-bold"
                        : "border border-white/10 bg-white/5 text-ink-soft hover:border-white/20 hover:text-ink hover:bg-white/10"
                    }`}
                  >
                    💬 General Feedback
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormType("price")}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
                      formType === "price"
                        ? "bg-chili text-white shadow-glow-orange font-bold"
                        : "border border-white/10 bg-white/5 text-ink-soft hover:border-white/20 hover:text-ink hover:bg-white/10"
                    }`}
                  >
                    🏷️ Report Price Discrepancy
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormType("suggest")}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
                      formType === "suggest"
                        ? "bg-chili text-white shadow-glow-orange font-bold"
                        : "border border-white/10 bg-white/5 text-ink-soft hover:border-white/20 hover:text-ink hover:bg-white/10"
                    }`}
                  >
                    📍 Suggest a Restaurant
                  </button>
                </div>
              </div>

              {/* Name field */}
              <div>
                <label htmlFor="contact-name" className="block text-xs font-bold uppercase tracking-wider text-ink-soft">
                  Your Name (Optional)
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aman, Priya"
                  className="mt-1.5 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-ink placeholder:text-ink-soft/50 focus:border-chili focus:outline-none focus:ring-1 focus:ring-chili transition-colors"
                />
              </div>

              {/* Email / Handle */}
              <div>
                <label htmlFor="contact-handle" className="block text-xs font-bold uppercase tracking-wider text-ink-soft">
                  Email or Handle (Optional)
                </label>
                <input
                  id="contact-handle"
                  type="text"
                  value={emailOrHandle}
                  onChange={(e) => setEmailOrHandle(e.target.value)}
                  placeholder="name@example.com or @handle"
                  className="mt-1.5 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-ink placeholder:text-ink-soft/50 focus:border-chili focus:outline-none focus:ring-1 focus:ring-chili transition-colors"
                />
              </div>

              {/* Message */}
              <div>
                <label htmlFor="contact-message" className="block text-xs font-bold uppercase tracking-wider text-ink-soft">
                  Message or Details <span className="text-chili">*</span>
                </label>
                <textarea
                  id="contact-message"
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    formType === "suggest"
                      ? "Tell us the restaurant name, sector or area, and why you love it..."
                      : formType === "price"
                      ? "Which restaurant and dish has a price mismatch, and on which platform?"
                      : "Share your experience or suggestions for new features..."
                  }
                  className="mt-1.5 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-ink placeholder:text-ink-soft/50 focus:border-chili focus:outline-none focus:ring-1 focus:ring-chili transition-colors"
                />
              </div>

              {errorMessage && (
                <div className="flex items-center gap-2 rounded-xl border border-chili/30 bg-chili/10 px-3.5 py-2.5 text-xs font-medium text-chili">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <button
                type="submit"
                className="orange-glow-btn inline-flex items-center justify-center gap-2 rounded-full px-7 py-3 text-xs font-bold text-white shadow-glow-orange w-full sm:w-auto"
              >
                <Send className="h-4 w-4" />
                <span>Submit Feedback</span>
              </button>
            </form>
          )}
        </div>

        {/* Sidebar Information */}
        <div className="space-y-4">
          <div className="glass-card rounded-3xl border border-white/10 bg-[#16120E]/85 p-6 backdrop-blur-md">
            <h3 className="text-sm font-bold text-ink">Community Guidelines</h3>
            <p className="mt-2 text-xs leading-relaxed text-ink-soft">
              We review restaurant additions and price updates regularly. For price discrepancies, please specify the
              restaurant branch and platform (Dine-in, Swiggy, Zomato, or Magicpin).
            </p>
          </div>

          <div className="glass-card rounded-3xl border border-white/10 bg-[#16120E]/85 p-6 backdrop-blur-md">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-chili shrink-0" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink">Notice</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink-soft">
              Khao Hatke is an independent consumer price transparency tool. We are not officially affiliated with or
              endorsed by any food delivery platforms or restaurants.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
