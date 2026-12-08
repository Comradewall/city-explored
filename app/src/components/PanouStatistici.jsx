import { useEffect, useState } from 'react'
import { getStatistici } from '../api/statistici.js'

// Cifrele sunt calculate în SQL (COUNT, SUM) de server; panoul doar le afișează.
// `total` schimbat (o destinație nouă) reia cererea.
export default function PanouStatistici({ total }) {
  const [prag, setPrag] = useState('3')
  const [tara, setTara] = useState('')
  const [date, setDate] = useState(null)
  const [eroare, setEroare] = useState(null)

  const pragValid = Number.isInteger(Number(prag)) && Number(prag) >= 1

  useEffect(() => {
    if (!pragValid) return

    let anulat = false // ignoră răspunsurile întârziate ale unei cereri depășite

    async function incarca() {
      try {
        const rezultat = await getStatistici(prag, tara.trim())
        if (anulat) return
        setDate(rezultat)
        setEroare(null)
      } catch (err) {
        if (!anulat) setEroare(err.message)
      }
    }

    incarca()
    return () => {
      anulat = true
    }
  }, [prag, tara, total, pragValid])

  let continut
  if (!pragValid) {
    continut = <p className="gol">Pragul trebuie să fie un număr întreg pozitiv.</p>
  } else if (eroare) {
    continut = <p className="stare eroare">Statistici indisponibile: {eroare}</p>
  } else if (date === null) {
    continut = <p className="stare">Se încarcă statisticile...</p>
  } else if (date.destinatii === 0) {
    continut = <p className="gol">Nicio destinație cu cel puțin {prag} zile.</p>
  } else {
    continut = (
      <ul>
        <li>Destinații: {date.destinatii}</li>
        <li>Total zile: {date.zile}</li>
        <li>Media: {date.medie.toFixed(1)} zile</li>
      </ul>
    )
  }

  return (
    <section className="panou">
      <h2>Statistici</h2>
      <label>
        Cel puțin{' '}
        <input type="number" value={prag} onChange={(event) => setPrag(event.target.value)} />{' '}
        zile
      </label>{' '}
      <label>
        Țara{' '}
        <input
          className="camp-tara"
          type="text"
          placeholder="toate"
          value={tara}
          onChange={(event) => setTara(event.target.value)}
        />
      </label>
      {continut}
    </section>
  )
}
