// Lógica de cálculo de la forma de pago de obra nueva
// Estructura general: PRECIO -> [Reserva + Contrato] + [Aplazado en N cuotas] + [Escritura]
// Por defecto: 10% (reserva+contrato) + 10% (aplazado) + 80% (escritura), configurable por promoción.

export function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function withIva(base, ivaPct) {
  const iva = round2(base * (ivaPct / 100));
  return { base: round2(base), iva, total: round2(base + iva) };
}

/**
 * @param {Object} params
 * @param {number} params.precioVivienda - Precio sin IVA de la vivienda
 * @param {number} params.precioAdicional - Precio sin IVA adicional (garaje/trastero), opcional
 * @param {number} params.ivaPct - % IVA a aplicar (por defecto 10)
 * @param {number|null} params.reservaImporte - Importe de la reserva, IVA INCLUIDO (opcional, null/0 = sin reserva)
 * @param {number} params.pctBucket1 - % del precio correspondiente a Reserva+Contrato (por defecto 10)
 * @param {number} params.pctBucket2 - % del precio correspondiente al Aplazado (por defecto 10)
 * @param {number} params.numCuotas - Número de cuotas en las que se divide el Aplazado
 */
export function calcularFormaPago({
  precioVivienda,
  precioAdicional = 0,
  ivaPct = 10,
  reservaImporte = 0,
  pctBucket1 = 10,
  pctBucket2 = 10,
  numCuotas = 1,
}) {
  const totalBase = (Number(precioVivienda) || 0) + (Number(precioAdicional) || 0);
  const pctBucket3 = 100 - pctBucket1 - pctBucket2;

  const bucket1Base = round2(totalBase * (pctBucket1 / 100));
  const bucket2Base = round2(totalBase * (pctBucket2 / 100));

  // La reserva se introduce IVA INCLUIDO; se pasa a base para casarla con el resto de tramos (en base).
  const reservaConIva = round2(Number(reservaImporte) || 0);
  let reservaBase = round2(reservaConIva / (1 + ivaPct / 100));
  let reservaExcedeBucket = false;
  if (reservaBase > bucket1Base) {
    reservaExcedeBucket = true;
    reservaBase = bucket1Base;
  }
  const contratoBase = round2(bucket1Base - reservaBase);

  // Reparto de cuotas del aplazado, ajustando la última para cuadrar el total exacto
  const n = Math.max(1, Math.floor(Number(numCuotas) || 1));
  const cuotaBaseRaw = round2(bucket2Base / n);
  const cuotas = [];
  let acumulado = 0;
  for (let i = 1; i <= n; i++) {
    let base = cuotaBaseRaw;
    if (i === n) {
      base = round2(bucket2Base - acumulado);
    }
    acumulado = round2(acumulado + base);
    cuotas.push({ numero: i, ...withIva(base, ivaPct) });
  }

  const escrituraBase = round2(totalBase - bucket1Base - bucket2Base);

  const desglose = {
    vivienda: withIva(precioVivienda, ivaPct),
    adicional: precioAdicional ? withIva(precioAdicional, ivaPct) : null,
    total: withIva(totalBase, ivaPct),
    reserva: reservaBase > 0 ? withIva(reservaBase, ivaPct) : null,
    contrato: withIva(contratoBase, ivaPct),
    aplazado: withIva(bucket2Base, ivaPct),
    escritura: withIva(escrituraBase, ivaPct),
  };

  return {
    totalBase,
    pctBucket1,
    pctBucket2,
    pctBucket3,
    reservaExcedeBucket,
    desglose,
    cuotas,
  };
}
