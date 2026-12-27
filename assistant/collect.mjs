// Collects what the assistant may read: project texts, .md notes, file names and commit messages.
// It never saves code. Run: node assistant/collect.mjs
import { readFileSync, writeFileSync } from "node:fs";

const OWNER = "ayush6645";
const NOTE_LENGTH = 9000;
const NOTES_EACH = 6;
const SKIP = /(^|\/)(node_modules|venv|\.venv|site-packages|dist|build|\.git[^/]*|\.claude|\.agents)\/|licen[sc]e/i;
const COMPANY = /brick/i; // company work stays out, also when a repo is public
const PRIVATE = /(pass(word|wd)?|pwd|secret|api[ _-]?key|token|login|credential)\b.*[:=|]/i;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/g;
const PHONE = /\+\d[\d\s-]{8,}\d|\b\d{10}\b/g;

const headers = { "User-Agent": "portfolio-notes", Accept: "application/vnd.github+json" };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function github(path) {
  const answer = await fetch(`https://api.github.com/${path}`, { headers });
  if (answer.status === 409) return null; // an empty repo
  if (!answer.ok) throw new Error(`${path}: ${answer.status}`);
  return answer.json();
}

const clean = (text) =>
  text
    .split("\n")
    .filter((line) => !PRIVATE.test(line))
    .join("\n")
    .replace(EMAIL, "[email]")
    .replace(PHONE, "[phone]")
    .slice(0, NOTE_LENGTH);

async function readRepo(repo) {
  const tree = await github(`repos/${OWNER}/${repo.name}/git/trees/${repo.default_branch}?recursive=1`);
  if (!tree) return null;
  const files = tree.tree.filter((file) => file.type === "blob" && !SKIP.test(file.path)).map((file) => file.path);
  const wanted = files
    .filter((path) => /\.md$/i.test(path))
    .sort((a, b) => a.split("/").length - b.split("/").length)
    .slice(0, NOTES_EACH);
  const notes = {};
  for (const path of wanted) {
    const url = `https://raw.githubusercontent.com/${OWNER}/${repo.name}/${repo.default_branch}/${encodeURI(path)}`;
    notes[path] = clean(await (await fetch(url)).text());
  }
  const commits = await github(`repos/${OWNER}/${repo.name}/commits?per_page=8`);
  return {
    name: repo.name,
    about: repo.description,
    language: repo.language,
    branch: repo.default_branch,
    lastPush: repo.pushed_at.slice(0, 10),
    files: files.slice(0, 150),
    commits: commits.map(({ commit }) => `${commit.author.date.slice(0, 10)} ${clean(commit.message.split("\n")[0])}`),
    notes,
  };
}

const site = new Function(`${readFileSync(new URL("../js/data.js", import.meta.url), "utf8")}; return PROJECTS;`)();
const projects = site.map(({ name, status, label, tagline, text, facts, stack, live, repo, privateCode }) => ({
  name, status, label, tagline, text, facts, stack, live, repo, privateCode,
}));
const list = await github(`users/${OWNER}/repos?per_page=100&sort=pushed`);
const own = list.filter((repo) => !repo.fork && !repo.private && !COMPANY.test(repo.name) && repo.name !== "portfolio");
const repos = (await Promise.all(own.map(readRepo))).filter(Boolean);
writeFileSync(new URL("notes.json", import.meta.url), JSON.stringify({ projects, repos }, null, 1));
console.log(`${projects.length} projects, ${repos.length} repos`);
