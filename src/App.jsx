import { useMemo, useState } from "react";
import { calcularFormaPago, round2 } from "./calc";
import { generarFormaPagoDocx } from "./wordExport";
import { generarFormaPagoPdf } from "./pdfExport";
import "./App.css";

const fmtEUR = (n) =>
  new Intl.NumberFormat("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    Number(n) || 0
  ) + " €";

const num = (v) => (v === "" || v === null || v === undefined ? 0 : Number(v));

export default function App() {
  const [promocion, setPromocion] = useState("");
  const [referencia, setReferencia] = useState("");
  const [cliente, setCliente] = useState("");

  const [precioVivienda, setPrecioVivienda] = useState("");
  const [tieneAdicional, setTieneAdicional] = useState(false);
  const [precioAdicional, setPrecioAdicional] = useState("");
  const [ivaPct, setIvaPct] = useState(10);

  const [tieneReserva, setTieneReserva] = useState(false);
  const [reservaImporte, setReservaImporte] = useState("");

  const [pctBucket1, setPctBucket1] = useState(10);
  const [pctBucket2, setPctBucket2] = useState(10);
  const [numCuotas, setNumCuotas] = useState(14);

  const [showAvanzado, setShowAvanzado] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const pctBucket3 = round2(100 - num(pctBucket1) - num(pctBucket2));
  const precioValido = num(precioVivienda) > 0;

  const resultado = useMemo(() => {
    if (!precioValido) return null;
    return calcularFormaPago({
      precioVivienda: num(precioVivienda),
      precioAdicional: tieneAdicional ? num(precioAdicional) : 0,
      ivaPct: num(ivaPct),
      reservaImporte: tieneReserva ? num(reservaImporte) : 0,
      pctBucket1: num(pctBucket1),
      pctBucket2: num(pctBucket2),
      numCuotas: Math.max(1, Math.floor(num(numCuotas) || 1)),
    });
  }, [precioVivienda, tieneAdicional, precioAdicional, ivaPct, tieneReserva, reservaImporte, pctBucket1, pctBucket2, numCuotas, precioValido]);

  const handleDescargar = async () => {
    if (!resultado) return;
    setDownloading(true);
    try {
      const fechaTexto = new Date().toLocaleDateString("es-ES", { day: "2-digit", month: "long", year: "numeric" });
      await generarFormaPagoDocx({
        promocion,
        referencia,
        cliente,
        fechaTexto,
        ivaPct: num(ivaPct),
        numCuotas: Math.max(1, Math.floor(num(numCuotas) || 1)),
        resultado,
      });
    } finally {
      setDownloading(false);
    }
  };

  const handleDescargarPdf = async () => {
    if (!resultado) return;
    setDownloadingPdf(true);
    try {
      const fechaTexto = new Date().toLocaleDateString("es-ES", { day: "2-digit", month: "long", year: "numeric" });
      generarFormaPagoPdf({
        promocion,
        referencia,
        cliente,
        fechaTexto,
        ivaPct: num(ivaPct),
        numCuotas: Math.max(1, Math.floor(num(numCuotas) || 1)),
        resultado,
      });
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="page">
      <header className="brandbar">
        <div className="wordmark">
          RK <span className="orange">PALANCA FONTESTAD</span>
        </div>
        <div className="subtitle">Calculadora de forma de pago · Obra Nueva</div>
      </header>

      <div className="layout">
        <section className="panel form-panel">
          <h2>Datos de la promoción</h2>
          <div className="field">
            <label>Nombre de la promoción</label>
            <input value={promocion} onChange={(e) => setPromocion(e.target.value)} placeholder="Ej. Calderona Homes" />
          </div>
          <div className="field-row">
            <div className="field">
              <label>Referencia / vivienda</label>
              <input value={referencia} onChange={(e) => setReferencia(e.target.value)} placeholder="Ej. Vivienda A3 + garaje" />
            </div>
            <div className="field">
              <label>Cliente (opcional)</label>
              <input value={cliente} onChange={(e) => setCliente(e.target.value)} placeholder="Nombre del comprador" />
            </div>
          </div>

          <h2>Precio</h2>
          <div className="field-row">
            <div className="field">
              <label>Precio vivienda, sin IVA (€)</label>
              <input type="number" min="0" value={precioVivienda} onChange={(e) => setPrecioVivienda(e.target.value)} placeholder="236000" />
            </div>
            <div className="field">
              <label>IVA (%)</label>
              <input type="number" min="0" max="21" step="0.5" value={ivaPct} onChange={(e) => setIvaPct(e.target.value)} />
            </div>
          </div>

          <label className="checkbox-row">
            <input type="checkbox" checked={tieneAdicional} onChange={(e) => setTieneAdicional(e.target.checked)} />
            Añadir concepto adicional (garaje / trastero, sin IVA aparte)
          </label>
          {tieneAdicional && (
            <div className="field">
              <label>Precio adicional, sin IVA (€)</label>
              <input type="number" min="0" value={precioAdicional} onChange={(e) => setPrecioAdicional(e.target.value)} placeholder="0" />
            </div>
          )}

          <h2>Reserva</h2>
          <label className="checkbox-row">
            <input type="checkbox" checked={tieneReserva} onChange={(e) => setTieneReserva(e.target.checked)} />
            Esta promoción tiene reserva
          </label>
          {tieneReserva ? (
            <div className="field">
              <label>Importe de la reserva, IVA incluido (€)</label>
              <input type="number" min="0" value={reservaImporte} onChange={(e) => setReservaImporte(e.target.value)} placeholder="Ej. 5000" />
              <span className="hint">Introduce el importe total que paga el cliente por la reserva (con IVA). El resto hasta el {pctBucket1}% se asigna automáticamente a Contrato.</span>
            </div>
          ) : (
            <span className="hint">Sin reserva: se pasa directamente a Contrato ({pctBucket1}% completo) al firmar el contrato de compraventa.</span>
          )}

          <h2>Cuotas del aplazado</h2>
          <div className="field">
            <label>Número de cuotas restantes</label>
            <input type="number" min="1" step="1" value={numCuotas} onChange={(e) => setNumCuotas(e.target.value)} />
            <span className="hint">En promociones ya iniciadas, reduce este número según las cuotas que ya se hayan pagado.</span>
          </div>

          <button type="button" className="link-toggle" onClick={() => setShowAvanzado((v) => !v)}>
            {showAvanzado ? "− Ocultar" : "+ Ajustar"} porcentajes de la estructura de pago
          </button>
          {showAvanzado && (
            <div className="field-row advanced">
              <div className="field">
                <label>% Reserva + Contrato</label>
                <input type="number" min="0" max="100" value={pctBucket1} onChange={(e) => setPctBucket1(e.target.value)} />
              </div>
              <div className="field">
                <label>% Aplazado</label>
                <input type="number" min="0" max="100" value={pctBucket2} onChange={(e) => setPctBucket2(e.target.value)} />
              </div>
              <div className="field">
                <label>% Escritura (auto)</label>
                <input type="number" value={pctBucket3} disabled />
              </div>
            </div>
          )}
        </section>

        <section className="panel result-panel">
          <h2>Resumen</h2>
          {!resultado ? (
            <p className="empty-state">Introduce el precio de la vivienda para ver el resumen.</p>
          ) : (
            <>
              <table className="summary-table">
                <thead>
                  <tr>
                    <th>Concepto</th>
                    <th>Base</th>
                    <th>IVA</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Vivienda</td>
                    <td>{fmtEUR(resultado.desglose.vivienda.base)}</td>
                    <td>{fmtEUR(resultado.desglose.vivienda.iva)}</td>
                    <td>{fmtEUR(resultado.desglose.vivienda.total)}</td>
                  </tr>
                  {resultado.desglose.adicional && (
                    <tr>
                      <td>Garaje / Trastero</td>
                      <td>{fmtEUR(resultado.desglose.adicional.base)}</td>
                      <td>{fmtEUR(resultado.desglose.adicional.iva)}</td>
                      <td>{fmtEUR(resultado.desglose.adicional.total)}</td>
                    </tr>
                  )}
                  <tr className="total-row">
                    <td>PRECIO TOTAL</td>
                    <td>{fmtEUR(resultado.desglose.total.base)}</td>
                    <td>{fmtEUR(resultado.desglose.total.iva)}</td>
                    <td>{fmtEUR(resultado.desglose.total.total)}</td>
                  </tr>
                </tbody>
              </table>

              <h3>Desglose de pagos</h3>
              <table className="summary-table">
                <thead>
                  <tr>
                    <th>Fase</th>
                    <th>Base</th>
                    <th>IVA</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {resultado.desglose.reserva && (
                    <tr>
                      <td>Reserva</td>
                      <td>{fmtEUR(resultado.desglose.reserva.base)}</td>
                      <td>{fmtEUR(resultado.desglose.reserva.iva)}</td>
                      <td>{fmtEUR(resultado.desglose.reserva.total)}</td>
                    </tr>
                  )}
                  <tr>
                    <td>Contrato</td>
                    <td>{fmtEUR(resultado.desglose.contrato.base)}</td>
                    <td>{fmtEUR(resultado.desglose.contrato.iva)}</td>
                    <td>{fmtEUR(resultado.desglose.contrato.total)}</td>
                  </tr>
                  <tr>
                    <td>Aplazado ({numCuotas} cuotas)</td>
                    <td>{fmtEUR(resultado.desglose.aplazado.base)}</td>
                    <td>{fmtEUR(resultado.desglose.aplazado.iva)}</td>
                    <td>{fmtEUR(resultado.desglose.aplazado.total)}</td>
                  </tr>
                  <tr>
                    <td>Escritura</td>
                    <td>{fmtEUR(resultado.desglose.escritura.base)}</td>
                    <td>{fmtEUR(resultado.desglose.escritura.iva)}</td>
                    <td>{fmtEUR(resultado.desglose.escritura.total)}</td>
                  </tr>
                  <tr className="total-row">
                    <td>TOTAL</td>
                    <td>{fmtEUR(resultado.desglose.total.base)}</td>
                    <td>{fmtEUR(resultado.desglose.total.iva)}</td>
                    <td>{fmtEUR(resultado.desglose.total.total)}</td>
                  </tr>
                </tbody>
              </table>

              <h3>Calendario de cuotas</h3>
              <div className="cuotas-scroll">
                <table className="summary-table">
                  <thead>
                    <tr>
                      <th>Cuota</th>
                      <th>Base</th>
                      <th>IVA</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resultado.cuotas.map((c) => (
                      <tr key={c.numero}>
                        <td>Cuota {c.numero}</td>
                        <td>{fmtEUR(c.base)}</td>
                        <td>{fmtEUR(c.iva)}</td>
                        <td>{fmtEUR(c.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {resultado.reservaExcedeBucket && (
                <p className="warning">
                  ⚠️ El importe de reserva introducido supera el {pctBucket1}% de Reserva+Contrato. Se ha ajustado
                  automáticamente para el cálculo.
                </p>
              )}

              <div className="download-row">
                <button type="button" className="btn-download" onClick={handleDescargar} disabled={downloading}>
                  {downloading ? "Generando…" : "⬇ Descargar Word"}
                </button>
                <button type="button" className="btn-download btn-download-secondary" onClick={handleDescargarPdf} disabled={downloadingPdf}>
                  {downloadingPdf ? "Generando…" : "⬇ Descargar PDF"}
                </button>
              </div>
            </>
          )}
        </section>
      </div>

      <footer className="footpage">RK Palanca Fontestad · by Realmark Inmobiliaria · L'Horta Nord · Valencia · Desde 1976</footer>
    </div>
  );
}
