import { useEffect, useState } from 'react'
import { getNevizitate, totalZile } from './utils/destinatii.js'
import { getDestinatii, postDestinatie, patchVizitat } from './api/destinatii.js'
import Rezumat from './components/Rezumat.jsx'
import FormularDestinatie from './components/FormularDestinatie.jsx'
import Cautare from './components/Cautare.jsx'
import ListaDestinatii from './components/ListaDestinatii.jsx'
import './App.css'

export default function App() {
  const [destinatii, setDestinatii] = useState([])
  const [incarcare, setIncarcare] = useState(true)
  const [eroare, setEroare] = useState(null)
  const [eroareActiune, setEroareActiune] = useState(null)
  const [seTrimite, setSeTrimite] = useState(false)
  const [cautare, setCautare] = useState('')
  const [pagina, setPagina] = useState(1)
  const [totalPagini, setTotalPagini] = useState(1)

  useEffect(() => {
    let anulat = false // ignoră răspunsurile întârziate ale unei pagini deja părăsite

    async function incarca() {
      try {
        const rezultat = await getDestinatii(pagina)
        if (anulat) return
        setDestinatii(rezultat.data)
        setTotalPagini(rezultat.pages)
      } catch (err) {
        if (!anulat) setEroare(err.message)
      } finally {
        if (!anulat) setIncarcare(false)
      }
    }

    incarca()
    return () => {
      anulat = true
    }
  }, [pagina])

  async function handleToggle(id) {
    const curenta = destinatii.find((d) => d.id === id)
    try {
      const salvata = await patchVizitat(id, !curenta.vizitat)
      setDestinatii((curent) => curent.map((d) => (d.id === id ? salvata : d)))
      setEroareActiune(null)
    } catch (err) {
      setEroareActiune(`Nu am putut salva modificarea: ${err.message}`)
    }
  }

  // întoarce true dacă destinația a fost salvată, ca formularul să se golească
  async function handleAdd(noua) {
    setSeTrimite(true)
    try {
      const salvata = await postDestinatie(noua)
      setDestinatii((curent) => [...curent, salvata])
      setEroareActiune(null)
      return true
    } catch (err) {
      setEroareActiune(`Nu am putut adăuga destinația: ${err.message}`)
      return false
    } finally {
      setSeTrimite(false)
    }
  }

  if (incarcare) {
    return (
      <main>
        <h1>City Explorer</h1>
        <p className="stare">Se încarcă destinațiile...</p>
      </main>
    )
  }

  if (eroare) {
    return (
      <main>
        <h1>City Explorer</h1>
        <p className="stare eroare">Nu am putut încărca datele: {eroare}</p>
      </main>
    )
  }

  // rezumatul descrie aplicația, deci se calculează din lista completă
  const nevizitate = getNevizitate(destinatii)

  const text = cautare.trim().toLowerCase()
  const afisate = destinatii.filter(
    (d) => d.oras.toLowerCase().includes(text) || d.tara.toLowerCase().includes(text),
  )

  let continut
  if (destinatii.length === 0) {
    continut = <p className="gol">Nu există nicio destinație. Adaugă prima din formular.</p>
  } else if (afisate.length === 0) {
    continut = <p className="gol">Niciun rezultat pentru „{cautare.trim()}”.</p>
  } else {
    continut = <ListaDestinatii destinatii={afisate} onToggle={handleToggle} />
  }

  return (
    <main>
      <h1>City Explorer</h1>
      <Rezumat
        total={destinatii.length}
        nevizitate={nevizitate.length}
        zile={totalZile(nevizitate)}
      />
      <FormularDestinatie onAdd={handleAdd} seTrimite={seTrimite} />
      {eroareActiune && <p className="stare eroare">{eroareActiune}</p>}
      <Cautare valoare={cautare} onChange={setCautare} />
      {continut}
      <div className="paginare">
        <button type="button" onClick={() => setPagina((p) => p - 1)} disabled={pagina === 1}>
          Înapoi
        </button>
        <span>pagina {pagina} din {totalPagini}</span>
        <button
          type="button"
          onClick={() => setPagina((p) => p + 1)}
          disabled={pagina === totalPagini}
        >
          Înainte
        </button>
      </div>
    </main>
  )
}
