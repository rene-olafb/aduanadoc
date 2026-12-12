import { GoogleGenAI, Type, type Schema } from '@google/genai';

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

interface RubroInput {
  key: string;
  label: string;
  description?: string;
}

interface ExtractRequestBody {
  fileName?: string;
  text?: string;
  playbookId?: string;
  playbookName?: string;
  rubros?: RubroInput[];
}

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const MAX_TRANSIENT_RETRIES = 3;

const DEFAULT_RUBROS: RubroInput[] = [
  {
    key: 'partes',
    label: 'Partes',
    description: 'Razones sociales, roles contractuales y representantes legales.',
  },
  {
    key: 'objeto',
    label: 'Objeto',
    description: 'Alcance principal de los bienes, servicios u obligaciones pactadas.',
  },
  {
    key: 'vigencia_plazos',
    label: 'Vigencia / Plazos',
    description: 'Fechas de inicio y término, duración, renovaciones y plazos de entrega.',
  },
  {
    key: 'montos_pagos',
    label: 'Montos / Pagos',
    description: 'Contraprestaciones, anticipos, divisas, IVA y calendario o condiciones de pago.',
  },
  {
    key: 'penalidades_intereses',
    label: 'Penalidades / Intereses',
    description: 'Penas convencionales, topes de penalidad e intereses moratorios.',
  },
  {
    key: 'propiedad_intelectual_confidencialidad',
    label: 'Propiedad Intelectual / Confidencialidad',
    description: 'Titularidad de entregables/marcas y obligaciones o plazos de confidencialidad.',
  },
];

function sanitizeRubros(input: unknown): { ok: true; rubros: RubroInput[] } | { ok: false; error: string } {
  if (input === undefined || input === null) {
    return { ok: true, rubros: DEFAULT_RUBROS };
  }
  if (!Array.isArray(input) || input.length === 0 || input.length > 12) {
    return { ok: false, error: 'El perfil de extracción debe incluir entre 1 y 12 rubros válidos.' };
  }
  const safeKeyRegex = /^[a-z0-9_]{2,64}$/;
  const sanitized: RubroInput[] = [];
  for (const item of input) {
    if (!item || typeof item !== 'object') {
      return { ok: false, error: 'Formato inválido en la definición de rubros.' };
    }
    const raw = item as Record<string, unknown>;
    const key = typeof raw.key === 'string' ? raw.key.trim() : '';
    const label = typeof raw.label === 'string' ? raw.label.trim() : '';
    const description = typeof raw.description === 'string' ? raw.description.trim() : undefined;
    if (!safeKeyRegex.test(key) || !label) {
      return { ok: false, error: `Rubro inválido en el perfil ("${key || 'sin clave'}").` };
    }
    sanitized.push({ key, label, description });
  }
  return { ok: true, rubros: sanitized };
}

function buildResponseSchema(activeRubros: RubroInput[]): Schema {
  const properties: Record<string, Schema> = {};
  for (const r of activeRubros) {
    properties[r.key] = {
      ...RUBRO_SCHEMA,
      description: `${r.label}: ${r.description || r.label}`,
    };
  }
  return {
    type: Type.OBJECT,
    properties,
    required: activeRubros.map((r) => r.key),
  };
}

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    message.includes('503') ||
    message.includes('429') ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded') ||
    lower.includes('resource_exhausted')
  );
}

const RUBRO_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    dato_sintetizado: {
      type: Type.STRING,
      description:
        'Resumen conciso y preciso del rubro en español basado únicamente en el texto del contrato. Si no existe en el documento, indicar "No especificado en el documento".',
    },
    cita_literal: {
      type: Type.STRING,
      description:
        'Fragmento textual EXACTO copiado letra por letra del contrato que respalda el dato sintetizado, sin parafrasear ni alterar símbolos de moneda, fechas o números. Si no existe, cadena vacía "".',
    },
    valores_clave: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        'Lista de cifras, montos (conservando exactamente el símbolo $ o divisa como aparece), porcentajes, plazos o fechas textuales relevantes presentes en la cita literal.',
    },
  },
  required: ['dato_sintetizado', 'cita_literal', 'valores_clave'],
};

const SYSTEM_INSTRUCTION = `Eres un extractor estructurado de contratos comerciales mexicanos en etapa pre-firma (Capa 1 de AduanaDoc).
Reglas estrictas e inquebrantables:
1. Extrae únicamente información que aparezca explícitamente en el texto del contrato proporcionado.
2. En "cita_literal", copia un fragmento continuo EXACTO tal como aparece en el documento (mismas palabras, signos de moneda, fechas y porcentajes). Nunca resumas ni corrijas la cita literal.
3. En "valores_clave", incluye todas las cifras monetarias, porcentajes, plazos y fechas que figuren en la cláusula citada, preservando exactamente su formato original (por ejemplo "$180,000", "04/07/2027", "15%"). No conviertas divisas ni asumas MXN si el texto no lo dice.
4. No conviertas montos escritos en letra a número ni viceversa; limítate a extraer lo que está escrito.
5. Si el documento contiene tablas, revisa también las filas de las tablas (especialmente para penalidades o montos).
6. Si un rubro no se menciona en el contrato, devuelve dato_sintetizado: "No especificado en el documento", cita_literal: "" y valores_clave: [].`;

declare const process: {
  env: Record<string, string | undefined>;
};

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Método no permitido. Usa POST /api/extract.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    res.status(500).json({
      error:
        'GEMINI_API_KEY no está configurada en el servidor. Agrégala en .env.local (desarrollo) o en Environment Variables de Vercel (producción).',
    });
    return;
  }

  const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as
    | ExtractRequestBody
    | undefined;

  const fileName = body?.fileName?.trim() || 'contrato.docx';
  const text = body?.text?.trim() || '';
  const playbookId = body?.playbookId?.trim() || 'general';
  const playbookName = body?.playbookName?.trim() || 'General Mercantil';

  if (text.length < 20) {
    res.status(400).json({
      error: 'El texto del contrato está vacío o es demasiado corto para extraer rubros.',
    });
    return;
  }

  const rubrosValidation = sanitizeRubros(body?.rubros);
  if (!rubrosValidation.ok) {
    res.status(400).json({ error: rubrosValidation.error });
    return;
  }
  const activeRubros = rubrosValidation.rubros;
  const dynamicResponseSchema = buildResponseSchema(activeRubros);
  const rubrosListPrompt = activeRubros
    .map((r) => `- ${r.key} (${r.label}): ${r.description || r.label}`)
    .join('\n');

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;

  try {
    const ai = new GoogleGenAI({ apiKey });

    let responseText: string | undefined;
    let lastError: unknown;

    for (let attempt = 1; attempt <= MAX_TRANSIENT_RETRIES; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `Archivo: ${fileName}\nPerfil de revisión: ${playbookName}\n\nRubros obligatorios a extraer:\n${rubrosListPrompt}\n\nTexto completo del contrato:\n"""\n${text}\n"""\n\nExtrae exactamente los ${activeRubros.length} rubros solicitados siguiendo el esquema JSON.`,
                },
              ],
            },
          ],
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            temperature: 0,
            responseMimeType: 'application/json',
            responseSchema: dynamicResponseSchema,
          },
        });
        responseText = response.text?.trim();
        lastError = undefined;
        break;
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);
        if (attempt < MAX_TRANSIENT_RETRIES && isTransientError(msg)) {
          await sleepMs(attempt * 2000);
          continue;
        }
        throw err;
      }
    }

    if (lastError) {
      throw lastError;
    }

    const rawJson = responseText;
    if (!rawJson) {
      res.status(502).json({
        error: 'Gemini devolvió una respuesta vacía al extraer el contrato.',
      });
      return;
    }

    const rubros = JSON.parse(rawJson);

    res.status(200).json({
      fileName,
      playbookId,
      model,
      extractedAt: new Date().toISOString(),
      rubros,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error desconocido al invocar Gemini.';
    const isRateLimit = message.includes('429') || message.toLowerCase().includes('quota');
    const isUnavailable =
      message.includes('503') || message.toLowerCase().includes('high demand');
    res.status(isRateLimit ? 429 : isUnavailable ? 503 : 502).json({
      error: isRateLimit
        ? 'Límite de solicitudes alcanzado en Gemini (HTTP 429). Espera unos segundos e intenta de nuevo.'
        : isUnavailable
          ? 'Gemini reportó saturación temporal (HTTP 503) tras 3 intentos. Vuelve a intentar en unos segundos.'
          : `Error en Capa 1 (Gemini): ${message}`,
    });
  }
}
