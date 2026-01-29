// --- Configuration ---
// WARNING: In a real production app, never expose your API key like this.
const API_KEY = "AIzaSyDijglt2JqyXBQQRQ5DFOnwUrDwEgbkomc";
console.log("APP INITIALIZED - DIRECT CONNECT MODE");

// --- UI Elements ---
const navItems = document.querySelectorAll(".nav-item");
const sections = document.querySelectorAll(".feature-section");
const pageTitle = document.getElementById("page-title");

// Buttons & Inputs
const amaInput = document.getElementById("ama-input");
const amaBtn = document.getElementById("ama-btn");
const amaResponse = document.getElementById("ama-response");

const summarizerInput = document.getElementById("summarizer-input");
const summarizerBtn = document.getElementById("summarizer-btn");
const summarizerResult = document.getElementById("summarizer-result");
const summarizerOutput = document.getElementById("summarizer-output");

const ideasInput = document.getElementById("ideas-input");
const ideasBtn = document.getElementById("ideas-btn");
const ideasOutput = document.getElementById("ideas-output");

const definitionsInput = document.getElementById("definitions-input");
const definitionsBtn = document.getElementById("definitions-btn");
const definitionsOutput = document.getElementById("definitions-output");

// --- Navigation Logic ---
navItems.forEach((item) => {
  item.addEventListener("click", () => {
    // Update Active Nav State
    navItems.forEach((nav) => nav.classList.remove("active"));
    item.classList.add("active");

    // Show Corresponding Section
    const targetId = item.getAttribute("data-tab");
    sections.forEach((sec) => {
      sec.classList.remove("active");
      if (sec.id === targetId) {
        sec.classList.add("active");
      }
    });

    // Update Title
    pageTitle.textContent = item.innerText.trim();
  });
});

// --- Theme Toggle ---
const themeBtn = document.getElementById("theme-btn");
themeBtn.addEventListener("click", () => {
  document.body.classList.toggle("light-mode");
  const isLight = document.body.classList.contains("light-mode");
  themeBtn.innerText = isLight ? "☀️" : "🌙";
});

// --- Helper: Generate Content (Direct Fetch) ---
async function generateContent(prompt, loaderElement, onSuccess, onError) {
  // Show Loading State
  const originalText = loaderElement.innerText;
  loaderElement.innerHTML = '<div class="loading"></div>';
  loaderElement.disabled = true;

  // Direct endpoint for Gemini 2.5 Flash Lite (User Provided)
  const url = `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash-lite:generateContent?key=${API_KEY}`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt,
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        `Server returned ${response.status} ${response.statusText}. ${errorData.error?.message || ""}`,
      );
    }

    const data = await response.json();

    // Extract text from the response structure
    // Data structure: data.candidates[0].content.parts[0].text
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (text) {
      onSuccess(text);
    } else {
      throw new Error("No text generated.");
    }
  } catch (error) {
    console.error("API Error:", error);
    if (onError) onError(error);
    else alert(`Error: ${error.message}`);
  } finally {
    // Reset Button
    loaderElement.innerHTML = originalText;
    loaderElement.disabled = false;
  }
}

// --- Feature 1: Ask Me Anything ---
async function handleAma() {
  const question = amaInput.value.trim();
  if (!question) return;

  // Add User Message
  const userMsg = document.createElement("div");
  userMsg.style.cssText = `
        background: rgba(255,255,255,0.1); 
        padding: 1rem; 
        border-radius: 12px; 
        margin-bottom: 1rem; 
        border-left: 4px solid var(--secondary-color);
    `;
  userMsg.innerHTML = `<strong>You:</strong> ${question}`;
  amaResponse.appendChild(userMsg);

  // Clear Input
  amaInput.value = "";
  amaResponse.scrollTop = amaResponse.scrollHeight;

  // Add AI Placeholder
  const aiMsg = document.createElement("div");
  aiMsg.style.cssText = `
        background: rgba(99, 102, 241, 0.1); 
        padding: 1rem; 
        border-radius: 12px; 
        margin-bottom: 1rem;
        border-left: 4px solid var(--primary-color);
    `;
  aiMsg.innerHTML = `<strong>Gemini:</strong> <span class="typing">Thinking...</span>`;
  amaResponse.appendChild(aiMsg);

  generateContent(
    question,
    amaBtn,
    (text) => {
      // Format simple markdown (bolding) to HTML for better readability
      const formattedText = text
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
        .replace(/\n/g, "<br>");

      aiMsg.innerHTML = `<strong>Gemini:</strong> ${formattedText}`;
      amaResponse.scrollTop = amaResponse.scrollHeight;
    },
    (error) => {
      aiMsg.innerHTML = `<strong>Gemini:</strong> Sorry, I encountered an error: ${error.message}`;
    },
  );
}

amaBtn.addEventListener("click", handleAma);
amaInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") handleAma();
});

// --- Feature 2: Quick Summarizer ---
summarizerBtn.addEventListener("click", () => {
  const text = summarizerInput.value.trim();
  if (!text) return;

  const prompt = `Summarize the following text concisely:\n\n${text}`;

  generateContent(prompt, summarizerBtn, (response) => {
    summarizerResult.classList.remove("hidden");
    summarizerOutput.innerText = response;
  });
});

// --- Feature 3: Idea Spark ---
ideasBtn.addEventListener("click", () => {
  const topic = ideasInput.value.trim();
  if (!topic) return;

  const prompt = `Generate 4 creative and unique ideas for: ${topic}. Format the output as a simple list.`;

  generateContent(prompt, ideasBtn, (response) => {
    ideasOutput.classList.remove("hidden");
    ideasOutput.innerHTML = ""; // Clear previous

    // Basic parsing to split list items if possible, else just show text
    const items = response.split("\n").filter((line) => line.trim().length > 0);

    items.forEach((item) => {
      const cleanItem = item.replace(/^[\d\-\*\.]+\s*/, ""); // Remove list markers
      if (cleanItem) {
        const card = document.createElement("div");
        card.className = "idea-card";
        card.textContent = cleanItem;
        ideasOutput.appendChild(card);
      }
    });
  });
});

// --- Feature 4: Definition Finder ---
definitionsBtn.addEventListener("click", () => {
  const word = definitionsInput.value.trim();
  if (!word) return;

  const prompt = `Define the word "${word}". Provide the definition, part of speech, and an example sentence.`;

  generateContent(prompt, definitionsBtn, (response) => {
    definitionsOutput.classList.remove("hidden");
    // Simple formatting
    definitionsOutput.innerHTML = response
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\n/g, "<br>");
  });
});
