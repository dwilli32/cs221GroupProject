const generateBtn = document.getElementById("generateBtn");
const colorGrid = document.getElementById("colorGrid");
const themeBtn = document.getElementById("themeBtn");

const decreaseBtn = document.getElementById("decreaseBtn");
const increaseBtn = document.getElementById("increaseBtn");
const paletteSizeDisplay = document.getElementById("paletteSize");

let paletteSize = 8;

// Generate a random HEX color
function generateRandomColor() {
    const randomColor = Math.floor(Math.random() * 16777215).toString(16);
    return "#" + randomColor.padStart(6, "0");
}

// Copy HEX code
function copyHex(color) {
    navigator.clipboard.writeText(color.toUpperCase());
    alert("Copied " + color.toUpperCase() + " to clipboard!");
}

// Get RGB value and color name from The Color API
// https://www.thecolorapi.com/docs
async function getColorInfo(color, rgbValue, colorName) {
    try {
        const response = await fetch(
            `https://www.thecolorapi.com/id?hex=${color.replace("#", "")}`
        );
        if (!response.ok) {
            throw new Error("API request failed");
        }
        const data = await response.json();
        rgbValue.textContent = data.rgb.value.replace("rgb(", "RGB (");
        colorName.textContent = data.name.value;
    }
    catch (error) {
        console.log("Error getting color information:", error);
        rgbValue.textContent = "RGB Unavailable";
        colorName.textContent = "Name Unavailable";
    }
}

// Generate the color palette
function generatePalette() {
    // Clear previous colors
    colorGrid.innerHTML = "";

    // Generate colors based on selected palette size
    for (let i = 0; i < paletteSize; i++) {
        const color = generateRandomColor();

        // Color card
        const colorCard = document.createElement("div");
        colorCard.classList.add("color-card");

        // Color box
        const colorBox = document.createElement("div");
        colorBox.style.backgroundColor = color;
        colorBox.style.height = "130px";
        colorBox.style.width = "90%";
        colorBox.style.flexShrink = "0";
        colorBox.style.borderRadius = "12px 12px 0 0";

        // Color information box
        const colorCode = document.createElement("div");
        colorCode.classList.add("color-code");

        // HEX code
        const hexCode = document.createElement("span");
        hexCode.classList.add("hex-code");
        hexCode.textContent = color.toUpperCase();

        // RGB value
        const rgbValue = document.createElement("span");
        rgbValue.classList.add("rgb-value");
        rgbValue.textContent = "Loading RGB...";

        // Color name
        const colorName = document.createElement("span");
        colorName.classList.add("color-name");
        colorName.textContent = "Loading name...";

        // Color box
        colorCode.appendChild(hexCode);
        colorCode.appendChild(rgbValue);
        colorCode.appendChild(colorName);

        // Copy button
        const copyBtn = document.createElement("button");
        copyBtn.classList.add("copy-btn");
        copyBtn.innerHTML = '<img src="images/copy.png" alt="Copy">';

        copyBtn.addEventListener("click", function() {
            copyHex(color);
        });
        colorCode.appendChild(copyBtn);

        // Added star bookmark button aligned to right of color tab
        const bookmarkBtn = document.createElement("button");
        bookmarkBtn.classList.add("bookmark-btn", "star-bookmark-btn");
        if (isColorSaved(color)) {
            bookmarkBtn.textContent = "★";
            bookmarkBtn.classList.add("saved");
        } else {
            bookmarkBtn.textContent = "☆";
        }
        bookmarkBtn.addEventListener("click", function() {
            toggleSavedColor(color, rgbValue.textContent, colorName.textContent, bookmarkBtn);
        });
        colorCode.appendChild(bookmarkBtn);

        // Color card
        colorCard.appendChild(colorBox);
        colorCard.appendChild(colorCode);
        colorGrid.appendChild(colorCard);

        // Get information for generated color
        getColorInfo(color, rgbValue, colorName);
    }
}

// Update the palette size display
function updatePaletteSize() {
    paletteSizeDisplay.textContent = paletteSize;
}

if (decreaseBtn) {
    decreaseBtn.addEventListener("click", function() {
        if (paletteSize > 1) {
            paletteSize--;
            updatePaletteSize();
        }
    });
}

if (increaseBtn) {
    increaseBtn.addEventListener("click", function() {
        if (paletteSize < 8) {
            paletteSize++;
            updatePaletteSize();
        }
    });
}

// Generate button
if (generateBtn) {
    generateBtn.addEventListener("click", generatePalette);
}

// Dark/Light mode
const themeIcon = document.getElementById("themeIcon");

if (localStorage.getItem("theme") === "dark") {
    document.documentElement.classList.add("dark-theme");

    if (themeIcon) {
        themeIcon.src = "images/light.png";
        themeIcon.alt = "Sun";
    }
}

if (themeBtn) {
    themeBtn.addEventListener("click", function() {
        document.documentElement.classList.toggle("dark-theme");

        // Save selected theme
        if (document.documentElement.classList.contains("dark-theme")) {
            localStorage.setItem("theme", "dark");
            if (themeIcon) {
                themeIcon.src = "images/light.png";
                themeIcon.alt = "Light Mode";
            }
        }
        else {
            localStorage.setItem("theme", "light");
            if (themeIcon) {
                themeIcon.src = "images/dark.png";
                themeIcon.alt = "Dark Mode";
            }
        }
    });
}

// Generate palette when site loads
if (colorGrid) {
    generatePalette();
}

// Added color library functionality
const libraryGrid = document.getElementById("libraryGrid");
const emptyLibraryMsg = document.getElementById("emptyLibraryMsg");

function getSavedColors() {
    let savedColors = localStorage.getItem("savedColors");
    if (savedColors) {
        return JSON.parse(savedColors);
    } else {
        return [];
    }
}

function isColorSaved(hexString) {
    let savedColors = getSavedColors();
    for (let i = 0; i < savedColors.length; i++) {
        if (savedColors[i].hex === hexString) {
            return true;
        }
    }
    return false;
}

function toggleSavedColor(hexString, rgbString, nameString, buttonElement) {
    let savedColors = getSavedColors();
    let foundIndex = -1;

    for (let i = 0; i < savedColors.length; i++) {
        if (savedColors[i].hex === hexString) {
            foundIndex = i;
            break;
        }
    }

    if (foundIndex !== -1) {
        savedColors.splice(foundIndex, 1);
        syncChange(deleteColor, hexString);
        buttonElement.textContent = "☆";
        buttonElement.classList.remove("saved");
    } else {
        let newColorObj = {
            hex: hexString,
            rgb: rgbString,
            name: nameString
        };
        savedColors.push(newColorObj);
        syncChange(saveColor, hexString);
        buttonElement.textContent = "★";
        buttonElement.classList.add("saved");
    }

    localStorage.setItem("savedColors", JSON.stringify(savedColors));
}

function removeSavedColor(hexString) {
    let savedColors = getSavedColors();
    let updatedColors = [];

    for (let i = 0; i < savedColors.length; i++) {
        if (savedColors[i].hex !== hexString) {
            updatedColors.push(savedColors[i]);
        }
    }

    localStorage.setItem("savedColors", JSON.stringify(updatedColors));
    syncChange(deleteColor, hexString);
    displayLibraryColors();
}

function displayLibraryColors() {
    if (!libraryGrid) {
        return;
    }

    libraryGrid.innerHTML = "";
    let savedColors = getSavedColors();

    if (savedColors.length === 0) {
        if (emptyLibraryMsg) {
            emptyLibraryMsg.textContent = "No saved colors yet. Go to Display to bookmark colors!";
        }
        return;
    }

    if (emptyLibraryMsg) {
        emptyLibraryMsg.textContent = "";
    }

    for (let i = 0; i < savedColors.length; i++) {
        let currentColor = savedColors[i];

        let libraryCard = document.createElement("div");
        libraryCard.classList.add("color-card");

        // Smaller color box height for library cards
        let libraryBox = document.createElement("div");
        libraryBox.style.backgroundColor = currentColor.hex;
        libraryBox.style.height = "65px";
        libraryBox.style.width = "90%";
        libraryBox.style.flexShrink = "0";
        libraryBox.style.borderRadius = "12px 12px 0 0";

        let libraryCode = document.createElement("div");
        libraryCode.classList.add("color-code");

        let libraryHex = document.createElement("span");
        libraryHex.classList.add("hex-code");
        libraryHex.textContent = currentColor.hex.toUpperCase();

        let libraryRgb = document.createElement("span");
        libraryRgb.classList.add("rgb-value");
        libraryRgb.textContent = currentColor.rgb.replace("rgb(", "RGB (");

        let libraryName = document.createElement("span");
        libraryName.classList.add("color-name");
        libraryName.textContent = currentColor.name;

        // Removed old removeBtn element from library cards
        libraryCode.appendChild(libraryHex);
        libraryCode.appendChild(libraryRgb);
        libraryCode.appendChild(libraryName);

        // Copy button
        let libraryCopyBtn = document.createElement("button");
        libraryCopyBtn.classList.add("copy-btn");
        libraryCopyBtn.innerHTML = '<img src="images/copy.png" alt="Copy">';

        libraryCopyBtn.addEventListener("click", function() {
            copyHex(currentColor.hex);
        });

        libraryCode.appendChild(libraryCopyBtn);

        // Added right-aligned star button matching generated color cards
        let libraryStarBtn = document.createElement("button");
        libraryStarBtn.classList.add("bookmark-btn", "star-bookmark-btn", "saved");
        libraryStarBtn.textContent = "★";
        libraryStarBtn.addEventListener("click", function() {
            removeSavedColor(currentColor.hex);
        });
        libraryCode.appendChild(libraryStarBtn);

        libraryCard.appendChild(libraryBox);
        libraryCard.appendChild(libraryCode);
        libraryGrid.appendChild(libraryCard);
    }
}

if (libraryGrid) {
    displayLibraryColors();
}

// Added remove all saved colors functionality
const clearAllBtn = document.getElementById("clearAllBtn");

function removeAllSavedColors() {
    getSavedColors().forEach((color) => syncChange(deleteColor, color.hex));
    let emptyList = [];
    localStorage.setItem("savedColors", JSON.stringify(emptyList));
    displayLibraryColors();
}

if (clearAllBtn) {
    clearAllBtn.addEventListener("click", function() {
        removeAllSavedColors();
    });
}

// Set library swatch height
function setLibraryBoxHeight(boxElement) {
    let libraryBoxHeight = "65px";
    boxElement.style.height = libraryBoxHeight;
}

// Helper to position and space the library copy button below the favorite button
function updateLibraryCopyBtnLayout() {
    let copyBtnList = document.querySelectorAll("#libraryGrid .copy-btn");
    for (let i = 0; i < copyBtnList.length; i++) {
        copyBtnList[i].style.right = "8px";
        copyBtnList[i].style.top = "72%";
        copyBtnList[i].style.transform = "translateY(-50%)";
    }
}