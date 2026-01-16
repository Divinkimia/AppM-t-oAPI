import express from 'express';
import fetch from 'node-fetch';
import sqlite3Lib from 'sqlite3';

const sqlite3 = sqlite3Lib.verbose();
const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static('public'));

// Connexion SQLite
const db = new sqlite3.Database('./weatherAppapi.db', (err) => {
    if (err) {
        console.error('❌ Erreur SQLite :', err.message);
    } else {
        console.log('✅ Connecté à weatherAppapi.db');
    }
});

// Création table
db.run(`
    CREATE TABLE IF NOT EXISTS geoloc (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        latitude REAL NOT NULL,
        longitude REAL NOT NULL,
        mood TEXT,
        timestamp INTEGER NOT NULL
    )
`);

// INSERT
function inserer(lat, long, mood, timestamp) {
    db.run(
        'INSERT INTO geoloc (latitude, longitude, mood, timestamp) VALUES (?, ?, ?, ?)',
        [lat, long, mood, timestamp]
    );
}

// POST localisation
app.post('/api/locations', (req, res) => {
    const { lat, long, mood } = req.body;

    if (!lat || !long) {
        return res.status(400).json({ error: 'Latitude et longitude requises' });
    }

    inserer(lat, long, mood || null, Date.now());
    res.json({ status: 'success' });
});

// GET route météo
app.get('/weather/:lat/:long', async (req, res) => {
    const { lat, long } = req.params;

    if (isNaN(lat) || isNaN(long)) {
        return res.status(400).json({ error: 'Latitude et longitude doivent être des nombres' });
    }

    try {
        const apiKey = 'f825e98894ea4d1589c121424261601'; // Clé API
        const query = `${parseFloat(lat)},${parseFloat(long)}`;
        const apiUrl = `https://api.weatherapi.com/v1/current.json?key=${apiKey}&q=${query}&aqi=yes`;

        console.log('📍 Requête météo:', apiUrl);

        const fetchResponse = await fetch(apiUrl);
        const jsonData = await fetchResponse.json();

        if (jsonData.error) {
            return res.status(400).json({ error: jsonData.error.message });
        }

        res.json(jsonData);
    } catch (error) {
        console.error('❌ Erreur météo:', error);
        res.status(500).json({ error: 'Erreur serveur: ' + error.message });
    }
});

// GET toutes les localisations
app.get('/api/all', (req, res) => {
    db.all(
        'SELECT * FROM geoloc ORDER BY timestamp DESC',
        (err, rows) => {
            if (err) {
                return res.status(500).json({ status: 'error' });
            }
            res.json({ status: 'success', data: rows });
        }
    );
});

app.listen(PORT, () => {
    console.log(`✅ Serveur lancé sur http://localhost:${PORT}`);
});
