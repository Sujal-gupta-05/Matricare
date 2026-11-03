// Profile form: calculates the expected due date from the pregnancy week.
const weekInput = document.getElementById("pregnancyWeekInput");
const dueDateDisplay = document.getElementById("dueDateDisplay");
const dueDateHidden = document.getElementById("dueDateInput");
const FULL_TERM_WEEKS = 40;

function setDueDate(isoDate) {
  dueDateDisplay.value = isoDate;
  dueDateHidden.value = isoDate;
}

function updateDueDate() {
  const week = parseInt(weekInput.value, 10);
  if (!week || week < 1 || week > FULL_TERM_WEEKS) {
    setDueDate("");
    return;
  }
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + (FULL_TERM_WEEKS - week) * 7);
  setDueDate(dueDate.toISOString().split("T")[0]);
}

if (weekInput) {
  weekInput.addEventListener("input", updateDueDate);
  // The week may already be filled in while the due date is still empty.
  if (weekInput.value && !dueDateHidden.value) updateDueDate();
}
