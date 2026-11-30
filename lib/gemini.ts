import "server-only";
import { GoogleGenerativeAI } from "@google/generative-ai";

let model: ReturnType<GoogleGenerativeAI["getGenerativeModel"]> | undefined;

function getModel() {
  if (model) return model;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing from the server environment.");
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  return model;
}

export async function askJSON(prompt: string) {
  const res = await getModel().generateContent(prompt);
  const text = res.response.text().trim();
  const json = text.match(/\{[\s\S]*\}/)?.[0] ?? text;
  return JSON.parse(json);
}

export async function askJSONWithAttachment(
  prompt: string,
  mimeType: string,
  data: string
) {
  const res = await getModel().generateContent([
    { text: prompt },
    { inlineData: { mimeType, data } },
  ]);
  const text = res.response.text().trim();
  const json = text.match(/\{[\s\S]*\}/)?.[0] ?? text;
  return JSON.parse(json);
}
