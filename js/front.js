// Fills the front page from data.js
// The side column shows a project that is not already under Features.
const also = PROJECTS.find((project) => project.aside);
const sideLink = (href, label, arrow, extra = "") =>
  `<li><a href="${href}" ${extra}><b>${label}</b>${ICONS[arrow]}</a></li>`;

$("#showing").textContent = `${FILMS.length} films now showing`;
$("#edition").textContent = `Portfolio · ${new Date().getFullYear()} edition`;

let letter = 0;
$(".masthead").innerHTML = [...ME.name]
  .map((sign) => (sign === " " ? " " : `<span aria-hidden="true"><i style="--n:${letter++}">${sign}</i></span>`))
  .join("");

$("#down").innerHTML = ICONS.down;
$("#here").innerHTML =
  sideLink("#features", "Films and features", "down") +
  sideLink("#clippings", "Certificates", "down") +
  sideLink("#contact", "Contact", "down") +
  sideLink("#numbers", "By the numbers", "down");
$("#pages").innerHTML =
  sideLink("projects.html", "All projects", "right") + sideLink("about.html", "About me", "right");
$("#online").innerHTML =
  sideLink(ME.github, "GitHub", "out", outside) + sideLink(ME.linkedin, "LinkedIn", "out", outside);

$("#also").innerHTML = `<span class="mono red-text">Also inside</span>${plate(also, 2)}
  <h4>${also.name}</h4><p><i>${also.tagline}.</i></p>${projectLinks(also)}`;

// The moving line shows skills, because the numbers have their own section.
const news = [
  "Speech recognition",
  "AI agents",
  "MCP",
  "RAG",
  "Model fine-tuning",
  "Evaluation",
  "FastAPI",
  "PostgreSQL",
  "Docker",
  "AWS",
];
$("#wire").innerHTML = [...news, ...news, ...news, ...news].map((line) => `<span>${line}</span>`).join("");

$("#story-count").textContent = `${FEATURED.length} stories`;
$("#feature-list").innerHTML = FEATURED.map(
  (project, i) => `<article class="feature">
    <div class="reveal">
      <p class="number">No. ${String(i + 1).padStart(2, "0")}</p>
      <p class="mono red-text">${project.label}</p>
      <h3>${project.name}</h3>
      <p class="tagline">${project.tagline}</p>
      <p>${project.text}</p>
      ${factFile(project)}
      ${projectLinks(project)}
    </div>
    ${plate(project, i + 3)}
  </article>`
).join("");

$("#archive-names").textContent = PROJECTS.filter((project) => !project.featured && !project.aside)
  .map((project) => project.name)
  .join(" · ");
$("#all-button").innerHTML = `All ${PROJECTS.length} projects${ICONS.right}`;

$("#expand").innerHTML = ICONS.expand;
$("#certificate").addEventListener("click", () => $("#viewer").showModal());
$("#viewer").addEventListener("click", (event) => event.target.id === "viewer" && event.target.close());
$("#copy").innerHTML = `${ICONS.copy}<span>Copy address</span>`;

loadFilms();
startMovement();
