import { useEffect, useState } from 'react';
import { Building2, Check, Cpu, Scale, ShieldCheck, X } from 'lucide-react';

type BriefTab = 'compare' | 'tech' | 'business';

interface ProductBriefModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const TABS: { id: BriefTab; label: string }[] = [
  { id: 'compare', label: '¿Por qué no ChatGPT?' },
  { id: 'tech', label: 'Ficha técnica' },
  { id: 'business', label: 'Escalabilidad y negocio' },
];

/**
 * Executive modal explaining AduanaDoc vs generic LLM chat, technical spec,
 * and B2B LegalTech scalability/business model in Harvey + Vercel light mode.
 */
export function ProductBriefModal({ isOpen, onClose }: ProductBriefModalProps) {
  const [activeTab, setActiveTab] = useState<BriefTab>('compare');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-brief-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/45 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-neutral-200 px-6 py-4">
          <div>
            <p className="font-mono text-[10px] font-medium tracking-wider text-neutral-400 uppercase">
              ADUANADOC · FICHA DE PRODUCTO
            </p>
            <h2
              id="product-brief-title"
              className="mt-0.5 text-base font-semibold tracking-tight text-neutral-950"
            >
              Control documental determinista para contratos pre-firma
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ficha del producto"
            className="rounded-md p-1 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-neutral-200 bg-neutral-50/70 px-6">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`border-b-2 px-3 py-2.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-neutral-950 text-neutral-950'
                    : 'border-transparent text-neutral-500 hover:text-neutral-800'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="viewer-scroll flex-1 overflow-y-auto px-6 py-5">
          {activeTab === 'compare' && (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-neutral-600">
                Un chat genérico entrega respuestas redactadas que el abogado debe releer línea por
                línea para detectar errores. <strong className="text-neutral-900">AduanaDoc</strong>{' '}
                no confía en la IA: coteja cada dato contra el Word original mediante reglas exactas
                sin IA y bloquea cualquier desajuste antes de llegar a Excel.
              </p>

              <div className="overflow-hidden rounded-lg border border-neutral-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold text-neutral-600">
                      <th className="w-36 px-3.5 py-2.5">Criterio</th>
                      <th className="px-3.5 py-2.5">ChatGPT / IA genérica</th>
                      <th className="px-3.5 py-2.5 text-neutral-950">AduanaDoc</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    <tr>
                      <td className="px-3.5 py-3 font-semibold text-neutral-800">
                        Cifras y fechas
                      </td>
                      <td className="px-3.5 py-3 text-neutral-500">
                        Puede alterar un monto o porcentaje y no avisa; el abogado asume el riesgo.
                      </td>
                      <td className="px-3.5 py-3 font-medium text-neutral-900">
                        Coteja cada cifra contra el texto fuente sin IA. Si hay discrepancia,{' '}
                        <span className="text-rose-700">bloquea el dato en rojo</span>.
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3.5 py-3 font-semibold text-neutral-800">
                        Ambigüedades legales
                      </td>
                      <td className="px-3.5 py-3 text-neutral-500">
                        Asume divisas (<span className="font-mono">$</span>) o fechas (
                        <span className="font-mono">04/07</span>) en silencio.
                      </td>
                      <td className="px-3.5 py-3 font-medium text-neutral-900">
                        Marca alerta de revisión y exige declaración explícita (Convención MX) o
                        revisión de prevalencia en letra.
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3.5 py-3 font-semibold text-neutral-800">
                        Lotes y auditoría
                      </td>
                      <td className="px-3.5 py-3 text-neutral-500">
                        Un documento a la vez en chat; copiar y pegar manual a Excel sin respaldo.
                      </td>
                      <td className="px-3.5 py-3 font-medium text-neutral-900">
                        Matriz consolidada lista para Excel (<span className="font-mono">.csv</span>
                        ), salto exacto al párrafo y bitácora <span className="font-mono">.json</span>{' '}
                        con huella <span className="font-mono">SHA-256</span>.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'tech' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 divide-y divide-neutral-200 rounded-lg border border-neutral-200 text-xs">
                <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-3">
                  <span className="font-semibold text-neutral-900">Arquitectura</span>
                  <span className="text-neutral-600 sm:col-span-2">
                    Dos capas desacopladas: <strong>Capa 1</strong> (extracción estructurada vía
                    Vercel Serverless Function con esquema JSON estricto) + <strong>Capa 2</strong>{' '}
                    (aduana determinista en código puro, <span className="font-mono">0% IA</span>).
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-3">
                  <span className="font-semibold text-neutral-900">Entrada y lectura</span>
                  <span className="text-neutral-600 sm:col-span-2">
                    Exclusivamente <span className="font-mono">.docx</span> (etapa pre-firma, sin
                    ruido de OCR). Lectura local en navegador con numeración de párrafos y tablas
                    Word + huella <span className="font-mono">SHA-256</span> vía Web Crypto.
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-3">
                  <span className="font-semibold text-neutral-900">Privacidad y estado</span>
                  <span className="text-neutral-600 sm:col-span-2">
                    100% <span className="font-mono">stateless</span> (cero base de datos, sin
                    retención de archivos). Producción empresarial diseñada para operar detrás de
                    proxy institucional + endpoint <em>Zero Data Retention</em> (ZDR).
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-3">
                  <span className="font-semibold text-neutral-900">Entregables</span>
                  <span className="text-neutral-600 sm:col-span-2">
                    Matriz consolidada <span className="font-mono">.csv</span> UTF-8 con BOM
                    (compatible con Excel) y bitácora auditable{' '}
                    <span className="font-mono">.json</span> con datos bloqueados protegidos.
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-[11px] text-neutral-600">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-neutral-700" aria-hidden="true" />
                <span>
                  AduanaDoc verifica <strong>integridad documental</strong> (correspondencia exacta
                  entre dato y cláusula); la calificación jurídica siempre permanece bajo control
                  del abogado.
                </span>
              </div>
            </div>
          )}

          {activeTab === 'business' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-neutral-200 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-neutral-950">
                    <Building2 className="h-4 w-4 text-neutral-600" aria-hidden="true" />
                    <span>Cliente objetivo</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-neutral-600">
                    Despachos corporativos (M&amp;A, Inmobiliario, Mercantil) y direcciones jurídicas{' '}
                    <em>in-house</em> que auditan lotes de 10 a 200 borradores Word antes de firma.
                  </p>
                </div>

                <div className="rounded-lg border border-neutral-200 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-neutral-950">
                    <Scale className="h-4 w-4 text-neutral-600" aria-hidden="true" />
                    <span>Modelo de negocio (SaaS B2B)</span>
                  </div>
                  <ul className="mt-2 space-y-1.5 text-xs text-neutral-600">
                    <li className="flex items-start gap-1.5">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-800" />
                      <span>
                        <strong>Plan Despacho:</strong> suscripción mensual por equipo + volumen de
                        contratos en nube ZDR.
                      </span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-800" />
                      <span>
                        <strong>Plan Enterprise:</strong> licencia anual con proxy institucional,
                        SSO y reglas a medida.
                      </span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-neutral-950">
                  <Cpu className="h-4 w-4 text-neutral-600" aria-hidden="true" />
                  <span>Hoja de ruta de escalabilidad</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
                  La misma aduana determinista escala horizontalmente sin reentrenar modelos:
                  catálogo de <em>playbooks</em> por tipo de contrato (arrendamiento, SaaS, crédito,
                  M&amp;A), validación multi-jurisdicción (MX, LATAM, US) y conectores nativos con
                  Microsoft Word, SharePoint e iManage.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
