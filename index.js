import express from "express";
import cors from "cors";
import Groq from "groq-sdk";
import OpenAI from "openai";
import { SYSTEM_PROMPT } from "./prompt.js";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(cors());
app.use(express.json());

// Disable caching so the browser always gets fresh content
app.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.setHeader("Pragma", "no-cache");
  next();
});

// Serve the frontend static files
app.use(express.static(path.join(__dirname, "public")));

// Initialize Groq client for scenario generation
const groq = new Groq({ apiKey: process.env.MY_GROQ_KEY });

// OpenAI client is created lazily inside generateScenarioImage
// so a missing key at startup doesn't crash the server
let _openai = null;
function getOpenAI() {
  if (_openai) return _openai;
  const key = process.env.OPENAI_API_KEY || process.env.MY_OPENAI_KEY;
  if (!key) return null;
  _openai = new OpenAI({ apiKey: key });
  return _openai;
}

// In-memory session history (resets on server restart)
let sessionHistory = [];

// Current simulation image URL — reused across actions so we don't regenerate per action
let currentSimulationImageUrl = null;

/**
 * Generates a custom DALL-E image based on the exact scenario the AI invented.
 * Returns the image URL, or null on failure (frontend falls back to pre-generated illustration).
 */
async function generateScenarioImage(parsed) {
  const client = getOpenAI();
  if (!client) {
    console.warn("  ⚠️  No OpenAI key found — skipping image generation");
    return null;
  }
  try {
    const equipment = parsed.equipment_name || "industrial equipment";
    const fault = parsed.fault_label || "fault condition";
    const situation = (parsed.narrative?.situation || "").slice(0, 200);

    const prompt =
      `Highly detailed technical schematic illustration of a ${equipment} experiencing a ${fault}. ` +
      `${situation} ` +
      `Style: dark navy background, glowing cyan circuit highlights, red fault indicators, ` +
      `isometric industrial engineering diagram, professional technical art, no text or labels, ` +
      `dramatic lighting on the faulted component.`;

    const response = await client.images.generate({
      model: "dall-e-3",
      prompt,
      n: 1,
      size: "1024x1024",
      quality: "standard",
    });

    const url = response.data[0]?.url;
    console.log(`  ✅ Image generated: ${equipment} / ${fault}`);
    return url || null;
  } catch (err) {
    console.warn("  ⚠️  Image generation failed (non-fatal):", err.message);
    return null;
  }
}

/**
 * ENDPOINT: POST /api/iniciar
 * Initializes a new simulation from provided course content.
 * Runs scenario generation and image generation in parallel.
 */
app.post("/api/iniciar", async (req, res) => {
  const { courseContent } = req.body;
  if (!courseContent)
    return res.status(400).json({ error: 'Missing required field "courseContent"' });

  console.log("--- Initializing new simulation ---");
  currentSimulationImageUrl = null;

  sessionHistory = [
    { role: "system", content: SYSTEM_PROMPT },
    {
      role: "user",
      content: `Here is the study material for this simulation: "${courseContent}". Generate the initial troubleshooting scenario.`,
    },
  ];

  try {
    // Step 1: Get the scenario from Groq
    const response = await groq.chat.completions.create({
      messages: sessionHistory,
      model: "llama-3.3-70b-versatile",
      temperature: 0.1,
      response_format: { type: "json_object" },
    });

    const replyText = response.choices[0].message.content;
    sessionHistory.push({ role: "assistant", content: replyText });
    const parsed = JSON.parse(replyText);

    // Step 2: Use the scenario details to generate a custom image
    console.log(`  Generating image for: ${parsed.equipment_name} / ${parsed.fault_label}`);
    const imageUrl = await generateScenarioImage(parsed);
    currentSimulationImageUrl = imageUrl;
    parsed.simulation_image_url = imageUrl;

    res.json(parsed);
  } catch (error) {
    console.error("Error in /api/iniciar:", error);
    res.status(500).json({ error: "AI Engine error while initializing." });
  }
});

/**
 * ENDPOINT: POST /api/accion
 * Processes a user action and returns the updated simulation state.
 * Reuses the simulation image (equipment doesn't change mid-scenario).
 */
app.post("/api/accion", async (req, res) => {
  const { userAction } = req.body;
  if (!userAction)
    return res.status(400).json({ error: 'Missing required field "userAction"' });

  console.log(`--- Processing action: "${userAction}" ---`);

  sessionHistory.push({
    role: "user",
    content: `The user executes: "${userAction}". Calculate the physical/logical impact, update all state variables, and return the new simulation state.`,
  });

  try {
    const response = await groq.chat.completions.create({
      messages: sessionHistory,
      model: "llama-3.3-70b-versatile",
      temperature: 0.1,
      response_format: { type: "json_object" },
    });

    const replyText = response.choices[0].message.content;
    sessionHistory.push({ role: "assistant", content: replyText });

    const parsed = JSON.parse(replyText);
    // Reuse the image from the initial scenario — no need to regenerate
    parsed.simulation_image_url = currentSimulationImageUrl;

    res.json(parsed);
  } catch (error) {
    console.error("Error in /api/accion:", error);
    res.status(500).json({ error: "AI Engine error while processing action." });
  }
});

// Start the server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Simulation Engine running on port ${PORT} using Groq + DALL-E`);
});
