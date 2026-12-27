// Shared by every page: header, footer, pictures, films and movement.
const page = document.body.dataset.page;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const PAGES = [
  ["index.html", "Front page", "front"],
  ["projects.html", "Projects", "projects"],
  ["about.html", "Profile", "about"],
];

const icon = (path) =>
  `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const ICONS = {
  out: icon("M7 17 17 7M8 7h9v9"),
  down: icon("M12 5v14M6 13l6 6 6-6"),
  right: icon("M5 12h14M13 6l6 6-6 6"),
  left: icon("M19 12H5M11 6l-6 6 6 6"),
  up: icon("M12 19V5M6 11l6-6 6 6"),
  play: icon("M8 5l11 7-11 7z"),
  plus: icon("M12 5v14M5 12h14"),
  expand: icon("M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"),
  copy: icon("M9 9h11v11H9zM15 9V4H4v11h5"),
  lock: icon("M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3"),
};

const outside = 'target="_blank" rel="noreferrer"';
const textLink = (href, label) =>
  `<a class="arrow-link" href="${href}" ${outside}>${label}${ICONS.out}</a>`;

function projectLinks(project) {
  const links = [];
  if (project.live) links.push(textLink(project.live, "Open the live site"));
  if (project.repo) links.push(textLink(`${ME.github}/${project.repo}`, "Read the code"));
  if (project.drive) links.push(textLink(project.drive, "Film on Google Drive"));
  if (project.privateCode) links.push(`<span class="mono private">${ICONS.lock} Private code, company work</span>`);
  return links.length ? `<div class="links">${links.join("")}</div>` : "";
}

function plate(project, figure) {
  if (!project.image) return "";
  const picture = `<img src="assets/${project.image}" alt="${project.name}" loading="lazy"><i class="dots"></i>`;
  const frame = project.film
    ? `<div class="frame film"><button class="poster" data-film="${project.film}" aria-label="Play the ${project.name} film">${picture}
        <span class="play">${ICONS.play}Play ${project.length}</span></button></div>`
    : `<div class="frame">${picture}</div>`;
  const note = project.film ? `${project.name}, the film. Tap to play.` : project.name;
  return `<figure class="plate">${frame}<figcaption><b>Fig. ${figure}</b> ${note}</figcaption></figure>`;
}

function factFile(project) {
  const facts = (project.facts || []).map((fact) => `<li>${fact}</li>`).join("");
  return `<div class="fact-file"><h4>Fact file</h4>
    ${facts ? `<ul>${facts}</ul>` : ""}
    <p class="stack">${project.stack.join(" · ")}</p></div>`;
}

// ---------- Header and footer ----------
function drawHeader() {
  const links = PAGES.map(
    ([href, label, id]) =>
      `<a href="${href}" ${id === page ? 'aria-current="page"' : ""}>${label}</a>`
  ).join("");
  document.body.insertAdjacentHTML(
    "afterbegin",
    `<div class="progress"></div>
    <header class="top"><div class="wrap">
      <a class="brand" href="index.html" aria-label="${ME.name}, front page">
        <span>${ME.paper}</span><span>${ME.name}</span></a>
      <nav aria-label="Pages">${links}</nav>
      <a class="resume" href="${ME.resume}" target="_blank">Résumé${ICONS.out}</a>
      <button class="button ask-button" data-ask>Ask anything about Gyan</button>
      <button class="contents" aria-expanded="false">Contents</button>
    </div></header>`
  );
  const button = $(".contents");
  const toggle = (open) => {
    document.body.classList.toggle("menu-open", open);
    button.setAttribute("aria-expanded", open);
    button.textContent = open ? "Close" : "Contents";
  };
  button.addEventListener("click", () => toggle(!document.body.classList.contains("menu-open")));
  $(".top nav").addEventListener("click", () => toggle(false));
  addEventListener("keydown", (event) => event.key === "Escape" && toggle(false));
}

function drawFooter() {
  const pages = PAGES.map(([href, label]) => `<li><a href="${href}">${label}</a></li>`).join("");
  const films = FILMS.map((film) => `<li><a href="${film.aside ? "index.html#also" : film.featured ? "index.html#features" : "projects.html"}">${film.name}</a><small>${film.length}</small></li>`).join("");
  document.body.insertAdjacentHTML(
    "beforeend",
    `<footer><div class="wrap">
      <div class="double"></div>
      <div class="columns">
        <div><h3>On this site</h3><ul>${pages}</ul></div>
        <div><h3>Films</h3><ul>${films}</ul></div>
        <div><h3>Find me online</h3><ul>
          <li><a href="${ME.github}" ${outside}>GitHub</a><small>ayush6645</small></li>
          <li><a href="${ME.linkedin}" ${outside}>LinkedIn</a><small>in/gyan-gupta-b2832a347</small></li></ul></div>
        <div><h3>Right now</h3><ul>
          <li><small>Based in</small>${ME.city}, India</li>
          <li><small>Building</small>Speech AI at Brickfolio</li></ul></div>
      </div>
      <p class="thanks">Thanks for reading.</p>
      <div class="last"><span>© ${new Date().getFullYear()} ${ME.name}</span><a href="#">Back to top ${ICONS.up}</a></div>
    </div></footer>`
  );
}

// ---------- Films play in their own place ----------
function player(film) {
  const drive = film.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  if (drive) {
    return `<iframe src="https://drive.google.com/file/d/${drive[1]}/preview" allow="autoplay" allowfullscreen title="Project film"></iframe>`;
  }
  return `<video src="films/${film}" controls preload="auto" playsinline></video>`;
}

// Films load behind their pictures, one after another, as soon as a page opens.
// Visitors who turned on data saving only load a film when they press play.
const saveData = navigator.connection?.saveData;

function addPlayer(frame) {
  if (!$("iframe, video", frame)) {
    frame.insertAdjacentHTML("beforeend", player($("[data-film]", frame).dataset.film));
    $("iframe, video", frame).tabIndex = -1;
  }
  return $("iframe, video", frame);
}

function loadFilms() {
  const next = saveData ? null : $$(".film").find((frame) => !$("iframe, video", frame));
  if (!next) return;
  const film = addPlayer(next);
  // Go on with the next one, also when a film fails to load.
  ["load", "loadeddata", "error"].forEach((type) => film.addEventListener(type, loadFilms, { once: true }));
}

function stopFilms(root = document) {
  $$(".film", root).forEach((frame) => {
    if ($("[data-film]", frame)) return;
    const film = $("iframe, video", frame);
    if (film.tagName === "VIDEO") film.pause();
    else film.src = film.src; // a Drive player only stops when it is loaded again
  });
}

document.addEventListener("click", (event) => {
  const poster = event.target.closest("[data-film]");
  if (poster) {
    stopFilms();
    const film = addPlayer(poster.parentElement);
    poster.remove();
    film.tabIndex = 0;
    film.focus();
    if (film.error) film.load(); // try again after a failed download
    if (film.tagName === "VIDEO") film.play();
  }
  const copy = event.target.closest("[data-copy]");
  if (copy) {
    navigator.clipboard.writeText(ME.email).then(
      () => (copy.lastChild.textContent = "Copied"),
      () => (copy.lastChild.textContent = ME.email)
    );
  }
});

// ---------- Movement ----------
function watch(elements, run) {
  const seen = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        run(entry.target);
        seen.unobserve(entry.target);
      }),
    { rootMargin: "0px 0px -8% 0px" }
  );
  elements.forEach((element) => seen.observe(element));
}

// Turns "0.24" into columns of digits that roll into place.
function rollNumber(element) {
  const value = element.textContent;
  element.setAttribute("aria-label", value);
  element.innerHTML = [...value]
    .map((sign) =>
      /\d/.test(sign)
        ? `<span class="digit" aria-hidden="true"><span style="--to:${sign}">${[..."0123456789"].join("<br>")}</span></span>`
        : `<span aria-hidden="true">${sign}</span>`
    )
    .join("");
}

function startMovement() {
  const bar = $(".progress");
  const onScroll = () => {
    const room = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${room > 0 ? scrollY / room : 0})`;
    document.body.classList.toggle("scrolled", page !== "front" || scrollY > 260);
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (calm) return;
  document.documentElement.classList.add("moving");
  $$(".roll").forEach(rollNumber);
  watch($$(".reveal, .double, .roll, .plate"), (element) => element.classList.add("in"));
}

drawHeader();
drawFooter();
