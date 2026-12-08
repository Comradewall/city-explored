import { pool } from './db.js'

export function jurnal(req, res, next) {
  const inceput = process.hrtime.bigint()

  // Calea se reține aici, înainte de next(): req.path se schimbă în interiorul
  // unui router montat cu app.use. Se păstrează doar calea, fără ?parametri,
  // ca cererile către aceeași rută să se grupeze în raport.
  const metoda = req.method
  const cale = req.originalUrl.split('?')[0].slice(0, 255)

  // Codul de stare și durata se cunosc abia după ce răspunsul a plecat.
  res.on('finish', async () => {
    const durata = Math.round(Number(process.hrtime.bigint() - inceput) / 1e6)

    // O eroare apărută aici nu mai poate deveni un răspuns (a plecat deja),
    // iar Express nu o prinde: fără try/catch ar opri procesul.
    try {
      await pool.query(
        'INSERT INTO jurnal (metoda, cale, status, durata_ms) VALUES (?, ?, ?, ?)',
        [metoda, cale, res.statusCode, durata],
      )
    } catch (err) {
      console.error('Jurnal: nu am putut scrie rândul:', err.message)
    }
  })

  next()
}
