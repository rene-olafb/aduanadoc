import { describe, expect, it } from 'vitest';
import {
  auditContract,
  auditRubro,
  extractQuantitativeTokens,
  injectControlledHallucination,
  normalizeText,
} from '../aduana';
import type { DocumentParagraph, ParsedContract } from '../../types/document';
import type { ExtractApiResponse, RubroExtraction } from '../../types/extraction';

function makeContract(paragraphs: { text: string; kind?: DocumentParagraph['kind'] }[]): ParsedContract {
  const mapped: DocumentParagraph[] = paragraphs.map((p, idx) => ({
    id: `P${String(idx + 1).padStart(2, '0')}`,
    index: idx + 1,
    text: p.text,
    kind: p.kind ?? 'paragraph',
  }));
  const rawText = mapped.map((p) => p.text).join('\n');
  return {
    id: 'test-contract-1',
    fileName: 'Test_Contrato.docx',
    fileSize: 10240,
    sha256: 'a'.repeat(64),
    loadedAt: '2026-12-11T00:00:00.000Z',
    source: 'sample',
    rawText,
    paragraphs: mapped,
    wordCount: rawText.split(/\s+/).filter(Boolean).length,
    tableRowCount: mapped.filter((p) => p.kind === 'table-row').length,
    warnings: [],
  };
}

describe('normalizeText', () => {
  it('replaces NBSP, table tabs, repeated newlines, and typographic punctuation', () => {
    const raw = '“EL\u00A0CLIENTE”\tpagará\r\n\r\n$180,000\u2014netos\u2013‘MXN’   «hoy»';
    expect(normalizeText(raw)).toBe('"EL CLIENTE" pagará $180,000-netos-\'MXN\' "hoy"');
  });
});

describe('extractQuantitativeTokens', () => {
  it('extracts currency amounts, percentages, and numeric dates deterministically', () => {
    const text =
      'Monto de $320,000.00 MXN, anticipo de $180,000, pena del 15%, interés 1.5% y vigencia al 04/07/2027.';
    const tokens = extractQuantitativeTokens(text);
    expect(tokens).toContain('$320,000.00 MXN');
    expect(tokens).toContain('$180,000');
    expect(tokens).toContain('15%');
    expect(tokens).toContain('1.5%');
    expect(tokens).toContain('04/07/2027');
  });
});

describe('auditRubro — Verde (integridad documental verificada)', () => {
  it('marks clean MXN amount with decimals as verde (no decimal-point split bug)', () => {
    const contract = makeContract([
      {
        text: 'TERCERA. EL COMPRADOR pagará una contraprestación mensual fija de $320,000.00 MXN más IVA, pagadera en 30 días naturales.',
      },
    ]);
    const extraction: RubroExtraction = {
      dato_sintetizado: 'Contraprestación mensual fija de $320,000.00 MXN más IVA a 30 días.',
      cita_literal:
        'EL COMPRADOR pagará una contraprestación mensual fija de $320,000.00 MXN más IVA',
      valores_clave: ['$320,000.00 MXN', '30 días'],
    };

    const result = auditRubro('montos_pagos', 'Montos / Pagos', extraction, contract, {
      mxConvention: false,
    });
    expect(result.status).toBe('verde');
    expect(result.matchedParagraphIds).toEqual(['P01']);
    expect(result.findings).toHaveLength(0);
  });

  it('locates quotes inside Word table rows separated by tabs', () => {
    const contract = makeContract([
      { text: 'CUARTA. PENALIDADES CONVENCIONALES.' },
      {
        kind: 'table-row',
        text: 'Divulgación no autorizada\tInmediata\t$500,000.00 MXN por evento',
      },
    ]);
    const extraction: RubroExtraction = {
      dato_sintetizado: 'Pena convencional de $500,000.00 MXN por evento de divulgación.',
      cita_literal: 'Divulgación no autorizada Inmediata $500,000.00 MXN por evento',
      valores_clave: ['$500,000.00 MXN'],
    };

    const result = auditRubro(
      'penalidades_intereses',
      'Penalidades / Intereses',
      extraction,
      contract,
      { mxConvention: false }
    );
    expect(result.status).toBe('verde');
    expect(result.matchedParagraphIds).toEqual(['P02']);
  });

  it('locates contiguous quotes spanning two paragraphs', () => {
    const contract = makeContract([
      { text: 'PRIMERA. El proveedor entregará los módulos en tiempo.' },
      { text: 'El plazo máximo será de 45 días naturales.' },
    ]);
    const extraction: RubroExtraction = {
      dato_sintetizado: 'Entrega en un plazo máximo de 45 días naturales.',
      cita_literal:
        'El proveedor entregará los módulos en tiempo. El plazo máximo será de 45 días naturales.',
      valores_clave: ['45 días'],
    };

    const result = auditRubro('vigencia_plazos', 'Vigencia / Plazos', extraction, contract, {
      mxConvention: false,
    });
    expect(result.status).toBe('verde');
    expect(result.matchedParagraphIds).toEqual(['P01', 'P02']);
  });

  it('tolerates leading/trailing quotes or ellipses added by the LLM', () => {
    const contract = makeContract([
      { text: 'CUARTA. La pena convencional será equivalente al 15% sobre el valor incumplido.' },
    ]);
    const extraction: RubroExtraction = {
      dato_sintetizado: 'Pena convencional del 15%.',
      cita_literal: '"...equivalente al 15% sobre el valor incumplido..."',
      valores_clave: ['15%'],
    };

    const result = auditRubro(
      'penalidades_intereses',
      'Penalidades / Intereses',
      extraction,
      contract,
      { mxConvention: false }
    );
    expect(result.status).toBe('verde');
  });

  it('does not flag explicit USD or pesos amounts as ambiguous currency', () => {
    const contract = makeContract([
      { text: 'Reembolso de gastos autorizados hasta por USD $5,000.00 previa factura.' },
    ]);
    const extraction: RubroExtraction = {
      dato_sintetizado: 'Reembolso máximo de USD $5,000.00.',
      cita_literal: 'Reembolso de gastos autorizados hasta por USD $5,000.00 previa factura.',
      valores_clave: ['USD $5,000.00'],
    };

    const result = auditRubro('montos_pagos', 'Montos / Pagos', extraction, contract, {
      mxConvention: false,
    });
    expect(result.status).toBe('verde');
  });

  it('does not flag unambiguous numeric dates where day > 12 (e.g. 25/07/2027)', () => {
    const contract = makeContract([
      { text: 'El contrato estará vigente hasta el 25/07/2027 sin prórroga tácita.' },
    ]);
    const extraction: RubroExtraction = {
      dato_sintetizado: 'Vigente hasta el 25/07/2027.',
      cita_literal: 'El contrato estará vigente hasta el 25/07/2027 sin prórroga tácita.',
      valores_clave: ['25/07/2027'],
    };

    const result = auditRubro('vigencia_plazos', 'Vigencia / Plazos', extraction, contract, {
      mxConvention: false,
    });
    expect(result.status).toBe('verde');
  });

  it('accepts equivalent numeric formatting ($180,000 vs $180,000.00) without false Rojo', () => {
    const contract = makeContract([
      { text: 'El pago único será de $180,000 MXN al finalizar.' },
    ]);
    const extraction: RubroExtraction = {
      dato_sintetizado: 'Pago único de $180,000.00 MXN.',
      cita_literal: 'El pago único será de $180,000 MXN al finalizar.',
      valores_clave: ['$180,000.00 MXN'],
    };

    const result = auditRubro('montos_pagos', 'Montos / Pagos', extraction, contract, {
      mxConvention: false,
    });
    expect(result.status).toBe('verde');
  });
});

describe('auditRubro — Ámbar y Convención MX', () => {
  it('flags bare $ without currency as ambar and resolves to verde when mxConvention is active', () => {
    const contract = makeContract([
      {
        text: 'Para el arranque del proyecto, EL CLIENTE cubrirá un anticipo inicial de $180,000 dentro de los cinco días hábiles.',
      },
    ]);
    const extraction: RubroExtraction = {
      dato_sintetizado: 'Anticipo inicial de $180,000 a 5 días hábiles.',
      cita_literal:
        'Para el arranque del proyecto, EL CLIENTE cubrirá un anticipo inicial de $180,000 dentro de los cinco días hábiles.',
      valores_clave: ['$180,000'],
    };

    const withoutMx = auditRubro('montos_pagos', 'Montos / Pagos', extraction, contract, {
      mxConvention: false,
    });
    expect(withoutMx.status).toBe('ambar');
    expect(withoutMx.findings.some((f) => f.code === 'DIVISA_AMBIGUA')).toBe(true);

    const withMx = auditRubro('montos_pagos', 'Montos / Pagos', extraction, contract, {
      mxConvention: true,
    });
    expect(withMx.status).toBe('verde');
    expect(withMx.findings[0]?.resolvedByMxConvention).toBe(true);
  });

  it('flags ambiguous date 04/07/2027 as ambar and resolves to verde under mxConvention', () => {
    const contract = makeContract([
      {
        text: 'Las obligaciones permanecerán vigentes hasta el 04/07/2027 según lo pactado.',
      },
    ]);
    const extraction: RubroExtraction = {
      dato_sintetizado: 'Vigente hasta el 04/07/2027.',
      cita_literal: 'Las obligaciones permanecerán vigentes hasta el 04/07/2027 según lo pactado.',
      valores_clave: ['04/07/2027'],
    };

    const withoutMx = auditRubro('vigencia_plazos', 'Vigencia / Plazos', extraction, contract, {
      mxConvention: false,
    });
    expect(withoutMx.status).toBe('ambar');
    expect(withoutMx.findings.some((f) => f.code === 'FECHA_AMBIGUA')).toBe(true);

    const withMx = auditRubro('vigencia_plazos', 'Vigencia / Plazos', extraction, contract, {
      mxConvention: true,
    });
    expect(withMx.status).toBe('verde');
    expect(withMx.findings[0]?.resolvedByMxConvention).toBe(true);
  });

  it('keeps PREVALENCIA_EN_LETRA in ambar even when mxConvention is active and avoids double parens', () => {
    const contract = makeContract([
      {
        text: 'La contraprestación total asciende a $180,000.00 (ciento ochenta mil pesos 00/100 M.N.) más IVA. El anticipo inicial será de $180,000 dentro de cinco días hábiles.',
      },
    ]);
    const extraction: RubroExtraction = {
      dato_sintetizado: 'Total $180,000.00 M.N. y anticipo de $180,000.',
      cita_literal:
        'La contraprestación total asciende a $180,000.00 (ciento ochenta mil pesos 00/100 M.N.) más IVA. El anticipo inicial será de $180,000 dentro de cinco días hábiles.',
      valores_clave: ['$180,000.00', '$180,000'],
    };

    const withMx = auditRubro('montos_pagos', 'Montos / Pagos', extraction, contract, {
      mxConvention: true,
    });
    expect(withMx.status).toBe('ambar');
    const letraFinding = withMx.findings.find((f) => f.code === 'PREVALENCIA_EN_LETRA');
    expect(letraFinding).toBeDefined();
    expect(letraFinding?.resolvedByMxConvention).toBe(false);
    expect(letraFinding?.message).not.toContain('((');
    expect(letraFinding?.message).toContain('Verificar prevalencia en letra');
  });

  it('marks explicitly not-specified rubros as ambar instead of false rojo', () => {
    const contract = makeContract([{ text: 'Contrato simple sin cláusula de penalidades.' }]);
    const extraction: RubroExtraction = {
      dato_sintetizado: 'No especificado en el documento',
      cita_literal: '',
      valores_clave: [],
    };

    const result = auditRubro(
      'penalidades_intereses',
      'Penalidades / Intereses',
      extraction,
      contract,
      { mxConvention: false }
    );
    expect(result.status).toBe('ambar');
    expect(result.findings[0]?.code).toBe('SIN_CITA_NO_ESPECIFICADO');
  });
});

describe('auditRubro — Rojo (bloqueado por desajuste)', () => {
  it('blocks in rojo when the literal quote does not exist in the document', () => {
    const contract = makeContract([
      { text: 'TERCERA. El precio pactado es de $320,000.00 MXN mensuales.' },
    ]);
    const extraction: RubroExtraction = {
      dato_sintetizado: 'Precio de $500,000.00 MXN.',
      cita_literal: 'El cliente pagará quinientos mil pesos mensuales sin excepción.',
      valores_clave: ['$500,000.00 MXN'],
    };

    const result = auditRubro('montos_pagos', 'Montos / Pagos', extraction, contract, {
      mxConvention: false,
    });
    expect(result.status).toBe('rojo');
    expect(result.findings[0]?.code).toBe('CITA_NO_ENCONTRADA');
    expect(result.realContractFigures).toContain('$320,000.00 MXN');
  });

  it('blocks in rojo when a percentage is altered (15% -> 35%) and returns real figures', () => {
    const contract = makeContract([
      {
        text: 'CUARTA. En caso de incumplimiento, cubrirá una pena convencional del 15% e interés moratorio del 1.2% mensual.',
      },
    ]);
    const extraction: RubroExtraction = {
      dato_sintetizado: 'Pena convencional del 35% sobre la orden incumplida.',
      cita_literal:
        'En caso de incumplimiento, cubrirá una pena convencional del 15% e interés moratorio del 1.2% mensual.',
      valores_clave: ['35%', '1.2%'],
    };

    const result = auditRubro(
      'penalidades_intereses',
      'Penalidades / Intereses',
      extraction,
      contract,
      { mxConvention: false }
    );
    expect(result.status).toBe('rojo');
    expect(result.findings[0]?.code).toBe('CIFRA_ALTERADA');
    expect(result.realContractFigures).toContain('15%');
    expect(result.realContractFigures).toContain('1.2%');
  });

  it('blocks in rojo when a monetary amount is altered in dato_sintetizado', () => {
    const contract = makeContract([
      { text: 'TERCERA. Contraprestación mensual fija de $320,000.00 MXN más IVA.' },
    ]);
    const extraction: RubroExtraction = {
      dato_sintetizado: 'Pago mensual de $950,000.00 MXN.',
      cita_literal: 'Contraprestación mensual fija de $320,000.00 MXN más IVA.',
      valores_clave: ['$320,000.00 MXN'],
    };

    const result = auditRubro('montos_pagos', 'Montos / Pagos', extraction, contract, {
      mxConvention: false,
    });
    expect(result.status).toBe('rojo');
    expect(result.findings[0]?.code).toBe('CIFRA_ALTERADA');
  });

  it('blocks in rojo when a date is altered', () => {
    const contract = makeContract([
      { text: 'SEGUNDA. El convenio permanecerá vigente hasta el 04/07/2027.' },
    ]);
    const extraction: RubroExtraction = {
      dato_sintetizado: 'Vigente hasta el 09/11/2028.',
      cita_literal: 'El convenio permanecerá vigente hasta el 04/07/2027.',
      valores_clave: ['09/11/2028'],
    };

    const result = auditRubro('vigencia_plazos', 'Vigencia / Plazos', extraction, contract, {
      mxConvention: false,
    });
    expect(result.status).toBe('rojo');
    expect(result.findings[0]?.code).toBe('CIFRA_ALTERADA');
    expect(result.realContractFigures).toContain('04/07/2027');
  });
});

describe('auditContract & injectControlledHallucination', () => {
  it('aggregates counts across 6 rubros and triggers deterministic rojo on simulated hallucination', () => {
    const contract = makeContract([
      { text: 'Celebran Empresa Alfa S.A. y Proveedor Beta S.A.' },
      { text: 'PRIMERA. Objeto: suministro de láminas de acero.' },
      { text: 'SEGUNDA. Vigencia del 1 de marzo de 2026 al 28 de febrero de 2027.' },
      { text: 'TERCERA. Pago mensual de $320,000.00 MXN más IVA.' },
      { text: 'CUARTA. Pena convencional equivalente al 15% e interés del 1.2% mensual.' },
      { text: 'QUINTA. Confidencialidad vigente por dos años adicionales.' },
    ]);

    const extraction: ExtractApiResponse = {
      fileName: contract.fileName,
      model: 'gemini-3.5-flash-lite',
      extractedAt: '2026-12-11T00:00:00.000Z',
      rubros: {
        partes: {
          dato_sintetizado: 'Empresa Alfa S.A. y Proveedor Beta S.A.',
          cita_literal: 'Celebran Empresa Alfa S.A. y Proveedor Beta S.A.',
          valores_clave: [],
        },
        objeto: {
          dato_sintetizado: 'Suministro de láminas de acero.',
          cita_literal: 'Objeto: suministro de láminas de acero.',
          valores_clave: [],
        },
        vigencia_plazos: {
          dato_sintetizado: 'Del 1 de marzo de 2026 al 28 de febrero de 2027.',
          cita_literal: 'Vigencia del 1 de marzo de 2026 al 28 de febrero de 2027.',
          valores_clave: ['1 de marzo de 2026', '28 de febrero de 2027'],
        },
        montos_pagos: {
          dato_sintetizado: '$320,000.00 MXN mensuales más IVA.',
          cita_literal: 'Pago mensual de $320,000.00 MXN más IVA.',
          valores_clave: ['$320,000.00 MXN'],
        },
        penalidades_intereses: {
          dato_sintetizado: 'Pena convencional del 15% e interés del 1.2% mensual.',
          cita_literal: 'Pena convencional equivalente al 15% e interés del 1.2% mensual.',
          valores_clave: ['15%', '1.2%'],
        },
        propiedad_intelectual_confidencialidad: {
          dato_sintetizado: 'Confidencialidad por dos años adicionales.',
          cita_literal: 'Confidencialidad vigente por dos años adicionales.',
          valores_clave: [],
        },
      },
    };

    const cleanAudit = auditContract(contract, extraction, { mxConvention: false });
    expect(cleanAudit.counts).toEqual({ verde: 6, ambar: 0, rojo: 0 });
    expect(cleanAudit.sha256).toBe(contract.sha256);

    const sim = injectControlledHallucination(extraction);
    expect(sim.targetRubro).toBe('penalidades_intereses');

    const simAudit = auditContract(contract, sim.mutated, {
      mxConvention: false,
      simulatedRubros: { [sim.targetRubro]: true },
    });
    expect(simAudit.counts).toEqual({ verde: 5, ambar: 0, rojo: 1 });
    expect(simAudit.rubros.penalidades_intereses.status).toBe('rojo');
    expect(simAudit.rubros.penalidades_intereses.isSimulatedHallucination).toBe(true);
    expect(simAudit.rubros.penalidades_intereses.realContractFigures).toContain('15%');
  });
});

describe('Playbooks dinámicos (Arrendamiento, NDA, Servicios TI)', () => {
  it('audits Arrendamiento Inmobiliario playbook and detects bare $ in renta_deposito_incremento', () => {
    const contract = makeContract([
      { text: 'Arrendamiento entre Inmobiliaria Norte S.A. y Comercializadora Sur S.A.' },
      { text: 'Local comercial en Av. Reforma 200 destinado exclusivamente a oficina.' },
      { text: 'Plazo forzoso de 36 meses contados a partir del 1 de mayo de 2026.' },
      { text: 'Renta mensual de $45,000 más depósito de un mes e incremento anual conforme al INPC.' },
      { text: 'Mora causará pena convencional del 5% mensual sobre rentas vencidas.' },
      { text: 'Queda prohibido el subarriendo sin autorización previa por escrito.' },
    ]);

    const extraction: ExtractApiResponse = {
      fileName: 'Arrendamiento_Oficina.docx',
      playbookId: 'arrendamiento',
      model: 'gemini-3.5-flash-lite',
      extractedAt: '2026-12-12T00:00:00.000Z',
      rubros: {
        partes: {
          dato_sintetizado: 'Inmobiliaria Norte S.A. y Comercializadora Sur S.A.',
          cita_literal: 'Arrendamiento entre Inmobiliaria Norte S.A. y Comercializadora Sur S.A.',
          valores_clave: [],
        },
        inmueble_uso: {
          dato_sintetizado: 'Local en Av. Reforma 200 para oficina.',
          cita_literal: 'Local comercial en Av. Reforma 200 destinado exclusivamente a oficina.',
          valores_clave: [],
        },
        vigencia_forzoso: {
          dato_sintetizado: 'Plazo forzoso de 36 meses desde el 1 de mayo de 2026.',
          cita_literal: 'Plazo forzoso de 36 meses contados a partir del 1 de mayo de 2026.',
          valores_clave: ['36 meses', '1 de mayo de 2026'],
        },
        renta_deposito_incremento: {
          dato_sintetizado: 'Renta mensual de $45,000, depósito de 1 mes e incremento INPC.',
          cita_literal:
            'Renta mensual de $45,000 más depósito de un mes e incremento anual conforme al INPC.',
          valores_clave: ['$45,000'],
        },
        penalidades_rescision: {
          dato_sintetizado: 'Pena convencional del 5% mensual por mora.',
          cita_literal: 'Mora causará pena convencional del 5% mensual sobre rentas vencidas.',
          valores_clave: ['5%'],
        },
        mantenimiento_subarriendo: {
          dato_sintetizado: 'Prohibido el subarriendo sin autorización escrita.',
          cita_literal: 'Queda prohibido el subarriendo sin autorización previa por escrito.',
          valores_clave: [],
        },
      },
    };

    const audited = auditContract(contract, extraction, { mxConvention: false });
    expect(audited.playbookId).toBe('arrendamiento');
    expect(audited.playbookName).toBe('Arrendamiento Inmobiliario');
    expect(audited.rubroOrder).toHaveLength(6);
    expect(audited.counts).toEqual({ verde: 5, ambar: 1, rojo: 0 });
    expect(audited.rubros.renta_deposito_incremento.status).toBe('ambar');

    const withMx = auditContract(contract, extraction, { mxConvention: true });
    expect(withMx.counts).toEqual({ verde: 6, ambar: 0, rojo: 0 });
  });

  it('audits NDA playbook with Word table penalty and ambiguous date', () => {
    const contract = makeContract([
      { text: 'Entre Farmacéutica Norte y Consultoría Pacífico.' },
      { text: 'Cubre secretos industriales y listas de precios.' },
      { text: 'Vigente hasta el 04/07/2027.' },
      { text: 'Título gratuito, $0.00 MXN de cargos.' },
      { kind: 'table-row', text: 'Divulgación\tInmediata\t$500,000.00 MXN por evento' },
      { text: 'Devolución inmediata de archivos al término.' },
    ]);

    const extraction: ExtractApiResponse = {
      fileName: 'NDA.docx',
      playbookId: 'nda',
      model: 'gemini-3.5-flash-lite',
      extractedAt: '2026-12-12T00:00:00.000Z',
      rubros: {
        partes: {
          dato_sintetizado: 'Farmacéutica Norte y Consultoría Pacífico.',
          cita_literal: 'Entre Farmacéutica Norte y Consultoría Pacífico.',
          valores_clave: [],
        },
        informacion_cubierta: {
          dato_sintetizado: 'Secretos industriales y listas de precios.',
          cita_literal: 'Cubre secretos industriales y listas de precios.',
          valores_clave: [],
        },
        vigencia_reserva: {
          dato_sintetizado: 'Vigente hasta el 04/07/2027.',
          cita_literal: 'Vigente hasta el 04/07/2027.',
          valores_clave: ['04/07/2027'],
        },
        excepciones_gastos: {
          dato_sintetizado: 'Título gratuito ($0.00 MXN).',
          cita_literal: 'Título gratuito, $0.00 MXN de cargos.',
          valores_clave: ['$0.00 MXN'],
        },
        penalidades_incumplimiento: {
          dato_sintetizado: '$500,000.00 MXN por evento de divulgación.',
          cita_literal: 'Divulgación Inmediata $500,000.00 MXN por evento',
          valores_clave: ['$500,000.00 MXN'],
        },
        devolucion_propiedad: {
          dato_sintetizado: 'Devolución inmediata al término.',
          cita_literal: 'Devolución inmediata de archivos al término.',
          valores_clave: [],
        },
      },
    };

    const audited = auditContract(contract, extraction, { mxConvention: false });
    expect(audited.playbookId).toBe('nda');
    expect(audited.rubros.penalidades_incumplimiento.status).toBe('verde');
    expect(audited.rubros.vigencia_reserva.status).toBe('ambar');
  });

  it('injectControlledHallucination targets custom playbook keys dynamically (servicios_ti)', () => {
    const contract = makeContract([
      { text: 'Cliente A y Proveedor TI B.' },
      { text: 'Migración a la nube.' },
      { text: 'Vigencia de 6 meses.' },
      { text: 'Honorarios de $200,000.00 MXN.' },
      { text: 'Pena convencional del 15% por retraso en hitos críticos.' },
      { text: 'Código fuente propiedad del Cliente A.' },
    ]);

    const extraction: ExtractApiResponse = {
      fileName: 'Servicios_TI.docx',
      playbookId: 'servicios_ti',
      model: 'gemini-3.5-flash-lite',
      extractedAt: '2026-12-12T00:00:00.000Z',
      rubros: {
        partes: {
          dato_sintetizado: 'Cliente A y Proveedor TI B.',
          cita_literal: 'Cliente A y Proveedor TI B.',
          valores_clave: [],
        },
        alcance_sla: {
          dato_sintetizado: 'Migración a la nube.',
          cita_literal: 'Migración a la nube.',
          valores_clave: [],
        },
        vigencia_hitos: {
          dato_sintetizado: '6 meses.',
          cita_literal: 'Vigencia de 6 meses.',
          valores_clave: ['6 meses'],
        },
        honorarios_anticipos: {
          dato_sintetizado: '$200,000.00 MXN.',
          cita_literal: 'Honorarios de $200,000.00 MXN.',
          valores_clave: ['$200,000.00 MXN'],
        },
        penalidades_tope: {
          dato_sintetizado: 'Pena del 15% por retraso.',
          cita_literal: 'Pena convencional del 15% por retraso en hitos críticos.',
          valores_clave: ['15%'],
        },
        propiedad_codigo: {
          dato_sintetizado: 'Código fuente propiedad del Cliente A.',
          cita_literal: 'Código fuente propiedad del Cliente A.',
          valores_clave: [],
        },
      },
    };

    const sim = injectControlledHallucination(extraction);
    expect(sim.targetRubro).toBe('penalidades_tope');

    const audited = auditContract(contract, sim.mutated, {
      mxConvention: false,
      simulatedRubros: { [sim.targetRubro]: true },
    });
    expect(audited.rubros.penalidades_tope.status).toBe('rojo');
    expect(audited.counts).toEqual({ verde: 5, ambar: 0, rojo: 1 });
  });
});
