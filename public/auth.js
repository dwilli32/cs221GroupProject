// Frontend authentication

async function api(path, method = "GET", body) {
  const res = await fetch(path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    keepalive: true, // lets a save finish even if you change pages
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || "Alert! Something went wrong.");
    error.status = res.status;
    throw error;
  }
  return data;
}

// Navigation link: "Sign In" when logged out, the UserID when logged in
function updateNav(userID) {
  const link = document.querySelector('.nav-links a[href="account.html"]');
  if (link) link.textContent = userID || "Sign In";
}

document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("authentication-form");
  const signedIn = document.getElementById("signedIn");
  const welcomeText = document.getElementById("welcomeText");
  const signOutBTN = document.getElementById("signOutBTN");
  const message = document.getElementById("authMessage");
  const heading = document.querySelector("main h1");

  function showSignedIn(userID) {
    updateNav(userID);
    if (!form) return;
    form.hidden = true;
    signedIn.hidden = false;
    heading.textContent = "Account";
    welcomeText.textContent = `Welcome, ${userID}!`;
  }

  function showSignedOut() {
    updateNav(null);
    if (!form) return;
    form.hidden = false;
    signedIn.hidden = true;
    heading.textContent = "Sign In";
  }

  // Recover session
  try {
    const me = await api("/api/me");
    showSignedIn(me.userID);
    await syncColors(me.userID);
  } catch (err) {
    showSignedOut();
    if (err.status === 401) clearAccountColors();
  }

  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Both buttons are type="submit", so check which one was clicked.
    const action = e.submitter && e.submitter.id === "signUpBTN" ? "signup" : "login";
    const userID = document.getElementById("userID").value.trim();
    const password = document.getElementById("password").value;

    message.textContent = "";
    if (action === "signup") {
      if (!/^[A-Za-z0-9_]{3,20}$/.test(userID)) {
        message.textContent = "UserID must be 3-20 letters, numbers, or underscores.";
        return;
      }
      if (password.length < 6) {
        message.textContent = "Password must be at least 6 characters.";
        return;
      }
    }

    const buttons = form.querySelectorAll("button");
    buttons.forEach((b) => (b.disabled = true));
    message.textContent = action === "signup" ? "Creating account..." : "Signing in...";

    try {
      const user = await api(`/api/${action}`, "POST", { userID, password });
      form.reset();
      message.textContent = "";
      showSignedIn(user.userID);
      await syncColors(user.userID);
    } catch (err) {
      message.textContent = err.message;
    } finally {
      buttons.forEach((b) => (b.disabled = false));
    }
  });

  signOutBTN.addEventListener("click", async () => {
    await api("/api/logout", "POST");
    clearAccountColors();
    showSignedOut();
  });
});

async function saveColor(hex) {
  return api("/api/colors", "POST", { hex });
}
async function loadColors() {
  return api("/api/colors");
}
async function deleteColor(hex) {
  return api(`/api/colors/${hex.replace("#", "")}`, "DELETE");
}

// Synced color library
// "colorOwner" records whose account the colors in this browser belong to

// Load the account's colors into this browser
async function syncColors(userID) {
  try {
    // Colors starred while signed out get added to the account
    if (!localStorage.getItem("colorOwner")) {
      for (const color of getSavedColors()) {
        await saveColor(color.hex);
      }
    }

    const { colors } = await loadColors();
    const local = getSavedColors();

    // The server only stores HEX, so look up RGB and name when needed
    const fullColors = await Promise.all(colors.map(async (hex) => {
      const known = local.find((c) => c.hex.toLowerCase() === hex);
      if (known) return known;

      const rgb = {};
      const name = {};
      await getColorInfo(hex, rgb, name);
      return { hex, rgb: rgb.textContent, name: name.textContent };
    }));

    localStorage.setItem("savedColors", JSON.stringify(fullColors));
    localStorage.setItem("colorOwner", userID);
    displayLibraryColors();
  } catch (err) {
    console.log("Could not sync colors:", err);
  }
}

// Remove account colors from this browser after signing out
function clearAccountColors() {
  if (!localStorage.getItem("colorOwner")) return;
  localStorage.removeItem("colorOwner");
  localStorage.removeItem("savedColors");
  displayLibraryColors();
}

// Send a change to the server, only when signed in
function syncChange(change, hex) {
  if (!localStorage.getItem("colorOwner")) return;
  change(hex).catch((err) => console.log("Could not sync color:", err));
}