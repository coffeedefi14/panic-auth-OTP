const sendOtpBtn = document.getElementById("sendOtpBtn");
const verifyBtn = document.getElementById("verifyBtn");
const emailInput = document.getElementById("email");
const panicScreen = document.getElementById("panicScreen");
const countdownEl = document.getElementById("countdown");
const panicMessage = document.getElementById("panicMessage");
const otpInput = document.getElementById("otpInput");
const statusEl = document.getElementById("status");

let countdownTimer = null;

sendOtpBtn.addEventListener("click", async () => {
  const email = emailInput.value;
  if (!email) return alert("Enter email");

  sendOtpBtn.disabled = true;

  try {
    const res = await fetch("/otp/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    const data = await res.json();
    if (!data.success) throw new Error(data.error || "Failed to send OTP");

    // Show panic screen
    panicScreen.classList.remove("hidden");
    emailInput.disabled = true;

    // Start countdown
    let timeLeft = 60;
    countdownEl.textContent = timeLeft;

    countdownTimer = setInterval(() => {
      timeLeft--;
      countdownEl.textContent = timeLeft;
      if (timeLeft <= 0) {
        clearInterval(countdownTimer);
        statusEl.textContent = "Time expired! Request a new code.";
      }
    }, 1000);

    // Optionally show a placeholder message while email arrives
    panicMessage.textContent = "Check your email! The mainframe melts in 60s!";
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
    if (data.valid) {
      clearInterval(countdownTimer);
      statusEl.textContent = "Success! Mission accomplished.";
      panicMessage.textContent = "";
      panicScreen.style.background = "green";
    } else {
      statusEl.textContent = "Incorrect code! Try again.";
    }
  } catch (err) {
    console.error(err);
    statusEl.textContent = "Verification error";
  }
});
