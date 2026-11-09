// temporar 3002 pentru exercițiul 5; se pune la loc pe 3001 după
const API_URL = 'http://localhost:3002'

async function raspuns(response) {
  if (!response.ok) {
    throw new Error(`Serverul a răspuns cu ${response.status}`)
  }
  return response.json()
}

export async function getDestinatii(pagina) {
  return raspuns(await fetch(`${API_URL}/destinatii?_page=${pagina}&_per_page=20`))
}

export async function postDestinatie(d) {
  return raspuns(
    await fetch(`${API_URL}/destinatii`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(d),
    }),
  )
}

export async function patchVizitat(id, vizitat) {
  return raspuns(
    await fetch(`${API_URL}/destinatii/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vizitat }),
    }),
  )
}
