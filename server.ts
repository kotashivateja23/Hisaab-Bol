import "dotenv/config";
import express from "express";
import http from "http";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(apiVersion?: string): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (retries <= 0) throw err;
    await new Promise((r) => setTimeout(r, 450));
    return withRetry(fn, retries - 1);
  }
}

async function generateWithModelFallback<T>(
  primary: () => Promise<T>,
  fallback: () => Promise<T>
): Promise<T> {
  try {
    return await withRetry(primary, 1);
  } catch {
    return await withRetry(fallback, 1);
  }
}

async function createServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: "15mb" }));

  const LANG_META: Record<
    string,
    {
      label: string;
      regionTone: string;
      scriptHint: string;
      ttsStyle: string;
      voiceName: string;
    }
  > = {
    te: {
      label: "Telangana Telugu",
      regionTone:
        "Warm, respectful everyday Telangana Telugu (e.g., గారు/అన్నా/బాబూ style respect without being stiff), natural spoken phrasing.",
      scriptHint: "Telugu script",
      ttsStyle:
        "Clear, warm, natural everyday Telangana Telugu voice, friendly and easy to hear outdoors.",
      voiceName: "Kore",
    },
    hi: {
      label: "Hindi",
      regionTone:
        "Warm, respectful everyday conversational Hindi (आप / जी), clear and natural spoken phrasing.",
      scriptHint: "Devanagari Hindi script",
      ttsStyle:
        "Clear, warm, natural everyday conversational Hindi voice, friendly and easy to hear outdoors.",
      voiceName: "Kore",
    },
    ta: {
      label: "Tamil",
      regionTone:
        "Warm, respectful everyday conversational Tamil, clear and natural spoken phrasing.",
      scriptHint: "Tamil script",
      ttsStyle:
        "Clear, warm, natural everyday conversational Tamil voice, friendly and easy to hear outdoors.",
      voiceName: "Kore",
    },
    mr: {
      label: "Marathi",
      regionTone:
        "Warm, respectful everyday conversational Marathi, clear and natural spoken phrasing.",
      scriptHint: "Devanagari Marathi script",
      ttsStyle:
        "Clear, warm, natural everyday conversational Marathi voice, friendly and easy to hear outdoors.",
      voiceName: "Kore",
    },
    en: {
      label: "English (India)",
      regionTone:
        "Warm, clear, respectful Indian English, natural spoken phrasing.",
      scriptHint: "English",
      ttsStyle:
        "Clear, warm, natural Indian English voice, friendly and easy to hear outdoors.",
      voiceName: "Zephyr",
    },
  };

  app.get("/api/health", (_req, res) => {
    const hasGeminiKey = Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY"
    );
    res.json({
      ok: true,
      hasGeminiKey,
      features: {
        geminiTranscribe: hasGeminiKey,
        geminiAssistant: hasGeminiKey,
        geminiTts: hasGeminiKey,
      },
    });
  });

  // 1. Transcribe recorded microphone audio (Regional Indian language + mixed English)
  app.post("/api/voice/transcribe", async (req, res) => {
    try {
      const ai = getAiClient("v1beta");
      if (!ai) {
        res.status(503).json({
          error: "GEMINI_API_KEY is not configured.",
          code: "MISSING_API_KEY",
        });
        return;
      }

      const { audioBase64, mimeType, knownContractors, language, speechHint } =
        req.body as {
          audioBase64?: string;
          mimeType?: string;
          knownContractors?: string[];
          language?: string;
          speechHint?: string;
        };

      if (!audioBase64 || !mimeType) {
        res.status(400).json({ error: "Missing audio payload." });
        return;
      }

      const langCfg = LANG_META[language || "te"] ?? LANG_META.te;
      const cleanMime = mimeType.split(";")[0].trim() || "audio/webm";
      const contractorsHint =
        Array.isArray(knownContractors) && knownContractors.length > 0
          ? `Known contractor names: ${knownContractors.slice(0, 30).join(", ")}.`
          : "";
      const cleanHint =
        typeof speechHint === "string"
          ? speechHint.trim().slice(0, 220)
          : "";
      const srContext = cleanHint
        ? `Preliminary device recognition hint (use only to help disambiguate regional names/numbers; always trust the actual audio if they differ): "${cleanHint}".`
        : "";

      const prompt = [
        `Transcribe this short voice clip from a ${langCfg.label}-speaking user of "Hisaab Bol" (a daily-wage ledger & voice assistant app).`,
        `They may speak everyday ${langCfg.label} mixed with English words or numbers (like seven hundred, two hundred, payment, balance, hey hisaab).`,
        `Output ONLY the exact spoken transcript in ${langCfg.scriptHint} (keep English words/numbers if spoken in English, or digits). Do not add commentary or translation.`,
        "If only background noise or silence is heard and no speech is recognizable, output an empty string.",
        contractorsHint,
        srContext,
      ]
        .filter(Boolean)
        .join(" ");

      const runTranscribe = (model: string) =>
        ai.models.generateContent({
          model,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: cleanMime,
                  data: audioBase64,
                },
              },
              { text: prompt },
            ],
          },
        });

      const response = await generateWithModelFallback(
        () => runTranscribe("gemini-3.5-transcribe"),
        () => runTranscribe("gemini-4-hydrogen")
      );

      const transcript = (response.text ?? "").trim();
      res.json({ transcript });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Audio transcription failed.";
      res.status(502).json({ error: message, code: "TRANSCRIPTION_FAILED" });
    }
  });

  // 2. Structured NLU fallback for complex/noisy regional + mixed English utterances
  app.post("/api/voice/understand", async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({
          error: "GEMINI_API_KEY is not configured.",
          code: "MISSING_API_KEY",
        });
        return;
      }

      const { transcript, knownContractors, pendingDraft, todayISO, language } =
        req.body as {
          transcript?: string;
          knownContractors?: string[];
          pendingDraft?: unknown;
          todayISO?: string;
          language?: string;
        };

      if (!transcript || !transcript.trim()) {
        res.status(400).json({ error: "Missing transcript." });
        return;
      }

      const langCfg = LANG_META[language || "te"] ?? LANG_META.te;
      const systemInstruction = `You are a multi-region Indian construction wage ledger parser (${langCfg.label} + mixed English) for "Hisaab Bol".
Parse the worker's utterance into a strict JSON intent.
Today's local date is ${todayISO || "today"}.
Known contractors: ${
        Array.isArray(knownContractors) && knownContractors.length > 0
          ? knownContractors.slice(0, 30).join(", ")
          : "none yet"
      }.
Current pending draft (if any): ${
        pendingDraft ? JSON.stringify(pendingDraft) : "none"
      }.

Intents:
- "confirm": worker agrees/confirms (yes, ok, అవును, హా, సరే, हाँ, ठीक है, ஆம், சரி, होय)
- "cancel": worker cancels/rejects (no, cancel, వద్దు, కాదు, नहीं, வேண்டாம், नको)
- "replay": worker wants last reply repeated (repeat, మళ్లీ చెప్పు, फिर से बोलो, மீண்டும் சொல்லு, पुन्हा सांग)
- "check_balance": asking how much is due from a contractor
- "check_history": asking for work & payment history details
- "record_shift": recording work/wage (optionally plus payment received)
- "record_payment": explicitly recording money received without new shift work
- "ambiguous_amount": contractor + single amount without saying whether earned or received
- "clarify_type": answering whether an amount was earned ("earnings") or received ("payment")
- "correct_draft": changing only one field of the pending draft
- "provide_amount": supplying just an amount in response to a payment amount question
- "provide_date": supplying a date in response to a date question
- "select_contractor": choosing a contractor name during disambiguation
- "unclear": noise or unintelligible speech

Rules:
- Convert regional (Telugu, Hindi, Tamil, Marathi) and English number words into integer numbers.
- If a worker mentions payment received without an audible amount, set paidMentionedWithoutAmount=true and paidAmount=null.
- If date is today/omitted, dateType="today". If yesterday, dateType="yesterday". If day before yesterday, dateType="day_before_yesterday". If vague/unclear date, dateType="unclear". If explicit date, set explicitDateISO in YYYY-MM-DD.`;

      const buildUnderstandRequest = (model: string, useThinking: boolean) =>
        ai.models.generateContent({
          model,
          contents: transcript,
          config: {
            systemInstruction,
            ...(useThinking
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                intent: { type: Type.STRING },
                contractorName: { type: Type.STRING },
                earnedAmount: { type: Type.NUMBER },
                paidAmount: { type: Type.NUMBER },
                singleAmount: { type: Type.NUMBER },
                clarifiedType: { type: Type.STRING },
                paidMentionedWithoutAmount: { type: Type.BOOLEAN },
                dateType: { type: Type.STRING },
                explicitDateISO: { type: Type.STRING },
              },
              required: ["intent"],
            },
          },
        });

      const response = await generateWithModelFallback(
        () => buildUnderstandRequest("gemini-4-hydrogen", true),
        () => buildUnderstandRequest("gemini-3.1-flash-lite", false)
      );

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to parse utterance.";
      res.status(502).json({ error: message });
    }
  });

  // 3. Generate spoken regional audio reply using Gemini TTS
  app.post("/api/voice/tts", async (req, res) => {
    try {
      const ai = getAiClient("v1beta");
      if (!ai) {
        res.status(503).json({
          error: "GEMINI_API_KEY is not configured.",
          code: "MISSING_API_KEY",
        });
        return;
      }

      const { text, language } = req.body as {
        text?: string;
        language?: string;
      };
      const cleanText = typeof text === "string" ? text.trim().slice(0, 1200) : "";
      if (!cleanText) {
        res.status(400).json({ error: "Missing text for speech." });
        return;
      }

      const langCfg = LANG_META[language || "te"] ?? LANG_META.te;

      const runTts = async (withStyle: boolean, withSpeechConfig: boolean) => {
        return ai.models.generateContent({
          model: "gemini-3.8-flash-lite-tts",
          contents: [
            {
              role: "user",
              parts: [
                withStyle
                  ? {
                      text: cleanText,
                      speechMetadata: {
                        style: langCfg.ttsStyle,
                      },
                    }
                  : {
                      text: cleanText,
                    },
              ],
            },
          ],
          config: {
            responseModalities: ["AUDIO"],
            ...(withSpeechConfig
              ? {
                  speechConfig: {
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName: langCfg.voiceName },
                    },
                  },
                }
              : {}),
          },
        });
      };

      let response;
      try {
        response = await runTts(true, true);
      } catch {
        try {
          response = await runTts(false, true);
        } catch {
          response = await runTts(false, false);
        }
      }

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      const audioPart = parts.find((p) => Boolean(p.inlineData?.data));
      const base64Audio = audioPart?.inlineData?.data;
      const rawMime = (audioPart?.inlineData?.mimeType || "audio/wav").toLowerCase();

      if (!base64Audio) {
        res.status(502).json({ error: "No audio returned by TTS model." });
        return;
      }

      let outBase64 = base64Audio;
      let outMime = audioPart?.inlineData?.mimeType || "audio/wav";

      if (rawMime.includes("pcm") || rawMime.includes("l16")) {
        const rateMatch = rawMime.match(/rate=(\d+)/);
        const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000;
        const pcmBuffer = Buffer.from(base64Audio, "base64");
        const numChannels = 1;
        const bitsPerSample = 16;
        const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
        const blockAlign = (numChannels * bitsPerSample) / 8;
        const wavHeader = Buffer.alloc(44);
        wavHeader.write("RIFF", 0);
        wavHeader.writeUInt32LE(36 + pcmBuffer.length, 4);
        wavHeader.write("WAVE", 8);
        wavHeader.write("fmt ", 12);
        wavHeader.writeUInt32LE(16, 16); // Subchunk1Size (PCM)
        wavHeader.writeUInt16LE(1, 20); // AudioFormat (1 = PCM)
        wavHeader.writeUInt16LE(numChannels, 22);
        wavHeader.writeUInt32LE(sampleRate, 24);
        wavHeader.writeUInt32LE(byteRate, 28);
        wavHeader.writeUInt16LE(blockAlign, 32);
        wavHeader.writeUInt16LE(bitsPerSample, 34);
        wavHeader.write("data", 36);
        wavHeader.writeUInt32LE(pcmBuffer.length, 40);
        outBase64 = Buffer.concat([wavHeader, pcmBuffer]).toString("base64");
        outMime = "audio/wav";
      }

      res.json({
        audioBase64: outBase64,
        mimeType: outMime,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "TTS generation failed.";
      res.status(502).json({ error: message });
    }
  });

  // 4. Conversational Regional AI Voice Assistant (speaks naturally & triggers accurate ledger actions)
  app.post("/api/assistant/chat", async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({
          error: "GEMINI_API_KEY is not configured.",
          code: "MISSING_API_KEY",
        });
        return;
      }

      const { message, history, language, ledgerContext } = req.body as {
        message?: string;
        history?: Array<{ role?: string; text?: string }>;
        language?: string;
        ledgerContext?: unknown;
      };

      const cleanMessage = typeof message === "string" ? message.trim() : "";
      if (!cleanMessage || cleanMessage.length > 2000) {
        res.status(400).json({ error: "Invalid assistant message." });
        return;
      }

      const langKey =
        language && Object.prototype.hasOwnProperty.call(LANG_META, language)
          ? language
          : "te";
      const langCfg = LANG_META[langKey];

      const safeHistory = Array.isArray(history)
        ? history
            .slice(-8)
            .filter(
              (h) =>
                (h.role === "user" || h.role === "assistant") &&
                typeof h.text === "string" &&
                h.text.trim().length > 0
            )
            .map((h) => ({
              role: h.role === "assistant" ? "model" : "user",
              parts: [{ text: h.text!.trim().slice(0, 1000) }],
            }))
        : [];

      const safeContextJson = ledgerContext
        ? JSON.stringify(ledgerContext).slice(0, 15000)
        : "{}";

      const systemInstruction = `You are "Hisaab Bol", an intelligent, warm, human-like conversational voice assistant helping daily-wage construction workers manage their wages, payments, balances, and monthly earnings.
Language & Regional Tone:
- Respond strictly in ${langCfg.label} (${langCfg.scriptHint}).
- Tone: ${langCfg.regionTone}
- Talk naturally like a caring, smart assistant — NOT robotic. Keep replies concise (1 to 3 natural spoken sentences) so they sound great when read aloud by voice TTS.
- Never use markdown bullets, asterisks, or emojis in "reply" because your reply will be spoken aloud directly. Use ₹ or natural number words where helpful.

Data Accuracy Guarantee:
- Never invent or guess wage numbers, contractor names, dates, or balances.
- Base ALL financial figures strictly on the confirmed ledger snapshot below. If no entries exist for a contractor or month, state that clearly.

Action Detection:
- If the user asks you to record a shift ("record_shift") or record a later payment ("record_payment"), populate "action" with the extracted details so the app can create the draft cleanly for user confirmation!
- If the user asks to view the monthly summary/calendar, set action.type="open_month_view".
- Otherwise set action.type="none".

Confirmed ledger snapshot:
${safeContextJson}`;

      const buildAssistantRequest = (model: string, useThinking: boolean) =>
        ai.models.generateContent({
          model,
          contents: [
            ...safeHistory,
            { role: "user", parts: [{ text: cleanMessage }] },
          ],
          config: {
            systemInstruction,
            ...(useThinking
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                reply: {
                  type: Type.STRING,
                  description:
                    "Natural spoken reply in the target regional language without markdown or emojis.",
                },
                actionType: {
                  type: Type.STRING,
                  description:
                    "One of: none, record_shift, record_payment, open_month_view",
                },
                contractorName: { type: Type.STRING },
                earnedAmount: { type: Type.NUMBER },
                paidAmount: { type: Type.NUMBER },
                localDate: {
                  type: Type.STRING,
                  description: "YYYY-MM-DD if specified",
                },
              },
              required: ["reply", "actionType"],
            },
          },
        });

      const response = await generateWithModelFallback(
        () => buildAssistantRequest("gemini-4-hydrogen", true),
        () => buildAssistantRequest("gemini-3.1-flash-lite", false)
      );

      const raw = (response.text ?? "{}").trim();
      const parsed = JSON.parse(raw) as {
        reply?: string;
        actionType?: string;
        contractorName?: string;
        earnedAmount?: number;
        paidAmount?: number;
        localDate?: string;
      };

      const reply = (parsed.reply ?? "").trim();
      if (!reply) {
        res.status(502).json({ error: "Empty assistant response." });
        return;
      }

      res.json({
        reply,
        action: {
          type: parsed.actionType || "none",
          contractorName: parsed.contractorName,
          earnedAmount:
            typeof parsed.earnedAmount === "number"
              ? Math.round(parsed.earnedAmount)
              : undefined,
          paidAmount:
            typeof parsed.paidAmount === "number"
              ? Math.round(parsed.paidAmount)
              : undefined,
          localDate: parsed.localDate,
        },
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Assistant request failed.";
      res.status(502).json({ error: message, code: "ASSISTANT_FAILED" });
    }
  });

  const isProduction = process.env.NODE_ENV === "production";
  if (!isProduction) {
    const disableHmr =
      process.env.DISABLE_HMR === "true" ||
      Boolean(process.env.K_SERVICE) ||
      (process.env.APP_URL ?? "").includes(".run.app");
    if (disableHmr) {
      process.env.DISABLE_HMR = "true";
    }
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !disableHmr,
        ws: { server: httpServer },
        allowedHosts: true,
        ...(disableHmr ? { watch: null } : {}),
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Hisaab Bol server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
