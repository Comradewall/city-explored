import { Router } from 'express'
import { pool } from '../db.js'

const router = Router()

// GET /api/jurnal/raport            -> cele mai cerute adrese
// GET /api/jurnal/raport?metoda=GET -> doar cererile cu metoda dată
router.get('/raport', async (req, res) => {
  const metoda = typeof req.query.metoda === 'string' ? req.query.metoda : ''

  let sql = `SELECT metoda, cale, COUNT(*) AS cereri, ROUND(AVG(durata_ms), 1) AS medie_ms
             FROM jurnal`
  const valori = []

  if (metoda !== '') {
    // valoarea merge separat, ca parametru: nu ajunge niciodată în textul comenzii
    sql += ' WHERE metoda = ?'
    valori.push(metoda)
  }

  sql += ` GROUP BY metoda, cale
           ORDER BY cereri DESC
           LIMIT 10`

  const [randuri] = await pool.query(sql, valori)

  // COUNT vine ca număr, dar AVG/ROUND (DECIMAL) vine ca șir: se convertește
  res.json(
    randuri.map((r) => ({
      metoda: r.metoda,
      cale: r.cale,
      cereri: Number(r.cereri),
      medie_ms: Number(r.medie_ms),
    })),
  )
})

export default router
