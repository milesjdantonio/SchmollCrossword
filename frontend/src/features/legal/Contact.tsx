// The Contact page in Help & Legal: a form that needs no account or email, and every other way to get in touch.
import { type FormEvent, useState } from "react";
import { age } from "../../core/age";
import { SOCIAL } from "./social";

const REPO = "https://github.com/milesjdantonio/SchmollCrossword";
const MAX = 2000;
const TOPICS = [["question", "A question"], ["idea", "An idea"], ["bug", "Something isn't working"], ["privacy", "Privacy or my data"],
  ["copyright", "Copyright"], ["other", "Something else"]] as const;

export function Contact() {
  const [topic, setTopic] = useState("question");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"" | "sending" | "sent">("");
  const [problem, setProblem] = useState("");
  const [copied, setCopied] = useState(false);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (state) return;
    if (!message.trim()) { setProblem("Please write a message first."); return; }
    if (email.trim() && !(await age.ask())) { setEmail(""); return; }        // (without an address it can still be sent)
    setState("sending");
    setProblem("");
    try {
      const reply = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, message: message.trim(), email: email.trim() }) });
      if (reply.ok) { setState("sent"); return; }
      setProblem(reply.status === 429 ? "That's a lot of messages. Please try again later, or send an email."
        : reply.status === 400 ? "Please check the email address and try again." : "The message couldn't be sent. Please try again, or send an email.");
    } catch {
      setProblem("The message couldn't be sent. Check your connection, or send an email.");
    }
    setState("");
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(U.CONTACT); setCopied(true); } catch { /* the address is there to select */ }
  };

  return (
    <>
      {state === "sent"
        ? <p className="ct-sent" role="status"><b>Message Sent.</b>{email.trim() ? " We'll reply to " + email.trim() + "." : " Thank you."}</p>
        : (
          <form className="ct-form" onSubmit={e => void send(e)} noValidate>
            <label htmlFor="ct-topic">Topic</label>
            <select id="ct-topic" value={topic} onChange={e => setTopic(e.target.value)}>
              {TOPICS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <label htmlFor="ct-message">Message</label>
            <textarea id="ct-message" maxLength={MAX} value={message} onChange={e => setMessage(e.target.value)} />
            <label htmlFor="ct-email">Your Email (Only If You Want a Reply)</label>
            <input id="ct-email" type="email" autoComplete="email" maxLength={120} value={email} onChange={e => setEmail(e.target.value)} />
            <p className="ct-problem" role="alert">{problem}</p>
            <button type="submit" className="btn primary" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send Message"}</button>
          </form>
        )}
      <h3>Email</h3>
      <p className="ct-mail">
        <a href={"mailto:" + U.CONTACT}>{U.CONTACT}</a>
        <button type="button" className="btn small" onClick={() => void copy()}>{copied ? "Copied" : "Copy"}</button>
      </p>
      <h3>Follow the Game</h3>
      <p className="ct-mail">{SOCIAL.map(([name, href]) => <a key={name} className="btn small" href={href} target="_blank" rel="noopener">{name}</a>)}</p>
      <h3>A Wrong Clue or Answer</h3>
      <p>Use Report a Problem under the puzzle, so we know which one it is.</p>
      <h3>Bugs and Ideas in Public</h3>
      <p><a href={REPO + "/issues"} target="_blank" rel="noopener">Open an issue on GitHub</a>. Anyone can read it.</p>
      <h3>Security Problems</h3>
      <p>Please don't post these in public. <a href={REPO + "/security"} target="_blank" rel="noopener">Report it privately on GitHub</a>, or send an email.</p>
      <h3>Copyright</h3>
      <p>If something here is yours and shouldn't be, choose Copyright above or send an email. Say what it is, where it appears and how to reach you.</p>
    </>
  );
}
