const getStarted = document.querySelector(".btn-primary");

getStarted.addEventListener("click", goToSignup);

function goToSignup() {
  window.location.href = "/signup";
}

const motherLogin = document.querySelector("#motherLogin");

motherLogin.addEventListener("click", goToSignup);
