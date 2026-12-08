# Lucrarea 5 — rezolvare

## Pornire (trei terminale)
```
cd app/server && docker compose up -d      # MariaDB (o dată; apoi rămâne pornit)
cd app/server && npm install && npm run dev  # Express pe :3000
cd app && npm install && npm run dev       # Vite pe :5173
```
DataGrip: localhost:3306, user `web`, parola `web`, baza `city_explorer`.

## Ce s-a făcut, pe exerciții
- **1a/1b/1c** `server/db.js`, `GET /api/destinatii` (id -> șir, vizitat -> boolean), ruta de ecou `/api/ecou/:id`
- **2** `POST /api/destinatii`: 400 + `{"eroare":"Date invalide."}`, 201 + obiect complet; `"zile":"3"` e respins
- **3a** `PATCH /api/destinatii/:id`: 404 când `affectedRows` = 0
- **3b** `src/api/destinatii.js`: `API_URL = 'http://localhost:3000/api'`
- **3c** `app.use('/api/statistici', statistici)` + `PanouStatistici` (prag + țară)
- **4a/4b/4d** `server/jurnal.js`, `server/rute/jurnal.js`; `app.use(jurnal)` este scris ÎNAINTE de `app.use(cors())`
- **5a** `GET /api/destinatii/caut?oras=...` (interogare cu parametru)
- **5b** `server/genereaza.js`; **5c/5d** se fac în DataGrip (vezi mai jos)

## Ce nu se poate rezolva din cod (fișa)
Predicțiile, duratele din Network, `EXPLAIN` și capturile trebuie măsurate pe calculatorul tău.
Comenzile și ce ar trebui să iasă (conform lucrării):
- `EXPLAIN SELECT id, oras, tara FROM destinatii WHERE oras = 'Zalau-199943';`
  fără index: `type=ALL`, `key=NULL`, `rows≈200000`
- `CREATE INDEX idx_oras ON destinatii (oras);` apoi același EXPLAIN: `type=ref`, `key=idx_oras`, `rows=1`
- Cerere: `http://localhost:3000/api/destinatii/caut?oras=Zalau-199943` — durata scade cam de 10 ori
- Punctul 4 (interogarea lipită): rulează cu `?metoda=GET`, `?metoda=XYZ` și
  `?metoda=GET' OR '1'='1` pe o versiune în care filtrul e lipit în text
  (`sql += \` WHERE metoda = '${metoda}'\``); a treia întoarce tot jurnalul.
  Cu `?` în loc de lipire, a treia întoarce `[]`.
- Concluzia (5e): `GET /api/destinatii` trebuie să primească `LIMIT`/`OFFSET` (paginare pe server);
  indexul nu ajută pentru că problema e cantitatea de date trimise, nu căutarea.
- Curățare după ex. 5: `DELETE FROM destinatii WHERE id > 6;`

## Notă despre proiectul de plecare
Proiectul tău avea varianta cu paginare (json-server, :3002) și un panou care citea tot din json-server.
Am pornit de la `App_old.jsx` (fără paginare), cum cere lucrarea, și am rescris panoul să folosească `/api/statistici`.
Fișierele `destinatii.paginat.js`, `db.json` etc. au rămas neatinse.
