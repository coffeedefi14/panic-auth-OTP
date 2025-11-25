window.addEventListener("DOMContentLoaded", () => {
  const sendOtpBtn = document.getElementById("sendOtpBtn");
  const verifyBtn = document.getElementById("verifyBtn");
  const emailInput = document.getElementById("email");
  const panicScreen = document.getElementById("panicScreen");
  const countdownEl = document.getElementById("countdown");
  const llmSubjectEl = document.getElementById("llmSubject");
  const llmBodyEl = document.getElementById("llmBody");
  const verifySection = document.getElementById("verifySection");
  const loadingOverlay = document.getElementById("loadingOverlay");
  const statusEl = document.getElementById("status");

  let countdownTimer = null;

  sendOtpBtn.addEventListener("click", async () => {
    const email = emailInput.value;
    if (!email) return alert("Enter email");

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return alert("Please enter a valid email address");
    }

    sendOtpBtn.disabled = true;
    panicScreen.classList.remove("hidden");
    emailInput.disabled = true;

    let otp;

    try {
      loadingOverlay.classList.remove("hidden");
      // 1. Request OTP from backend (server generates and stores OTP)
      const res = await fetch("/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      //console.log("fetch response status:", res.status, res.statusText);

      const data = await res.json();

      if (!data.success) throw new Error(data.error || "Failed to send OTP");
      otp = data.otp; // backend must return OTP in dev / mock mode
      //console.log("otp response data", data);

      llmSubjectEl.textContent = data.subject || `Enter ${otp} now!`;
      llmBodyEl.textContent = data.body || `Enter ${otp} now!`;

      // Start countdown
      let timeLeft = data.expirySeconds || 30; // fallback to 5 minutes if env not set
      countdownEl.textContent = timeLeft;
      countdownTimer = setInterval(() => {
        timeLeft--;
        countdownEl.textContent = timeLeft;
        if (timeLeft <= 0) {
          clearInterval(countdownTimer);
          statusEl.textContent = "Time expired! Request a new code.";
        }
      }, 1000);
      // Show verify section after OTP is generated
      panicScreen.classList.remove("hidden");
      verifySection.classList.remove("hidden");
      loadingOverlay.classList.add("hidden");
    } catch (err) {
      console.error(err);
      alert("Error sending OTP");
      sendOtpBtn.disabled = false;
    }
  });

  verifyBtn.addEventListener("click", async () => {
    const email = emailInput.value;
    const otp = otpInput.value;
    if (!otp) return alert("Enter OTP");

    try {
      const res = await fetch("/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });
      const data = await res.json();
      if (data.success) {
        clearInterval(countdownTimer);
        statusEl.textContent = "Success! Mission accomplished.";
        panicScreen.style.background = "green";
      } else {
        statusEl.textContent = "Incorrect code! Try again.";
      }
    } catch (err) {
      console.error(err);
      statusEl.textContent = "Verification error";
    }
  });
});
