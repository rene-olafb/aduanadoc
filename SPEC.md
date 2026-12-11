# Especificación Maestra — AduanaDoc

- **Nombre:** AduanaDoc — Auditoría Determinista de Lotes `.docx` Pre-Firma.
- **Propósito:** Procesar lotes de contratos `.docx` en negociación (pre-firma) y generar una matriz consolidada lista para Excel (`.csv` UTF-8 con BOM `\uFEFF`) más una bitácora `.json`, interponiendo una aduana determinista en código puro (cero IA) entre el LLM y el abogado.
- **Stack obligatorio:** Vite + React + TypeScript + Tailwind CSS v4 (o v3 estable) + `mammoth` (en navegador) + `@google/genai` (exclusivamente en Vercel Serverless Function `/api/extract.ts`).

## Arquitectura de Dos Capas

1. **Capa 1 — Extracción estructurada (`/api/extract.ts`):**
   - Procesa cada `.docx` de forma secuencial desde el frontend (pausa de `1500 ms` entre archivos para evitar errores `429`) llamando a Gemini con `responseSchema` estricto para 6 rubros:
     - *Partes*
     - *Objeto*
     - *Vigencia/Plazos*
     - *Montos/Pagos*
     - *Penalidades/Intereses*
     - *Propiedad Intelectual/Confidencialidad*
   - Cada rubro exige:
     - `dato_sintetizado`
     - `cita_literal`
     - `valores_clave` (cifras/fechas)
   - La clave `GEMINI_API_KEY` vive solo en `.env.local` (desarrollo) y Environment Variables de Vercel (producción).

2. **Capa 2 — Aduana determinista (`/src/lib/aduana.ts`, código puro, cero IA):**
   - Normaliza el texto extraído por `mammoth` (espacios `\u00A0`, saltos múltiples, tabuladores de tablas, comillas/guiones tipográficos) y audita cada rubro en 3 estados:
     - **Verde (Integridad documental verificada):** Cita literal y cifras localizadas en el documento. Permite hacer clic para saltar y resaltar el párrafo exacto en el visor lateral. (No certifica calificación jurídica, solo integridad documental).
     - **Ámbar (Ambiguo / Requiere declaración):** Cita localizada, pero con signo `$` sin divisa explícita, fecha `DD/MM` con ambos valores `<= 12`, o presencia de monto escrito en letra (`00/100`, `M.N.`, cantidades en texto → alerta `"Verificar prevalencia en letra"`). Las ambigüedades de `$` y `DD/MM` se resuelven solo cuando el usuario activa el interruptor explícito **Convención MX** (`$ = MXN`, `DD/MM/AAAA`).
     - **Rojo (Bloqueado por desajuste):** Cita inexistente o cifra/fecha alterada respecto a la cláusula citada. Bloquea el valor de la IA y muestra de forma neutral las cifras reales presentes en el contrato.

## Controles Clave de Demo

- Carga múltiple de `.docx` + botón **"Cargar lote de ejemplo (3 contratos)"** que lee 3 `.docx` sintéticos alojados en `/public/ejemplos/`.
- Botón **"Simular alucinación de IA"** que inyecta una alteración controlada antes de la Capa 2 para demostrar el bloqueo en Rojo en vivo.
- Banner sobrio de gobernanza: *"Modo Demo (contratos sintéticos) — Despliegue en producción requiere proxy institucional + endpoint Zero Data Retention"*.

## Dirección Visual

- Tipografía **Plus Jakarta Sans** (Google Fonts).
- Estética *clean SaaS* corporativo, fondo `#F8FAFC`, tarjetas blancas con bordes `#E2E8F0`, espaciado generoso y badges sobrios de alta legibilidad para Verde, Ámbar y Rojo.

## Restricciones Estrictas (Prohibido)

- NO usar Supabase ni ninguna base de datos. La app es 100% stateless.
- NO agregar soporte para PDF ni OCR.
- NO convertir montos escritos en letra a números (solo detectar y alertar).
- NO generar reporte en `.md` (solo `.csv` consolidado con BOM y `.json` auditable).
- NO exponer `GEMINI_API_KEY` en el frontend ni commitearla nunca (`.env.local` debe estar en `.gitignore` desde el primer minuto).

## Plan Incremental en 4 Bloques

1. **Bloque 1:** Scaffold + 3 contratos sintéticos `.docx` + UI base + parser `.docx` en navegador (`mammoth`) + visor lateral con párrafos numerados.
2. **Bloque 2:** Capa 1 (`/api/extract.ts` con `@google/genai` y `responseSchema`) + orquestación secuencial con pausa de 1500 ms.
3. **Bloque 3:** Capa 2 (`/src/lib/aduana.ts`, código puro) + matriz auditada con estados Verde/Ámbar/Rojo + interruptor **Convención MX** + salto y resaltado en visor + botón **"Simular alucinación de IA"**.
4. **Bloque 4:** Exportación `.csv` (UTF-8 con BOM `\uFEFF`) + descarga de bitácora `.json` + verificación final.
