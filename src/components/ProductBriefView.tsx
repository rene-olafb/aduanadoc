import { ArrowLeft, Building2, Check, Cpu, Scale, ShieldCheck } from 'lucide-react';

interface ProductBriefViewProps {
  onGoToAudit: () => void;
}

/**
 * Full-page dedicated tab written in clear, simple Spanish:
 * 0) Qué resuelve, cómo lo resuelve y cómo funciona
 * 1) ¿Por qué AduanaDoc y no ChatGPT, Claude o Gemini?
 * 2) Ficha técnica y privacidad
 * 3) Plan, escalabilidad y modelo de negocio
 */
export function ProductBriefView({ onGoToAudit }: ProductBriefViewProps) {
  return (
    <div className="mx-auto max-w-4xl space-y-6 py-4 sm:py-6">
      {/* Intro Header + Qué resuelve / Cómo lo resuelve / Cómo funciona */}
      <section className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        <div className="flex flex-col gap-4 border-b border-neutral-200 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <p className="font-mono text-[11px] font-medium tracking-wider text-neutral-400 uppercase">
              ADUANADOC · FICHA TÉCNICA Y NEGOCIO
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-950">
              Qué es AduanaDoc y por qué existe
            </h1>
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

        <div className="grid grid-cols-1 divide-y divide-neutral-200 bg-neutral-50/40 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-6">
            <p className="text-xs font-semibold text-neutral-950">Qué resuelve</p>
            <p className="mt-2 text-xs leading-relaxed text-neutral-600">
              Revisar decenas de contratos de Word antes de firmar toma horas, y usar chats de IA
              trae un riesgo grave: si la IA altera un monto, un porcentaje o una fecha, el abogado
              tiene que releer todo para descubrirlo.
            </p>
          </div>

          <div className="p-6">
            <p className="text-xs font-semibold text-neutral-950">Cómo lo resuelve</p>
            <p className="mt-2 text-xs leading-relaxed text-neutral-600">
              Divide el trabajo en dos pasos: primero la IA extrae los datos clave y luego un
              sistema automático <strong>sin IA</strong> comprueba palabra por palabra que cada
              cifra y cita exista en el contrato original. Si algo no coincide, lo bloquea.
            </p>
          </div>

          <div className="p-6">
            <p className="text-xs font-semibold text-neutral-950">Cómo funciona</p>
            <p className="mt-2 text-xs leading-relaxed text-neutral-600">
              Subes tus borradores de Word (<span className="font-mono text-[11px]">.docx</span>),
              se numeran sus párrafos y tablas, se extraen los 6 puntos clave con alertas de moneda
              o fecha, y descargas una tabla lista para Excel con respaldo directo al documento.
            </p>
          </div>
        </div>
      </section>

      {/* Section 1: Why AduanaDoc vs ChatGPT, Claude, Gemini */}
      <section className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        <div className="border-b border-neutral-200 px-6 py-4">
          <h2 className="text-sm font-semibold text-neutral-950">
            1. ¿Por qué AduanaDoc y no ChatGPT, Claude o Gemini?
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-neutral-500">
            Un chat de IA te da un resumen bonito, pero no te garantiza que las cifras coincidan con
            el documento. AduanaDoc comprueba cada dato contra el contrato original antes de pasarlo
            a tu Excel.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold text-neutral-600">
                <th className="w-44 px-6 py-3">Criterio</th>
                <th className="px-6 py-3">ChatGPT, Claude o Gemini</th>
                <th className="px-6 py-3 text-neutral-950">AduanaDoc</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              <tr>
                <td className="px-6 py-3.5 font-semibold text-neutral-800">Cifras y fechas</td>
                <td className="px-6 py-3.5 text-neutral-500">
                  Pueden cambiar un monto o porcentaje sin avisarte; tienes que revisar todo otra
                  vez.
                </td>
                <td className="px-6 py-3.5 font-medium text-neutral-900">
                  Comprueba cada número contra el contrato original sin IA. Si no coincide,{' '}
                  <span className="text-rose-700">bloquea el dato en rojo</span>.
                </td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-semibold text-neutral-800">
                  Monedas y fechas confusas
                </td>
                <td className="px-6 py-3.5 text-neutral-500">
                  Adivinan si <span className="font-mono">$</span> son pesos o dólares, o si{' '}
                  <span className="font-mono">04/07</span> es abril o julio, sin preguntarte.
                </td>
                <td className="px-6 py-3.5 font-medium text-neutral-900">
                  Te avisa de inmediato y te pide confirmar el formato (Convención MX) o revisar
                  montos escritos en letra.
                </td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-semibold text-neutral-800">
                  Trabajo en lote y respaldo
                </td>
                <td className="px-6 py-3.5 text-neutral-500">
                  Revisas un archivo a la vez y copias a mano a Excel sin dejar evidencia.
                </td>
                <td className="px-6 py-3.5 font-medium text-neutral-900">
                  Procesa varios contratos seguidos, genera tu tabla para Excel y te deja saltar al
                  párrafo exacto con un clic.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 2: Technical Spec & Privacy in plain language */}
      <section className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        <div className="border-b border-neutral-200 px-6 py-4">
          <h2 className="text-sm font-semibold text-neutral-950">
            2. Ficha técnica y privacidad
          </h2>
          <p className="mt-1 text-xs text-neutral-500">
            Cómo protege la exactitud de cada dato y la confidencialidad de tus documentos.
          </p>
        </div>

        <div className="divide-y divide-neutral-200 text-xs">
          <div className="grid grid-cols-1 gap-1 px-6 py-3.5 sm:grid-cols-3">
            <span className="font-semibold text-neutral-900">Dos filtros independientes</span>
            <span className="text-neutral-600 sm:col-span-2">
              Primero se extraen los 6 puntos clave del contrato; después un verificador automático{' '}
              <strong>sin IA</strong> compara cada cita y cifra contra el texto original.
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1 px-6 py-3.5 sm:grid-cols-3">
            <span className="font-semibold text-neutral-900">Solo borradores Word</span>
            <span className="text-neutral-600 sm:col-span-2">
              Funciona con archivos <span className="font-mono">.docx</span> (etapa previa a la
              firma, cuando aún se negocia en Word). Así evita errores de lectura de PDFs escaneados
              y conserva intactas las tablas.
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1 px-6 py-3.5 sm:grid-cols-3">
            <span className="font-semibold text-neutral-900">Privacidad y confidencialidad</span>
            <span className="text-neutral-600 sm:col-span-2">
              Tus contratos se leen al momento en tu navegador y{' '}
              <strong>no se guardan en ninguna base de datos</strong>. En despliegues empresariales
              opera por un canal privado sin retención de datos (<em>Zero Data Retention</em>).
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1 px-6 py-3.5 sm:grid-cols-3">
            <span className="font-semibold text-neutral-900">Archivos descargables</span>
            <span className="text-neutral-600 sm:col-span-2">
              Tabla lista para Excel (<span className="font-mono">.csv</span>) donde los datos
              bloqueados nunca salen como válidos, más un archivo de respaldo (
              <span className="font-mono">.json</span>) con la huella única de cada documento.
            </span>
          </div>
        </div>

        <div className="border-t border-neutral-200 bg-neutral-50 px-6 py-3 text-[11px] text-neutral-600">
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-neutral-700" aria-hidden="true" />
            <span>
              AduanaDoc comprueba que cada dato exista tal cual en el contrato; el criterio y la
              calificación jurídica siempre quedan en manos del abogado.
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
              <span>Para quién está pensado</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-neutral-600">
              Despachos corporativos (M&amp;A, Inmobiliario, Mercantil) y áreas legales internas en
              México y Latinoamérica que revisan lotes de 10 a 200 borradores de Word antes de
              firmar.
            </p>
          </div>

          <div className="p-6">
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-950">
              <Scale className="h-4 w-4 text-neutral-600" aria-hidden="true" />
              <span>Modelo de suscripción (B2B)</span>
            </div>
            <ul className="mt-2 space-y-2 text-xs text-neutral-600">
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-900" />
                <span>
                  <strong>Plan Despacho:</strong> suscripción mensual por equipo y volumen de
                  contratos en entorno privado sin retención de datos.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-900" />
                <span>
                  <strong>Plan Corporativo:</strong> licencia anual con acceso institucional, reglas
                  de revisión a medida e integración con sus sistemas internos.
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-neutral-200 bg-neutral-50/70 p-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-neutral-950">
            <Cpu className="h-4 w-4 text-neutral-600" aria-hidden="true" />
            <span>Cómo crece el producto</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
            El mismo motor de verificación se extiende fácilmente a plantillas por tipo de contrato
            (arrendamiento, tecnología, crédito, compraventa), reglas por país en Latinoamérica y
            conexión directa con Microsoft Word, SharePoint e iManage.
          </p>
        </div>
      </section>
    </div>
  );
}
