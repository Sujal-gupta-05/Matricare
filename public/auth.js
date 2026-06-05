//signup

let currentStep = 1;
const headings = {
  1: {
    h: "Create your <em>account</em>",
    p: "Start your maternal care journey.",
  },
  2: {
    h: "Tell us about <em>yourself</em>",
    p: "We'll personalise your experience.",
  },
  3: {
    h: "Secure your <em>account</em>",
    p: "Choose a strong password to keep your data safe.",
  },
};

function selectRole(r) {
  document
    .getElementById("rolePregnant")
    .classList.toggle("selected", r === "pregnant");
  document
    .getElementById("roleAsha")
    .classList.toggle("selected", r === "asha");
}

function goStep(n) {
  document.getElementById(`step${currentStep}`).classList.add("hidden");
  currentStep = n;
  document.getElementById(`step${n}`).classList.remove("hidden");
  const h = headings[n];
  document.getElementById("stepHeading").querySelector("h1").innerHTML = h.h;
  document.getElementById("stepHeading").querySelector("p").textContent = h.p;
  for (let i = 1; i <= 3; i++) {
    const dot = document.getElementById(`s${i}`);
    const line = i < 3 ? document.getElementById(`l${i}`) : null;
    dot.classList.remove("active", "done");
    if (i < n) {
      dot.classList.add("done");
      dot.textContent = "✓";
    } else if (i === n) {
      dot.classList.add("active");
      dot.textContent = i;
    } else {
      dot.textContent = i;
    }
    if (line) line.classList.toggle("done", i < n);
  }
}

function togglePw(id) {
  const inp = document.getElementById(id);
  inp.type = inp.type === "text" ? "password" : "text";
}

function checkStrength(val) {
  let s = 0;
  if (val.length >= 8) s++;
  if (/[A-Z]/.test(val)) s++;
  if (/[0-9]/.test(val)) s++;
  if (/[^A-Za-z0-9]/.test(val)) s++;
  const colors = ["", "#e05c5c", "#e09040", "#c4b04a", "#7ba68a"];
  const labels = ["", "Weak", "Fair", "Good", "Strong"];
  for (let i = 1; i <= 4; i++)
    document.getElementById(`b${i}`).style.background =
      i <= s ? colors[s] : "var(--border)";
  const lbl = document.getElementById("strengthLabel");
  lbl.textContent = val ? labels[s] : "";
  lbl.style.color = colors[s] || "var(--muted)";
}

// function handleSignup() {
//   const pw = document.getElementById("newPassword").value;
//   const pw2 = document.getElementById("confirmPassword").value;
//   if (pw.length < 8) {
//     alert("Password must be at least 8 characters.");
//     return;
//   }
//   if (pw !== pw2) {
//     alert("Passwords do not match.");
//     return;
//   }
//   alert("Account created! Redirecting to login…");
//   window.location.href = "/login";
// }


async function handleSignup() {

    const firstName = document.getElementById("firstName").value;

    const lastName = document.getElementById("lastName").value;

    const mobile = document.getElementById("mobile").value;

    const password = document.getElementById("newPassword").value;

    const confirmPassword = document.getElementById("confirmPassword").value;

    // Selected role
    let role = "mother";

    if(document.getElementById("roleAsha").classList.contains("selected")){
        role = "asha";
    }

    // Full Name
    const name = firstName + " " + lastName;

    // Password Validation
    if(password !== confirmPassword){

        alert("Passwords do not match");

        return;
    }

    try{

        const response = await fetch("/signup", {

            method: "POST",

            headers:{
                "Content-Type":"application/json"
            },

            body: JSON.stringify({
                name,
                mobile,
                password,
                role
            })

        });

        const result = await response.text();

        alert(result);

        if(result === "User Registered Successfully"){

            window.location.href = "/login";

        }

    } catch(err){

        console.log(err);

        alert("Signup Failed");

    }

}




async function handleLogin() {

    // Get input values
    const mobile = document.getElementById("pw-mobile").value;

    const password = document.getElementById("pw-pass").value;

    try{

        const response = await fetch("/login", {

            method: "POST",

            headers:{
                "Content-Type":"application/json"
            },

            body: JSON.stringify({
                mobile,
                password
            })

        });

        const result = await response.text();

        alert(result);

        // Successful Login
     
if(result === "SETUP_PROFILE"){

    window.location.href = "/setup-profile";

}
else if(result === "HOME"){

    window.location.href = "/home";

}

    } catch(err){

        console.log(err);

        alert("Login Failed");

    }

}



function validateStep1() {
  const pregnantSelected = document
    .getElementById("rolePregnant")
    .classList.contains("selected");
  const ashaSelected = document
    .getElementById("roleAsha")
    .classList.contains("selected");
  if (!pregnantSelected && !ashaSelected) {
    alert("Please select your role before continuing.");
    return;
  }
  goStep(2);
}

function validateStep2() {
  const firstName = document.getElementById("firstName").value.trim();
  const lastName = document.getElementById("lastName").value.trim();
  const mobile = document.getElementById("mobile").value.trim();

  if (!firstName) {
    alert("Please enter your first name.");
    document.getElementById("firstName").focus();
    return;
  }
  if (!lastName) {
    alert("Please enter your last name.");
    document.getElementById("lastName").focus();
    return;
  }
  if (!mobile) {
    alert("Please enter your mobile number.");
    document.getElementById("mobile").focus();
    return;
  }
  if (!/^[6-9]\d{9}$/.test(mobile)) {
    alert("Please enter a valid 10-digit Indian mobile number.");
    document.getElementById("mobile").focus();
    return;
  }
  goStep(3);
}
//login

function showTab(type) {
  const tabs = document.querySelectorAll(".tab");
  if (type === "password") {
    document.getElementById("passwordLogin").classList.remove("hidden");
    document.getElementById("otpLogin").classList.add("hidden");
    tabs[0].classList.add("active");
    tabs[1].classList.remove("active");
  } else {
    document.getElementById("otpLogin").classList.remove("hidden");
    document.getElementById("passwordLogin").classList.add("hidden");
    tabs[1].classList.add("active");
    tabs[0].classList.remove("active");
  }
}
function togglePw(id) {
  const inp = document.getElementById(id);
  inp.type = inp.type === "text" ? "password" : "text";
}
let otpTimer;
function sendOtp(btn) {
  const mob = document.getElementById("otp-mobile").value.trim();
  if (!mob) {
    document.getElementById("otp-mobile").focus();
    return;
  }
  btn.disabled = true;
  let s = 30;
  btn.textContent = `${s}s`;
  otpTimer = setInterval(() => {
    s--;
    btn.textContent = s > 0 ? `${s}s` : "Resend";
    if (s <= 0) {
      clearInterval(otpTimer);
      btn.disabled = false;
    }
  }, 1000);
}

