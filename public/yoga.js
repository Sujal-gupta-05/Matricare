// Yoga & Exercises page: builds the trimester panels and the exercise-steps modal.
import { esc } from "./dom.js";
import { yogaData } from "./yogaData.js";

const TRIMESTER_IDS = ["first", "second", "third"];
const modalElement = document.getElementById("exerciseModal");

function renderIntro() {
  document.getElementById("clearanceNotice").textContent = yogaData.notice;

  document.getElementById("guidelinesList").innerHTML = yogaData.guidelines
    .map((guideline) => `<li class="mb-1">${esc(guideline)}</li>`)
    .join("");
}

function exerciseCardHtml(trimesterId, exercise, index) {
  return `
    <div class="col">
      <div class="card h-100 yoga-exercise-card">
      <img
        src="${esc(exercise.image)}"
        class="yoga-exercise-image"
        alt="${esc(exercise.title)}"
        width="928"
        height="1152"
        loading="lazy"
      >

        <div class="card-body d-flex flex-column">
          <h3 class="h6 yoga-exercise-title">${esc(exercise.title)}</h3>

          <p class="small text-body-secondary">
            ${esc(exercise.benefit)}
          </p>

          <p class="text-meta mt-auto mb-2">
            ${exercise.steps.length} steps · Caution included
          </p>

          <button
            type="button"
            class="btn btn-outline-secondary btn-sm align-self-start"
            data-trimester="${trimesterId}"
            data-index="${index}"
          >
            View Steps
          </button>
        </div>
      </div>
    </div>`;
}

function renderTrimester(id) {
  const trimester = yogaData.trimesters[id];
  const focus =
    trimester.focus.charAt(0).toUpperCase() + trimester.focus.slice(1);

  document.getElementById(id).innerHTML = `
    <h2 class="section-title mb-1">${esc(trimester.label)}</h2>

    <p class="small text-body-secondary mb-3">
      Weeks ${esc(trimester.weeks)} · ${esc(focus)}
    </p>

    <div class="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
      ${trimester.exercises
        .map((exercise, index) => exerciseCardHtml(id, exercise, index))
        .join("")}
    </div>`;
}

function openExercise(trimesterId, index) {
  const trimester = yogaData.trimesters[trimesterId];
  const exercise = trimester && trimester.exercises[index];

  if (!exercise) return;

  document.getElementById("modal-trim").textContent =
    `${trimester.short} Trimester · Weeks ${trimester.weeks}`;

  document.getElementById("modal-title").textContent = exercise.title;
  document.getElementById("modal-desc").textContent = exercise.benefit;
  document.getElementById("modal-caution").textContent = exercise.caution;

  document.getElementById("modal-steps").innerHTML = exercise.steps
    .map((step) => `<li>${esc(step)}</li>`)
    .join("");

  bootstrap.Modal.getOrCreateInstance(modalElement).show();
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-trimester]");

  if (button) {
    openExercise(
      button.dataset.trimester,
      Number(button.dataset.index)
    );
  }
});

renderIntro();
TRIMESTER_IDS.forEach(renderTrimester);