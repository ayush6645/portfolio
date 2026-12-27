// The project list: topic tabs, and rows that open one at a time
const kinds = ["All", ...new Set(PROJECTS.map((project) => project.kind))];
const ofKind = (kind) => PROJECTS.filter((project) => kind === "All" || project.kind === kind);

$("#count").textContent = `${PROJECTS.length} entries`;
$("#tabs").innerHTML = kinds
  .map((kind) => `<button data-kind="${kind}">${kind}<sup>${ofKind(kind).length}</sup></button>`)
  .join("");

function drawRow(project, i) {
  const live = project.status === "Live" ? "live-now" : "";
  return `<article class="row">
    <button class="row-head" aria-expanded="false">
      <span class="mono red-text">${String(i + 1).padStart(2, "0")}</span>
      <b>${project.name}</b>
      <span class="mono kind">${project.kind}${project.film ? " · Film" : ""}</span>
      <span class="mono status ${live}">${project.status}</span>
      <span class="plus">${ICONS.plus}</span>
    </button>
    <div class="row-body"><div><div class="row-inner">
      <div>
        <p class="mono red-text">${project.label}</p>
        <p class="tagline">${project.tagline}</p>
        <p>${project.text}</p>
        ${projectLinks(project)}
      </div>
      <div>${project.image ? plate(project, i + 1) : ""}${factFile(project)}</div>
    </div></div></div>
  </article>`;
}

function openRow(row) {
  $$(".row").forEach((other) => {
    const open = other === row && !other.classList.contains("open");
    other.classList.toggle("open", open);
    $(".row-head", other).setAttribute("aria-expanded", open);
    if (!open) stopFilms(other);
    if (open) $$(".plate", other).forEach((picture) => picture.classList.add("in"));
  });
}

function show(kind) {
  $$("#tabs button").forEach((tab) => tab.setAttribute("aria-pressed", tab.dataset.kind === kind));
  $("#rows").innerHTML = ofKind(kind).map(drawRow).join("");
  openRow($(".row"));
  loadFilms();
}

$("#tabs").addEventListener("click", (event) => {
  const tab = event.target.closest("button");
  if (tab) show(tab.dataset.kind);
});
$("#rows").addEventListener("click", (event) => {
  const head = event.target.closest(".row-head");
  if (head) openRow(head.parentElement);
});

$$("[data-icon]").forEach((label) => label.insertAdjacentHTML("beforeend", ` ${ICONS[label.dataset.icon]}`));
show("All");
startMovement();
