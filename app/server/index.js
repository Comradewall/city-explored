import express from 'express'
import cors from 'cors'
import { pool } from './db.js'
import { jurnal } from './jurnal.js'
import { cereToken } from './autentificare.js'
import auth from './rute/auth.js'
import statistici from './rute/statistici.js'
import jurnalRute from './rute/jurnal.js'

const app = express()

// Ordinea contează: middleware-urile rulează în ordinea în care sunt scrise.
// jurnal e ÎNAINTEA lui cors(): pentru cererile OPTIONS (verificarea prealabilă),
// cors() răspunde singur cu 204 și nu mai apelează next(), deci tot ce e scris
// după el nu le-ar mai vedea niciodată.
app.use(jurnal)
app.use(cors()) // permite paginii să folosească răspunsul
app.use(express.json()) // citește corpul cererilor POST și PATCH

// MariaDB întoarce id ca număr și BOOLEAN ca 0/1; interfața așteaptă șir și boolean.
const formateaza = (d) => ({ ...d, id: String(d.id), vizitat: Boolean(d.vizitat) })

const COLOANE = 'id, oras, tara, zile, vizitat'

// ---------- Exercițiul 1b: toate destinațiile (publică) ----------
app.get('/api/destinatii', async (req, res) => {
  const [randuri] = await pool.query(`SELECT ${COLOANE} FROM destinatii ORDER BY id`)
  res.json(randuri.map(formateaza))
})

// ---------- Exercițiul 5a: căutare exactă după oraș (publică) ----------
// Scrisă înaintea rutelor cu :id, ca "caut" să nu fie confundat cu un identificator.
app.get('/api/destinatii/caut', async (req, res) => {
  const oras = req.query.oras
  if (typeof oras !== 'string' || oras === '') {
    return res.status(400).json({ eroare: 'Parametrul oras lipsește.' })
  }

  const [randuri] = await pool.query(
    `SELECT ${COLOANE} FROM destinatii WHERE oras = ? ORDER BY id`,
    [oras],
  )
  res.json(randuri.map(formateaza))
})

// ---------- Exercițiul 2: adăugarea unei destinații (protejată) ----------
app.post('/api/destinatii', cereToken, async (req, res) => {
  const { oras, tara, zile } = req.body ?? {}

  const textValid = (v) => typeof v === 'string' && v.trim() !== '' && v.trim().length <= 100
  // Number.isInteger("3") este false: un număr trimis ca text se respinge
  if (!textValid(oras) || !textValid(tara) || !Number.isInteger(zile) || zile < 1 || zile > 30) {
    return res.status(400).json({ eroare: 'Date invalide.' })
  }

  const orasCurat = oras.trim()
  const taraCurata = tara.trim()

  const [rezultat] = await pool.query(
    'INSERT INTO destinatii (oras, tara, zile, vizitat) VALUES (?, ?, ?, ?)',
    [orasCurat, taraCurata, zile, false],
  )

  res.status(201).json({
    id: String(rezultat.insertId),
    oras: orasCurat,
    tara: taraCurata,
    zile,
    vizitat: false,
  })
})

// ---------- Exercițiul 3a: marcarea ca vizitat (protejată) ----------
app.patch('/api/destinatii/:id', cereToken, async (req, res) => {
  const id = Number(req.params.id)
  const vizitat = req.body?.vizitat

  if (typeof vizitat !== 'boolean') {
    return res.status(400).json({ eroare: 'Câmpul vizitat trebuie să fie true sau false.' })
  }
  if (!Number.isInteger(id)) {
    return res.status(404).json({ eroare: 'Destinația nu există.' })
  }

  const [rezultat] = await pool.query('UPDATE destinatii SET vizitat = ? WHERE id = ?', [
    vizitat,
    id,
  ])

  if (rezultat.affectedRows === 0) {
    return res.status(404).json({ eroare: 'Destinația nu există.' })
  }

  const [randuri] = await pool.query(`SELECT ${COLOANE} FROM destinatii WHERE id = ?`, [id])
  res.json(formateaza(randuri[0]))
})

// ---------- Laborator 6, Exercițiul 2c: ștergerea unei destinații (protejată) ----------
app.delete('/api/destinatii/:id', cereToken, async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id)) {
    return res.status(404).json({ eroare: 'Destinația nu există.' })
  }

  const [rezultat] = await pool.query('DELETE FROM destinatii WHERE id = ?', [id])

  if (rezultat.affectedRows === 0) {
    return res.status(404).json({ eroare: 'Destinația nu există.' })
  }

  res.status(204).end()
})

// ---------- Exercițiul 1c: ruta de ecou (temporară, pentru fișă) ----------
app.all('/api/ecou/:id', (req, res) => {
  res.json({ params: req.params, query: req.query, body: req.body })
})

// ---------- Grupuri de rute în fișiere separate ----------
app.use('/api/auth', auth)
app.use('/api/statistici', statistici)
app.use('/api/jurnal', jurnalRute)

// Erori netratate (interogare eșuată, JSON invalid): răspuns JSON, nu pagină HTML
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  const status = err.status ?? 500
  if (status >= 500) console.error(err)
  res.status(status).json({ eroare: status >= 500 ? 'Eroare internă.' : 'Cerere invalidă.' })
})

const port = Number(process.env.PORT) || 3000
app.listen(port, () => {
  console.log(`API pornit pe http://localhost:${port}`)
})
