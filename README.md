# AduanaDoc — Auditoría Determinista de Lotes `.docx` Pre-Firma

**AduanaDoc** procesa lotes de contratos Word (`.docx`) en etapa de negociación (pre-firma) y genera una **matriz consolidada lista para Excel (`.csv` UTF-8 con BOM `\uFEFF`)** más una **bitácora auditable `.json`**, interponiendo una **aduana determinista en código puro (0% IA)** entre el LLM y el abogado.

> **Gobernanza:** Modo Demo (contratos sintéticos) — Despliegue en producción requiere proxy institucional + endpoint Zero Data Retention. La aplicación es **100% stateless** (sin base de datos).

---

## Arquitectura de Dos Capas

1. **Capa 1 — Extracción estructurada (`/api/extract.ts`):**
   - Vercel Serverless Function con `@google/genai` y `responseSchema` estricto (`temperature: 0`) para 6 rubros: *Partes, Objeto, Vigencia/Plazos, Montos/Pagos, Penalidades/Intereses, Propiedad Intelectual/Confidencialidad*.
   - Orquestación secuencial desde el navegador con pausa obligatoria de `1500 ms` entre archivos (anti-429), reintento automático ante `503` y reintento individual por archivo.
   - `GEMINI_API_KEY` vive exclusivamente en el servidor (`.env.local` en desarrollo / Environment Variables en Vercel).

2. **Capa 2 — Aduana Determinista (`src/lib/aduana.ts`, código puro, cero IA):**
   - Normaliza el texto extraído localmente por `mammoth` (`\u00A0`, tabuladores de tablas, saltos múltiples, comillas/guiones tipográficos) y calcula huella forense `SHA-256` vía Web Crypto nativo.
   - Clasifica cada rubro en 3 estados verificables:
     - **Verde (Integridad documental verificada):** cita literal y cifras localizadas en el documento; clic para saltar y resaltar con `<mark>` el fragmento exacto en el visor lateral *(no certifica calificación jurídica, solo integridad documental)*.
     - **Ámbar (Ambiguo / Requiere declaración):** signo `$` sin divisa explícita, fecha `DD/MM` con ambos valores `<= 12`, o monto escrito en letra (`00/100`, `M.N.`, cantidades en texto → alerta *"Verificar prevalencia en letra"*, sin convertir letra a número). Las ambigüedades de `$` y `DD/MM` se resuelven solo al activar el interruptor explícito **Convención MX (`$ = MXN`, `DD/MM/AAAA`)**.
     - **Rojo (Bloqueado por desajuste):** cita inexistente o cifra/fecha alterada respecto a la cláusula citada. Bloquea el valor de la IA (en UI, `.csv` y `.json`) y expone de forma neutral las cifras reales presentes en el contrato.

---

## Stack Tecnológico

- **Frontend:** Vite + React 19 + TypeScript + Tailwind CSS v4 (`Plus Jakarta Sans`)
- **Parsing `.docx` local:** `mammoth` en navegador + `crypto.subtle` (`SHA-256`)
- **Backend Serverless:** Vercel Functions (`/api/extract.ts`) + `@google/genai`
- **Exportación:** `.csv` UTF-8 con BOM `\uFEFF` (Excel) y `.json` auditable

---

## Ejecución Local

1. Instala dependencias:
   ```bash
   npm install
   ```
2. Copia `.env.example` a `.env.local` y configura tus variables:
   ```env
   GEMINI_API_KEY=tu_api_key_de_google_ai_studio
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```
3. Inicia el servidor de desarrollo (incluye middleware local para `/api/extract`):
   ```bash
   npm run dev
   ```
4. Verifica compilación de producción:
   ```bash
   npm run build
   ```

Consulta la especificación completa del producto en [`SPEC.md`](./SPEC.md).
