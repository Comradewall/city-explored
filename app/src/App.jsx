import { useEffect, useState } from 'react'
import { getNevizitate, totalZile } from './utils/destinatii.js'
import {
  getDestinatii,
  postDestinatie,
  patchVizitat,
  stergeDestinatie,
} from './api/destinatii.js'
import { citesteSesiune, scrieSesiune, stergeSesiune } from './sesiune.js'
import PaginaAutentificare from './components/PaginaAutentificare.jsx'
import BaraCont from './components/BaraCont.jsx'
import Rezumat from './components/Rezumat.jsx'
import FormularDestinatie from './components/FormularDestinatie.jsx'
import Cautare from './components/Cautare.jsx'
import ListaDestinatii from './components/ListaDestinatii.jsx'
import PanouStatistici from './components/PanouStatistici.jsx'
import './App.css'

function explica(error) {
  if (error.message.includes('401')) {
    return 'Serverul a refuzat operația: sesiunea nu este valabilă.'
  }
  return `Operația nu a reușit: ${error.message}`
}

export default function App() {
  const [sesiune, setSesiune] = useState(citesteSesiune)
  const [destinatii, setDestinatii] = useState([])
  const [incarcare, setIncarcare] = useState(true)
  const [eroare, setEroare] = useState(null)
  const [eroareActiune, setEroareActiune] = useState(null)
  const [seTrimite, setSeTrimite] = useState(false)
  const [cautare, setCautare] = useState('')

  useEffect(() => {
    async function incarca() {
      try {
        const date = await getDestinatii()
        setDestinatii(date)
      } catch (err) {
        setEroare(err.message)
      } finally {
        setIncarcare(false)
      }
    }

    incarca()
  }, [])

  function handleIntrare(token, email) {
    const noua = { rol: 'utilizator', email, token }
    scrieSesiune(noua)
    setSesiune(noua)
    setEroareActiune(null)
  }

  function handleVizitator() {
    const noua = { rol: 'vizitator' }
    scrieSesiune(noua)
    setSesiune(noua)
    setEroareActiune(null)
  }

  function handleIesire() {
    stergeSesiune()
    setSesiune(null)
    setEroareActiune(null)
  }

  async function handleToggle(id) {
    const curenta = destinatii.find((d) => d.id === id)
    if (!curenta) return
    try {
      const salvata = await patchVizitat(id, !curenta.vizitat, sesiune.token)
      setDestinatii((curent) => curent.map((d) => (d.id === id ? salvata : d)))
      setEroareActiune(null)
    } catch (err) {
      setEroareActiune(explica(err))
    }
  }

  // întoarce true dacă destinația a fost salvată, ca formularul să se golească
  async function handleAdd(noua) {
    setSeTrimite(true)
    try {
      const salvata = await postDestinatie(noua, sesiune.token)
      setDestinatii((curent) => [...curent, salvata])
      setEroareActiune(null)
      return true
    } catch (err) {
      setEroareActiune(explica(err))
      return false
    } finally {
      setSeTrimite(false)
    }
  }

  async function handleSterge(id) {
    try {
      await stergeDestinatie(id, sesiune.token)
      setDestinatii((curent) => curent.filter((d) => d.id !== id))
      setEroareActiune(null)
    } catch (err) {
      setEroareActiune(explica(err))
    }
  }

  if (!sesiune) {
    return <PaginaAutentificare onIntrare={handleIntrare} onVizitator={handleVizitator} />
  }

  if (incarcare) {
    return (
      <main>
        <h1>City Explorer</h1>
        <BaraCont sesiune={sesiune} onIesire={handleIesire} />
        <p className="stare">Se încarcă destinațiile...</p>
      </main>
    )
  }

  if (eroare) {
    return (
      <main>
        <h1>City Explorer</h1>
        <BaraCont sesiune={sesiune} onIesire={handleIesire} />
        <p className="stare eroare">Nu am putut încărca datele: {eroare}</p>
      </main>
    )
  }

  const autentificat = sesiune.rol === 'utilizator'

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
    continut = (
      <ListaDestinatii
        destinatii={afisate}
        onToggle={handleToggle}
        onSterge={handleSterge}
        autentificat={autentificat}
      />
    )
  }

  return (
    <main>
      <h1>City Explorer</h1>
      <BaraCont sesiune={sesiune} onIesire={handleIesire} />
      <Rezumat
        total={destinatii.length}
        nevizitate={nevizitate.length}
        zile={totalZile(nevizitate)}
      />
      {autentificat ? (
        <FormularDestinatie onAdd={handleAdd} seTrimite={seTrimite} />
      ) : (
        <p className="doar-citire">
          Ești vizitator. Intră în cont ca să adaugi, să marchezi sau să ștergi destinații.
        </p>
      )}
      {eroareActiune && <p className="stare eroare">{eroareActiune}</p>}
      <Cautare valoare={cautare} onChange={setCautare} />
      <PanouStatistici total={destinatii.length} />
      {continut}
    </main>
  )
}
