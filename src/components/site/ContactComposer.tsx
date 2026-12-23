"use client";

import { useState } from "react";
import { profile } from "@/content/profile";

const topics = ["AI / ML engineering role", "Generative AI project", "ML / computer vision project", "Professional collaboration", "Other enquiry"];

export function ContactComposer() {
  const [topic, setTopic] = useState(topics[0]);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  function compose(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = `${message.trim()}${name.trim() ? `\n\nKind regards,\n${name.trim()}` : ""}`;
    window.location.assign(`mailto:${profile.email}?subject=${encodeURIComponent(topic)}&body=${encodeURIComponent(body)}`);
  }

  return (
    <form className="contact-form" onSubmit={compose}>
      <h2 className="h3">Start a conversation</h2>
      <div className="contact-fields">
        <label><span>Your name <span className="text-ink-3 text-sm">(optional)</span></span><input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" maxLength={100} placeholder="Name" /></label>
        <label>What brings you here?<select value={topic} onChange={(event) => setTopic(event.target.value)}>{topics.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Message<textarea value={message} onChange={(event) => setMessage(event.target.value)} required rows={5} maxLength={3000} placeholder="Tell me about the role, the problem you want to solve, or your idea." /></label>
      </div>
      <button type="submit" className="btn btn-solid w-full justify-between">Open email draft <span aria-hidden>↗</span></button>
      <p className="text-sm text-ink-3">Opens your email app with the draft ready to send. Your message stays on your device until you send it.</p>
    </form>
  );
}
