export type PlaybookId = 'general' | 'arrendamiento' | 'nda' | 'servicios_ti';

export interface PlaybookRubroDefinition {
  key: string;
  label: string;
  description: string;
}

export interface PlaybookDefinition {
  id: PlaybookId;
  name: string;
  shortName: string;
  description: string;
  rubros: readonly PlaybookRubroDefinition[];
}

export const PLAYBOOKS: readonly PlaybookDefinition[] = [
  {
    id: 'general',
    name: 'General Mercantil',
    shortName: 'General',
    description: 'Cobertura estándar de 6 rubros para contratos comerciales pre-firma.',
    rubros: [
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
    ],
  },
  {
    id: 'arrendamiento',
    name: 'Arrendamiento Inmobiliario',
    shortName: 'Arrendamiento',
    description: 'Enfocado en renta, depósito en garantía, incremento anual, plazo forzoso y uso.',
    rubros: [
      {
        key: 'partes',
        label: 'Arrendador y Arrendatario',
        description: 'Identificación de arrendador, arrendatario y, en su caso, fiador u obligado solidario.',
      },
      {
        key: 'inmueble_uso',
        label: 'Inmueble y Uso Autorizado',
        description: 'Ubicación, superficie y destino o giro comercial permitido del inmueble.',
      },
      {
        key: 'vigencia_forzoso',
        label: 'Vigencia y Plazo Forzoso',
        description: 'Duración del arrendamiento, plazo forzoso, fechas y reglas de prórroga o aviso.',
      },
      {
        key: 'renta_deposito_incremento',
        label: 'Renta, Depósito e Incremento',
        description: 'Renta mensual, divisa, depósito en garantía, cuota de mantenimiento e incremento anual (INPC/%).',
      },
      {
        key: 'penalidades_rescision',
        label: 'Penalidades y Rescisión',
        description: 'Penas por mora o terminación anticipada, intereses moratorios y causales de rescisión.',
      },
      {
        key: 'mantenimiento_subarriendo',
        label: 'Mantenimiento y Subarriendo',
        description: 'Responsabilidad de reparaciones, mejoras y prohibición o permiso de subarriendo/cesión.',
      },
    ],
  },
  {
    id: 'nda',
    name: 'NDA / Confidencialidad',
    shortName: 'NDA',
    description: 'Enfocado en información cubierta, plazo de reserva, excepciones y penas.',
    rubros: [
      {
        key: 'partes',
        label: 'Reveladora y Receptora',
        description: 'Partes que revelan y reciben información confidencial y sus representantes.',
      },
      {
        key: 'informacion_cubierta',
        label: 'Información Cubierta',
        description: 'Definición y alcance de la información confidencial y propósito permitido.',
      },
      {
        key: 'vigencia_reserva',
        label: 'Vigencia y Plazo de Reserva',
        description: 'Duración del convenio, fecha límite y supervivencia del deber de confidencialidad.',
      },
      {
        key: 'excepciones_gastos',
        label: 'Excepciones y Contraprestación',
        description: 'Exclusiones legales, carácter gratuito o límite de gastos autorizados.',
      },
      {
        key: 'penalidades_incumplimiento',
        label: 'Penalidades por Incumplimiento',
        description: 'Penas convencionales (incluyendo tablas), plazos de subsanación y daños y perjuicios.',
      },
      {
        key: 'devolucion_propiedad',
        label: 'Devolución y Propiedad Intelectual',
        description: 'Reserva de derechos sobre marcas/secretos y devolución o destrucción de información.',
      },
    ],
  },
  {
    id: 'servicios_ti',
    name: 'Servicios TI / SaaS',
    shortName: 'Servicios TI',
    description: 'Enfocado en alcance técnico, hitos, anticipos, penalidades y propiedad del código.',
    rubros: [
      {
        key: 'partes',
        label: 'Cliente y Proveedor TI',
        description: 'Empresas contratantes, representantes legales y domicilios.',
      },
      {
        key: 'alcance_sla',
        label: 'Alcance Técnico y Entregables',
        description: 'Servicios de desarrollo, nube, migración, soporte o niveles de servicio (SLA).',
      },
      {
        key: 'vigencia_hitos',
        label: 'Vigencia y Cronograma',
        description: 'Fechas de inicio y término, hitos de entrega y condiciones de aceptación.',
      },
      {
        key: 'honorarios_anticipos',
        label: 'Honorarios y Anticipos',
        description: 'Monto total, anticipos, divisas, montos en letra, IVA y plazos de pago.',
      },
      {
        key: 'penalidades_tope',
        label: 'Penalidades e Intereses',
        description: 'Penas por retraso en hitos críticos, tope máximo de penalidad e intereses moratorios.',
      },
      {
        key: 'propiedad_codigo',
        label: 'Propiedad del Código y Reserva',
        description: 'Cesión de código fuente/documentación al pago y vigencia de confidencialidad.',
      },
    ],
  },
];

export const DEFAULT_PLAYBOOK_ID: PlaybookId = 'general';

export function getPlaybookById(id?: string): PlaybookDefinition {
  return PLAYBOOKS.find((p) => p.id === id) ?? PLAYBOOKS[0];
}
