// The assistant that answers questions about Gyan. The talk lives only in this page: a reload clears it.
const local = location.hostname === "localhost";
const ASK = {
  url: local ? "http://localhost:4174/ask" : "https://ask-gyan.ayush6645.workers.dev/ask",
  siteKey: local ? "1x00000000000000000000AA" : "0x4AAAAAAHEaWMaXtuYhykvK",
  length: 400,
};
const IDEAS = [
  "What does Gyan do at Brickfolio?",
  "Which project shows the strongest AI skills?",
  "What has Gyan worked on this week?",
  "How is the anukram code organised?",
];
const LINKS = /(https?:\/\/[^\s)]+[^\s).,;!?]|[\w.+-]+@[\w-]+\.\w+)/g;
const SAFE = [ME.linkedin, ME.github, ME.email, ...PROJECTS.map((project) => project.live).filter(Boolean)];

document.body.insertAdjacentHTML(
  "beforeend",
  `<button class="button ask-button ask-float" data-ask>Ask about Gyan</button>
  <dialog class="desk" aria-labelledby="desk-title">
    <div class="desk-head">
      <div><span class="mono red-text">The question desk</span><button class="button desk-close">Close</button></div>
      <h2 id="desk-title">Ask anything <em>about Gyan.</em></h2><div class="double"></div>
    </div>
    <div class="talk" role="log" aria-live="polite">
      <p>I am Gyan's AI assistant. I read the project notes and public GitHub activity, and show where each answer comes from.</p>
      <div class="ideas">${IDEAS.map((idea) => `<button>${idea}</button>`).join("")}</div>
    </div>
    <form>
      <div class="ask-line"><textarea rows="1" maxlength="${ASK.length}" aria-label="Your question" placeholder="Type your question"></textarea>
        <button class="button red">Ask</button></div>
      <div class="person"></div>
      <small>AI answers can be wrong. Please don't share private details. This chat is gone after a reload.</small>
    </form>
  </dialog>`
);

const desk = $(".desk");
const talk = $(".talk");
const box = $(".desk textarea");
const send = $(".desk form .button");
const turns = [];
let cameFrom;

function openDesk(from) {
  cameFrom = from;
  document.body.classList.remove("menu-open");
  document.body.classList.add("asking");
  if (!desk.open) desk.show();
  box.focus();
  if (!pass) checkEarly();
}

function closeDesk() {
  desk.close();
  document.body.classList.remove("asking");
  cameFrom?.focus();
}

// ---------- The check for bots, by Cloudflare ----------
let checkReady;
let widget;
let passed;
let pass; // given by the server after one check

function loadCheck() {
  checkReady ??= new Promise((done, fail) => {
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.onload = done;
    script.onerror = () => {
      checkReady = null;
      script.remove();
      fail(new Error("The check for bots could not load. Please allow it and try again."));
    };
    document.head.append(script);
  });
  return checkReady;
}

function status(text) {
  const label = $(".setting .mono");
  if (label) label.textContent = text;
}

async function provePerson() {
  await loadCheck();
  return new Promise((done, fail) => {
    const giveUp = setTimeout(() => fail(new Error("The check for bots took too long. Please try again.")), 120000);
    passed = (token) => (clearTimeout(giveUp), done(token));
    if (widget) turnstile.reset(widget);
    else {
      widget = turnstile.render($(".person"), {
        sitekey: ASK.siteKey,
        appearance: "interaction-only",
        execution: "execute",
        theme: "light",
        "before-interactive-callback": () => status((waitingFor = "Please tick the box below")),
        "after-interactive-callback": () => status((waitingFor = "Looking it up")),
        callback: (token) => passed(token),
      });
    }
    turnstile.execute(widget);
  });
}

// The check starts when the chat opens, so the first answer does not wait for it.
let early;
let waitingFor = "Looking it up";
function checkEarly() {
  if (early && Date.now() - early.time < 240000) return; // a check is good for 5 minutes
  early = { time: Date.now(), token: provePerson() };
  early.token.catch(() => (early = null)); // tried again with the question
}

async function takeCheck() {
  checkEarly();
  status(waitingFor);
  const result = await early.token;
  early = null; // each check works once
  status("Looking it up");
  return result;
}

// ---------- The talk ----------
function add(kind, ...children) {
  const item = document.createElement("div");
  item.className = kind;
  item.append(...children);
  talk.append(item);
  item.scrollIntoView({ block: "nearest" });
  return item;
}

function link(url, label) {
  const element = document.createElement("a");
  element.href = url;
  element.textContent = label;
  element.target = "_blank";
  element.rel = "noreferrer";
  return element;
}

// Answers are shown as plain text. Only known addresses become links.
function paragraph(text) {
  const element = document.createElement("p");
  const plain = text.replace(/\*\*|`/g, "").replace(/^\s*[*-] /gm, "• ");
  plain.split(LINKS).forEach((part) => {
    const safe = SAFE.some((address) => part.replace(/\/$/, "") === address.replace(/\/$/, ""));
    element.append(safe ? link(part.includes("@") ? `mailto:${part}` : part, part) : part);
  });
  return element;
}

function proof(sources) {
  const element = document.createElement("div");
  element.className = "proof";
  element.innerHTML = `<span class="mono">Proof</span>`;
  sources.forEach(({ label, url }) => {
    const source = link(url, label);
    source.insertAdjacentHTML("beforeend", ICONS.out);
    element.append(source);
  });
  return element;
}

async function fetchAnswer(question) {
  const token = pass ? "" : await takeCheck();
  const response = await fetch(ASK.url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, token, pass, history: turns.slice(-4) }),
  }).catch(() => {
    throw new Error("The assistant can't be reached. Please try again.");
  });
  if (response.status === 403 && pass) {
    pass = null; // too old: check once more
    return fetchAnswer(question);
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  pass = result.pass;
  return result;
}

async function askQuestion(question) {
  if (!question || send.disabled) return;
  send.disabled = true;
  $(".ideas")?.remove();
  box.value = "";
  add("asked", question);
  const waiting = add("answered setting");
  waiting.innerHTML = `<i></i><i></i><i></i><span class="mono">Looking it up</span>`;
  try {
    const { answer, sources } = await fetchAnswer(question);
    waiting.remove();
    const item = add("answered", paragraph(answer));
    if (sources.length) item.append(proof(sources));
    item.scrollIntoView({ block: "nearest" });
    turns.push({ question, answer });
  } catch (error) {
    waiting.remove();
    add("answered problem", paragraph(error.message));
    box.value = question;
  }
  send.disabled = false;
}

document.addEventListener("click", (event) => {
  const from = event.target.closest("[data-ask]");
  if (from) openDesk(from);
});
$(".desk-close").addEventListener("click", closeDesk);
$(".ideas").addEventListener("click", (event) => event.target.closest("button") && askQuestion(event.target.textContent));
$(".desk form").addEventListener("submit", (event) => {
  event.preventDefault();
  askQuestion(box.value.trim());
});
box.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
  event.preventDefault();
  askQuestion(box.value.trim());
});
desk.addEventListener("keydown", (event) => event.key === "Escape" && closeDesk());
