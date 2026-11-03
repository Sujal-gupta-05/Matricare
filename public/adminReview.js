// Reject modal on the admin ASHA detail page: start empty, focus the reason box.
const rejectModal = document.getElementById("rejectModal");

if (rejectModal) {
  const reasonInput = document.getElementById("rejectReason");
  rejectModal.addEventListener("show.bs.modal", () => {
    reasonInput.value = "";
  });
  rejectModal.addEventListener("shown.bs.modal", () => reasonInput.focus());
}
