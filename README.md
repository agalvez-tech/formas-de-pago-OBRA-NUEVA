# RK Forma de Pago — Obra Nueva

Calculadora de forma de pago para promociones de obra nueva de RK Palanca Fontestad.
Genera un Word (.docx) con la identidad de marca RK Palanca, listo para enviar al cliente.

## Qué calcula

- Precio de la vivienda (y opcionalmente un concepto adicional: garaje/trastero), sin IVA y con IVA.
- **Reserva**: campo opcional. Si la promoción no tiene reserva, se pasa directo a Contrato.
- **Contrato**: el resto del primer tramo (10% por defecto) una vez descontada la reserva.
- **Aplazado**: repartido en el número de cuotas que indiques (para promociones ya iniciadas, reduce
  este número según lo que quede pendiente).
- **Escritura**: el resto (80% por defecto).
- Los tres porcentajes (Reserva+Contrato / Aplazado / Escritura) son ajustables por si un promotor
  concreto usa una estructura distinta al 10/10/80 habitual, pulsa "Ajustar porcentajes".

Todos los importes se muestran sin IVA, con IVA y el total, tanto en pantalla como en el Word descargado.

## Uso local

```bash
npm install
npm run dev
```

Abre la URL que indique Vite (normalmente http://localhost:5173).

## Desplegar en Vercel (igual que el resto de calculadoras RK)

```bash
npm run build
```

Sube el repositorio a GitHub (agalvez-tech) y conéctalo en Vercel, o usa:

```bash
git init
git add .
git commit -m "RK Forma de Pago - Obra Nueva"
git remote add origin <URL_DEL_REPO>
git push -u origin main
```

En Vercel: Framework = Vite, Build Command = npm run build, Output Directory = dist.

## Estructura

- src/calc.js: lógica de cálculo (pura, sin dependencias de UI).
- src/wordExport.js: genera el .docx con la librería docx (branding RK: naranja #CF731B, negro, Montserrat).
- src/App.jsx / src/App.css: interfaz de la calculadora.

## Nota sobre el logo

El documento usa de momento un logotipo de texto ("RK PALANCA FONTESTAD") con la línea naranja de marca,
porque no se dispone del archivo de logo oficial en este entorno. Si me pasas el PNG del logo
(PALANCA_neutrohoriz.png u otro), lo incorporo en la cabecera del Word y en la web en el mismo sitio.
