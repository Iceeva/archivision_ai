import axios from 'axios';
import { config } from '../config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export type AIProvider = 'openrouter' | 'openai' | 'anthropic' | 'google';

export interface AIResponse {
  content: string;
  model: string;
  tokensUsed: number;
  provider: string;
}

// ─── Cache config (TTL 60s pour éviter trop de requêtes DB) ─
let settingsCache: any = null;
let settingsCacheTime = 0;
const CACHE_TTL = 60_000;

export async function getActiveSettings() {
  const now = Date.now();
  if (settingsCache && now - settingsCacheTime < CACHE_TTL) return settingsCache;

  const settings = await prisma.appSettings.findUnique({ where: { id: 'singleton' } });
  settingsCache = settings;
  settingsCacheTime = now;
  return settings;
}

export function invalidateSettingsCache() {
  settingsCache = null;
}

// ─── Système Prompt Architecture ─────────────────────────
const ARCHITECTURE_SYSTEM_PROMPT = `Tu es ArchiVision AI, un architecte expert spécialisé en conception de bâtiments résidentiels et commerciaux.

Tes capacités :
- Générer des plans d'architecture détaillés en JSON structuré
- Analyser les dimensions de terrain et proposer des dispositions optimales
- Respecter les normes de construction internationales
- Calculer les surfaces et proportions avec précision
- Optimiser les espaces de vie pour le confort et la fonctionnalité
- Proposer des designs modernes, traditionnels ou luxueux

RÈGLE CRITIQUE: Quand tu génères un plan, retourne TOUJOURS uniquement un tableau JSON valide.
Ne mets AUCUN texte avant ou après le JSON. Commence directement par [ et termine par ].

Structure obligatoire pour chaque plan:
{
  "id": "plan_a",
  "name": "Plan A - [Style]",
  "description": "Description courte",
  "rooms": [{"id":"r1","name":"Salon","type":"living","width":6,"length":5,"x":0,"y":0,"floor":0,"area":30}],
  "walls": [{"x1":0,"y1":0,"x2":6,"y2":0,"thickness":0.2}],
  "doors": [{"x":3,"y":0,"width":0.9,"rotation":0}],
  "windows": [{"x":2,"y":0,"width":1.2,"wall":"north"}],
  "dimensions": {"totalArea":150,"builtArea":120,"floors":1,"height":3},
  "style": "moderne minimaliste",
  "facade": {"front":"Façade moderne","back":"Arrière","left":"Gauche","right":"Droite"}
}

Réponds toujours en français.`;

// ─── OpenRouter ───────────────────────────────────────────
async function callOpenRouter(messages: any[], model?: string, apiKey?: string): Promise<AIResponse> {
  const key = apiKey || config.ai.openrouterKey;
  if (!key) throw new Error('Clé OpenRouter manquante. Configurez-la dans les paramètres admin.');

  const selectedModel = model || config.ai.defaultModel;
  const response = await axios.post(
    'https://openrouter.ai/api/v1/chat/completions',
    {
      model: selectedModel,
      messages: [{ role: 'system', content: ARCHITECTURE_SYSTEM_PROMPT }, ...messages],
      temperature: 0.7,
      max_tokens: 8192,
    },
    {
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://archivision.ai',
        'X-Title': 'ArchiVision AI',
      },
      timeout: 60000,
    }
  );

  const content = response.data.choices?.[0]?.message?.content || '';
  return {
    content,
    model: response.data.model || selectedModel,
    tokensUsed: response.data.usage?.total_tokens || 0,
    provider: 'openrouter',
  };
}

// ─── OpenAI ──────────────────────────────────────────────
async function callOpenAI(messages: any[], model?: string, apiKey?: string): Promise<AIResponse> {
  const key = apiKey || config.ai.openaiKey;
  if (!key) throw new Error('Clé OpenAI manquante. Configurez-la dans les paramètres admin.');

  const selectedModel = model || 'gpt-4o-mini';
  const response = await axios.post(
    'https://api.openai.com/v1/chat/completions',
    {
      model: selectedModel,
      messages: [{ role: 'system', content: ARCHITECTURE_SYSTEM_PROMPT }, ...messages],
      temperature: 0.7,
      max_tokens: 8192,
    },
    {
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      timeout: 60000,
    }
  );

  const content = response.data.choices?.[0]?.message?.content || '';
  return {
    content,
    model: response.data.model || selectedModel,
    tokensUsed: response.data.usage?.total_tokens || 0,
    provider: 'openai',
  };
}

// ─── Anthropic Claude ─────────────────────────────────────
async function callAnthropic(messages: any[], model?: string, apiKey?: string): Promise<AIResponse> {
  const key = apiKey || config.ai.anthropicKey;
  if (!key) throw new Error('Clé Anthropic manquante. Configurez-la dans les paramètres admin.');

  const selectedModel = model || 'claude-haiku-4-5-20251001';
  const response = await axios.post(
    'https://api.anthropic.com/v1/messages',
    {
      model: selectedModel,
      max_tokens: 8192,
      system: ARCHITECTURE_SYSTEM_PROMPT,
      messages,
    },
    {
      headers: {
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json',
      },
      timeout: 60000,
    }
  );

  const content = response.data.content?.[0]?.text || '';
  return {
    content,
    model: response.data.model || selectedModel,
    tokensUsed: (response.data.usage?.input_tokens || 0) + (response.data.usage?.output_tokens || 0),
    provider: 'anthropic',
  };
}

// ─── Google Gemini ────────────────────────────────────────
async function callGoogle(messages: any[], model?: string, apiKey?: string): Promise<AIResponse> {
  const key = apiKey || config.ai.googleKey;
  if (!key) throw new Error('Clé Google AI manquante. Configurez-la dans les paramètres admin.');

  const selectedModel = model || 'gemini-1.5-flash';
  const contents = messages.map((m: any) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const response = await axios.post(
    `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent?key=${key}`,
    {
      system_instruction: { parts: [{ text: ARCHITECTURE_SYSTEM_PROMPT }] },
      contents,
      generationConfig: { temperature: 0.7, maxOutputTokens: 8192 },
    },
    { timeout: 60000 }
  );

  const content = response.data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return {
    content,
    model: selectedModel,
    tokensUsed: response.data.usageMetadata?.totalTokenCount || 0,
    provider: 'google',
  };
}

// ─── Appel principal multi-provider ──────────────────────
export async function callAI(
  messages: any[],
  provider?: AIProvider,
  model?: string
): Promise<AIResponse> {
  // Récupérer settings admin (DB) avec fallback config env
  const settings = await getActiveSettings();
  const selectedProvider = (provider || settings?.aiProvider || config.ai.defaultProvider) as AIProvider;
  const selectedModel = model || settings?.aiModel || config.ai.defaultModel;

  const providerMap: Record<string, () => Promise<AIResponse>> = {
    openrouter: () => callOpenRouter(messages, selectedModel, settings?.openrouterKey || undefined),
    openai: () => callOpenAI(messages, selectedModel, settings?.openaiKey || undefined),
    anthropic: () => callAnthropic(messages, selectedModel, settings?.anthropicKey || undefined),
    google: () => callGoogle(messages, selectedModel, settings?.googleKey || undefined),
  };

  const handler = providerMap[selectedProvider];
  if (!handler) throw new Error(`Provider IA non supporté: ${selectedProvider}`);

  try {
    return await handler();
  } catch (error: any) {
    const errMsg = error.response?.data?.error?.message || error.message;
    console.error(`[AI] Erreur ${selectedProvider}:`, errMsg);

    // Fallback automatique vers OpenRouter si dispo
    if (selectedProvider !== 'openrouter' && (settings?.openrouterKey || config.ai.openrouterKey)) {
      console.warn(`[AI] Fallback automatique vers OpenRouter`);
      return await callOpenRouter(messages, undefined, settings?.openrouterKey || undefined);
    }

    throw new Error(`Erreur IA [${selectedProvider}]: ${errMsg}`);
  }
}

// ─── Streaming (OpenRouter & OpenAI) ─────────────────────
export async function streamAI(
  messages: any[],
  onChunk: (chunk: string) => void,
  model?: string
): Promise<void> {
  const settings = await getActiveSettings();
  const provider = (settings?.aiProvider || config.ai.defaultProvider) as AIProvider;
  const apiKey = provider === 'openai'
    ? (settings?.openaiKey || config.ai.openaiKey)
    : (settings?.openrouterKey || config.ai.openrouterKey);

  const apiUrl = provider === 'openai'
    ? 'https://api.openai.com/v1/chat/completions'
    : 'https://openrouter.ai/api/v1/chat/completions';

  const selectedModel = model || settings?.aiModel || config.ai.defaultModel;

  const response = await axios.post(
    apiUrl,
    {
      model: selectedModel,
      messages: [{ role: 'system', content: ARCHITECTURE_SYSTEM_PROMPT }, ...messages],
      stream: true,
      temperature: 0.7,
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        ...(provider !== 'openai' && {
          'HTTP-Referer': 'https://archivision.ai',
          'X-Title': 'ArchiVision AI',
        }),
      },
      responseType: 'stream',
      timeout: 120000,
    }
  );

  for await (const chunk of response.data) {
    const lines = chunk.toString().split('\n').filter((l: string) => l.startsWith('data: '));
    for (const line of lines) {
      const data = line.replace('data: ', '').trim();
      if (data === '[DONE]') return;
      try {
        const parsed = JSON.parse(data);
        const content = parsed.choices?.[0]?.delta?.content;
        if (content) onChunk(content);
      } catch {}
    }
  }
}

// ─── Test de connexion ────────────────────────────────────
export async function testAIConnection(provider: AIProvider, apiKey: string, model?: string): Promise<{ success: boolean; model: string; message: string }> {
  const testMessages = [{ role: 'user', content: 'Dis juste "OK" en un mot.' }];

  try {
    let result: AIResponse;
    switch (provider) {
      case 'openai': result = await callOpenAI(testMessages, model || 'gpt-4o-mini', apiKey); break;
      case 'anthropic': result = await callAnthropic(testMessages, model || 'claude-haiku-4-5-20251001', apiKey); break;
      case 'google': result = await callGoogle(testMessages, model || 'gemini-1.5-flash', apiKey); break;
      default: result = await callOpenRouter(testMessages, model, apiKey);
    }
    return { success: true, model: result.model, message: 'Connexion réussie ✓' };
  } catch (e: any) {
    return { success: false, model: '', message: e.message };
  }
}
