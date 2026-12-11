import {
  ArrowLeft,
  Briefcase,
  Building2,
  Check,
  Scale,
  ShieldCheck,
  TrendingUp,
  UserCheck,
} from 'lucide-react';

interface ProductBriefViewProps {
  onGoToAudit: () => void;
}

const QUICK_LINKS = [
  { href: '#que-resolvemos', label: '¿Qué resolvemos?' },
  { href: '#clientes', label: '¿Quiénes son nuestros clientes?' },
  { href: '#otras-ias', label: '¿Por qué no otras IAs?' },
  { href: '#privacidad', label: '¿Cómo protegemos tus datos?' },
  { href: '#viabilidad', label: '¿Cómo es viable el negocio?' },
];

/**
 * Reader-facing Q&A product brief:
 * 1) ¿Qué resolvemos?
 * 2) ¿Quiénes son nuestros clientes potenciales?
 * 3) ¿Por qué no confiar a ciegas en otras IAs (ChatGPT, Claude o Gemini)?
 * 4) ¿Cómo protegemos tus datos y garantizamos exactitud?
 * 5) ¿Cómo es viable el negocio y cómo escala?
 */
export function ProductBriefView({ onGoToAudit }: ProductBriefViewProps) {
  return (
    <div className="mx-auto max-w-4xl space-y-6 py-4 sm:py-6">
      {/* Top Header + Quick-Jump Index */}
      <section className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        <div className="flex flex-col gap-4 border-b border-neutral-200 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <p className="font-mono text-[11px] font-medium tracking-wider text-neutral-400 uppercase">
              ADUANADOC · FICHA TÉCNICA Y NEGOCIO
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-950">
              Todo lo que necesitas saber sobre AduanaDoc
            </h1>
            <p className="mt-1.5 text-sm text-neutral-500">
              Nuestra filosofía es clara: dar certeza y seguridad documental a nuestros clientes
              antes de cada firma.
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

        <nav
          aria-label="Preguntas clave"
          className="flex flex-wrap items-center gap-1.5 bg-neutral-50/70 px-6 py-3 sm:px-8"
        >
          {QUICK_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-full border border-neutral-200 bg-white px-3 py-1 text-[11px] font-medium text-neutral-700 transition-colors hover:border-neutral-300 hover:bg-neutral-100 hover:text-neutral-950"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </section>

      {/* Q1: ¿Qué resolvemos? */}
      <section
        id="que-resolvemos"
        className="scroll-mt-20 overflow-hidden rounded-xl border border-neutral-200 bg-white"
      >
        <div className="border-b border-neutral-200 px-6 py-4">
          <h2 className="text-sm font-semibold text-neutral-950">
            1. ¿Qué resolvemos?
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
            Revisar decenas de borradores de Word antes de firmar toma horas, y usar chats de IA
            trae un riesgo grave: si la IA altera un monto, un porcentaje o una fecha, el abogado
            tiene que releer todo el contrato para descubrirlo.
          </p>
        </div>

        <div className="grid grid-cols-1 divide-y divide-neutral-200 bg-neutral-50/40 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="p-6">
            <p className="text-xs font-semibold text-neutral-950">Cómo lo resolvemos</p>
            <p className="mt-2 text-xs leading-relaxed text-neutral-600">
              Dividimos el trabajo en dos pasos: primero la IA extrae los 6 puntos clave y después
              un verificador automático <strong>sin IA</strong> comprueba palabra por palabra que
              cada cifra y cita exista en el contrato original. Si algo no coincide, lo bloquea.
            </p>
          </div>

          <div className="p-6">
            <p className="text-xs font-semibold text-neutral-950">Cómo funciona en 3 pasos</p>
            <p className="mt-2 text-xs leading-relaxed text-neutral-600">
              Subes tus contratos de Word (<span className="font-mono text-[11px]">.docx</span>),
              el sistema numera sus párrafos y tablas, extrae partes, vigencia, montos, penalidades
              y confidencialidad con alertas de moneda o fecha, y te entrega una tabla lista para
              Excel con salto directo al documento.
            </p>
          </div>
        </div>
      </section>

      {/* Q2: ¿Quiénes son nuestros clientes potenciales? */}
      <section
        id="clientes"
        className="scroll-mt-20 overflow-hidden rounded-xl border border-neutral-200 bg-white"
      >
        <div className="border-b border-neutral-200 px-6 py-4">
          <h2 className="text-sm font-semibold text-neutral-950">
            2. ¿Quiénes son nuestros clientes potenciales?
          </h2>
          <p className="mt-1 text-xs text-neutral-500">
            Profesionales y equipos legales en México y Latinoamérica que negocian y revisan
            contratos en Word antes de firma.
          </p>
        </div>

        <div className="grid grid-cols-1 divide-y divide-neutral-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-6">
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-950">
              <UserCheck className="h-4 w-4 text-neutral-600" aria-hidden="true" />
              <span>Abogados independientes</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-neutral-600">
              Asociados y consultores que revisan contratos frecuentes de servicios, arrendamiento o
              confidencialidad y necesitan entregar resúmenes verificados sin perder horas.
            </p>
          </div>

          <div className="p-6">
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-950">
              <Briefcase className="h-4 w-4 text-neutral-600" aria-hidden="true" />
              <span>Despachos corporativos</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-neutral-600">
              Firmas chicas y medianas (Mercantil, Inmobiliario, M&amp;A) que auditan lotes de 10 a
              50 borradores pre-firma y necesitan consolidar cifras en Excel sin margen de error.
            </p>
          </div>

          <div className="p-6">
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-950">
              <Building2 className="h-4 w-4 text-neutral-600" aria-hidden="true" />
              <span>Áreas legales internas</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-neutral-600">
              Equipos <em>in-house</em> que reciben contratos de proveedores y clientes cada semana
              y requieren control documental y respaldo auditable antes de autorizar firmas.
            </p>
          </div>
        </div>
      </section>

      {/* Q3: ¿Por qué no confiar a ciegas en otras IAs? */}
      <section
        id="otras-ias"
        className="scroll-mt-20 overflow-hidden rounded-xl border border-neutral-200 bg-white"
      >
        <div className="border-b border-neutral-200 px-6 py-4">
          <h2 className="text-sm font-semibold text-neutral-950">
            3. ¿Por qué no confiar a ciegas en otras IAs (ChatGPT, Claude o Gemini)?
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
            Cuanto más avanzado es un modelo de IA, más convincente suena — incluso cuando se
            equivoca. Auditar una respuesta que parece impecable obliga a releer todo el contrato,
            porque un solo dígito o fecha alterada pasa desapercibido. AduanaDoc da certeza
            comprobando automáticamente cada dato contra el documento original antes de pasarlo a tu
            Excel.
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

      {/* Q4: ¿Cómo protegemos tus datos? */}
      <section
        id="privacidad"
        className="scroll-mt-20 overflow-hidden rounded-xl border border-neutral-200 bg-white"
      >
        <div className="border-b border-neutral-200 px-6 py-4">
          <h2 className="text-sm font-semibold text-neutral-950">
            4. ¿Cómo protegemos tus datos y garantizamos exactitud?
          </h2>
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
              firma, cuando aún se negocia en Word). Evita errores de lectura de PDFs escaneados y
              conserva intactas las tablas.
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

        <div className="border-t border-neutral-200 bg-neutral-50 px-6 py-4 text-xs text-neutral-600">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-neutral-800" aria-hidden="true" />
            <div className="space-y-1.5">
              <p className="font-semibold text-neutral-900">
                Aviso de privacidad y manejo de datos
              </p>
              <p className="leading-relaxed">
                <strong>En este Modo Demo:</strong> tu archivo Word se lee localmente en tu
                navegador y AduanaDoc <strong>no tiene base de datos</strong> ni guarda copias o
                historial al cerrar la pestaña. El texto solo viaja cifrado (HTTPS) durante unos
                segundos para extraer los 6 rubros. Por seguridad, usa únicamente contratos
                sintéticos o de prueba en esta versión.
              </p>
              <p className="leading-relaxed">
                <strong>En Producción Empresarial:</strong> el sistema se conecta a través de una{' '}
                <strong>
                  puerta de enlace privada controlada por el propio despacho (proxy institucional)
                </strong>{' '}
                hacia un canal sin retención de datos (<em>Zero Data Retention</em>). Así el
                despacho mantiene control total sobre su información, y ni AduanaDoc ni el proveedor
                de IA guardan ni usan los contratos para entrenar modelos, cumpliendo con el secreto
                profesional y la LFPDPPP.
              </p>
              <p className="text-[11px] text-neutral-500">
                AduanaDoc comprueba correspondencia exacta entre cada dato y el contrato; la
                calificación jurídica siempre permanece bajo control del abogado.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Q5: ¿Cómo es viable el negocio y cómo escala? */}
      <section
        id="viabilidad"
        className="scroll-mt-20 overflow-hidden rounded-xl border border-neutral-200 bg-white"
      >
        <div className="border-b border-neutral-200 px-6 py-4">
          <h2 className="text-sm font-semibold text-neutral-950">
            5. ¿Cómo es viable el negocio y cómo escala?
          </h2>
          <p className="mt-1 text-xs text-neutral-500">
            Propuesta financiera referencial diseñada para ser sostenible desde los primeros
            clientes.
          </p>
        </div>

        <div className="grid grid-cols-1 divide-y divide-neutral-200 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="p-6">
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-950">
              <Building2 className="h-4 w-4 text-neutral-600" aria-hidden="true" />
              <span>Viabilidad desde etapa temprana</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-neutral-600">
              Revisar manualmente un lote de 20 contratos Word para vaciar fechas, montos y
              penalidades a Excel toma entre 4 y 6 horas de un abogado asociado. AduanaDoc reduce
              esa captura y cotejo a minutos con un costo operativo muy bajo (sin bases de datos
              pesadas y con verificación local a costo $0 de IA), logrando un margen bruto superior
              al 85%.
            </p>
            <p className="mt-2.5 text-xs leading-relaxed text-neutral-600">
              <strong>Punto de equilibrio realista:</strong> con{' '}
              <strong>10 suscripciones Individuales y 3 despachos en Plan Firma</strong> (~$12,370
              MXN/mes), la plataforma cubre su operación tecnológica inicial (nube y APIs) y genera
              flujo positivo para reinvertir en producto.
            </p>
          </div>

          <div className="p-6">
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-950">
              <Scale className="h-4 w-4 text-neutral-600" aria-hidden="true" />
              <span>Esquema comercial referencial</span>
            </div>
            <ul className="mt-2.5 space-y-2.5 text-xs text-neutral-600">
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-900" />
                <span>
                  <strong>Plan Individual (~$490 MXN/mes):</strong> para abogados independientes y
                  asociados; 1 usuario y hasta 40 contratos al mes sin retención de datos.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-900" />
                <span>
                  <strong>Plan Firma (~$2,490 MXN/mes):</strong> para despachos chicos y medianos;
                  hasta 5 usuarios, 250 contratos al mes y plantillas por tipo de contrato.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-900" />
                <span>
                  <strong>Plan Corporativo (a medida):</strong> licencia anual con canal privado
                  institucional, reglas personalizadas e integración con Word y SharePoint.
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-neutral-200 bg-neutral-50/70 p-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-neutral-950">
            <TrendingUp className="h-4 w-4 text-neutral-600" aria-hidden="true" />
            <span>¿Cómo crece y escala AduanaDoc?</span>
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
