import { ArrowLeft, Building2, Check, Cpu, Scale, ShieldCheck } from 'lucide-react';

interface ProductBriefViewProps {
  onGoToAudit: () => void;
}

/**
 * Full-page dedicated tab for judges and prospective clients:
 * 1) AduanaDoc vs ChatGPT, 2) Technical Spec & Privacy, 3) Scalability & Business Model.
 */
export function ProductBriefView({ onGoToAudit }: ProductBriefViewProps) {
  return (
    <div className="mx-auto max-w-4xl space-y-6 py-4 sm:py-6">
      {/* Intro Header */}
      <div className="flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <p className="font-mono text-[11px] font-medium tracking-wider text-neutral-400 uppercase">
            ADUANADOC · FICHA TÉCNICA Y NEGOCIO
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-neutral-950">
            Por qué AduanaDoc y cómo escala en despachos corporativos
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-500">
            Resumen ejecutivo para socios, equipos legales y evaluación técnica: diferenciación
            frente a IA genérica, arquitectura de control y modelo comercial B2B.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToAudit}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-neutral-950 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-neutral-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Volver a Auditoría</span>
        </button>
      </div>

      {/* Section 1: Why not ChatGPT */}
      <section className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        <div className="border-b border-neutral-200 px-6 py-4">
          <h2 className="text-sm font-semibold text-neutral-950">
            1. ¿Por qué AduanaDoc y no ChatGPT?
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-neutral-500">
            Un chat genérico entrega respuestas redactadas que el abogado debe releer línea por
            línea para detectar errores. AduanaDoc coteja automáticamente cada dato contra el Word
            original sin IA y bloquea cualquier desajuste antes de llegar a Excel.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold text-neutral-600">
                <th className="w-44 px-6 py-3">Criterio</th>
                <th className="px-6 py-3">ChatGPT / IA genérica</th>
                <th className="px-6 py-3 text-neutral-950">AduanaDoc</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              <tr>
                <td className="px-6 py-3.5 font-semibold text-neutral-800">Cifras y fechas</td>
                <td className="px-6 py-3.5 text-neutral-500">
                  Puede alterar un monto o porcentaje sin avisar; el abogado asume el riesgo.
                </td>
                <td className="px-6 py-3.5 font-medium text-neutral-900">
                  Coteja cada cifra contra el texto fuente sin IA. Si hay discrepancia,{' '}
                  <span className="text-rose-700">bloquea el dato en rojo</span>.
                </td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-semibold text-neutral-800">
                  Ambigüedades legales
                </td>
                <td className="px-6 py-3.5 text-neutral-500">
                  Asume divisas (<span className="font-mono">$</span>) o fechas (
                  <span className="font-mono">04/07</span>) en silencio.
                </td>
                <td className="px-6 py-3.5 font-medium text-neutral-900">
                  Marca alerta de revisión y exige declaración explícita (Convención MX) o revisión
                  de prevalencia en letra.
                </td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-semibold text-neutral-800">Lotes y auditoría</td>
                <td className="px-6 py-3.5 text-neutral-500">
                  Un documento a la vez en chat; copiar y pegar manual a Excel sin respaldo.
                </td>
                <td className="px-6 py-3.5 font-medium text-neutral-900">
                  Matriz consolidada lista para Excel (<span className="font-mono">.csv</span>),
                  salto exacto al párrafo y bitácora <span className="font-mono">.json</span> con
                  huella <span className="font-mono">SHA-256</span>.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 2: Technical Spec & Privacy */}
      <section className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        <div className="border-b border-neutral-200 px-6 py-4">
          <h2 className="text-sm font-semibold text-neutral-950">
            2. Ficha técnica y privacidad
          </h2>
          <p className="mt-1 text-xs text-neutral-500">
            Diseño fail-closed pensado para auditoría documental verificable en entornos legales.
          </p>
        </div>

        <div className="divide-y divide-neutral-200 text-xs">
          <div className="grid grid-cols-1 gap-1 px-6 py-3.5 sm:grid-cols-3">
            <span className="font-semibold text-neutral-900">Arquitectura de 2 capas</span>
            <span className="text-neutral-600 sm:col-span-2">
              <strong>Capa 1:</strong> extracción estructurada en Vercel Serverless Function con
              esquema JSON estricto. <strong>Capa 2:</strong> motor determinista en código puro (
              <span className="font-mono">0% IA</span>) que normaliza texto, localiza citas y
              valida cifras.
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1 px-6 py-3.5 sm:grid-cols-3">
            <span className="font-semibold text-neutral-900">Formato y trazabilidad</span>
            <span className="text-neutral-600 sm:col-span-2">
              Exclusivamente <span className="font-mono">.docx</span> (etapa pre-firma, sin ruido
              probabilístico de OCR). Lectura local en navegador con numeración de párrafos y tablas
              Word más huella criptográfica <span className="font-mono">SHA-256</span>.
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1 px-6 py-3.5 sm:grid-cols-3">
            <span className="font-semibold text-neutral-900">Privacidad y gobernanza</span>
            <span className="text-neutral-600 sm:col-span-2">
              Aplicación 100% <span className="font-mono">stateless</span> (cero base de datos,
              cero retención de archivos). El despliegue corporativo en producción opera detrás de
              proxy institucional con endpoint <em>Zero Data Retention</em> (ZDR).
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1 px-6 py-3.5 sm:grid-cols-3">
            <span className="font-semibold text-neutral-900">Entregables auditables</span>
            <span className="text-neutral-600 sm:col-span-2">
              Matriz consolidada <span className="font-mono">.csv</span> UTF-8 con BOM para Excel
              (datos bloqueados nunca salen como válidos) + bitácora{' '}
              <span className="font-mono">.json</span>.
            </span>
          </div>
        </div>

        <div className="border-t border-neutral-200 bg-neutral-50 px-6 py-3 text-[11px] text-neutral-600">
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-neutral-700" aria-hidden="true" />
            <span>
              AduanaDoc verifica <strong>integridad documental</strong> (correspondencia exacta
              entre dato y cláusula); la calificación jurídica siempre permanece bajo control del
              abogado.
            </span>
          </div>
        </div>
      </section>

      {/* Section 3: Scalability & Business Model */}
      <section className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        <div className="border-b border-neutral-200 px-6 py-4">
          <h2 className="text-sm font-semibold text-neutral-950">
            3. Plan, escalabilidad y modelo de negocio
          </h2>
        </div>

        <div className="grid grid-cols-1 divide-y divide-neutral-200 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="p-6">
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-950">
              <Building2 className="h-4 w-4 text-neutral-600" aria-hidden="true" />
              <span>Mercado y cliente objetivo</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-neutral-600">
              Despachos corporativos (M&amp;A, Inmobiliario, Mercantil) y direcciones jurídicas{' '}
              <em>in-house</em> en México y LATAM que revisan lotes de 10 a 200 borradores Word
              antes de firma.
            </p>
          </div>

          <div className="p-6">
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-950">
              <Scale className="h-4 w-4 text-neutral-600" aria-hidden="true" />
              <span>Modelo SaaS B2B</span>
            </div>
            <ul className="mt-2 space-y-2 text-xs text-neutral-600">
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-900" />
                <span>
                  <strong>Plan Despacho:</strong> suscripción mensual por equipo y volumen de
                  contratos en nube ZDR.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-900" />
                <span>
                  <strong>Plan Enterprise:</strong> licencia anual con proxy institucional, SSO y
                  reglas deterministas a medida.
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-neutral-200 bg-neutral-50/70 p-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-neutral-950">
            <Cpu className="h-4 w-4 text-neutral-600" aria-hidden="true" />
            <span>Escalabilidad técnica y comercial</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
            La misma aduana determinista escala horizontalmente sin reentrenar modelos: catálogo de{' '}
            <em>playbooks</em> por tipo de contrato (arrendamiento, SaaS, crédito, M&amp;A),
            convenciones multi-jurisdicción (MX, LATAM, US) y conectores nativos con Microsoft Word,
            SharePoint e iManage.
          </p>
        </div>
      </section>
    </div>
  );
}
