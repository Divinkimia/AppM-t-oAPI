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
db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS geoloc (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            latitude REAL NOT NULL,
            longitude REAL NOT NULL,
            mood TEXT,
            timestamp INTEGER NOT NULL
        )
    `, (err) => {
        if (err) {
            console.error(err.message);
        } else {
            console.log('✅ Table geoloc prête');
        }
    });
});

// INSERT sécurisé
function inserer(lat, long, mood, timestamp) {
    db.run(
        'INSERT INTO geoloc (latitude, longitude, mood, timestamp) VALUES (?, ?, ?, ?)',
        [lat, long, mood, timestamp],
        function (err) {
            if (err) {
                console.error('❌ Erreur insertion :', err.message);
            } else {
                console.log('✅ Donnée insérée, ID =', this.lastID);
            }
        }
    );
}

// Stockage temporaire des enregistrements
let records = [];


app.get('/weather/:lat/:long', async (req, res) => {
    const { lat, long } = req.params;

    // Validation  que lat et long sont des nombres valides
    if (isNaN(lat) || isNaN(long)) {
        return res.status(400).json({ error: 'Latitude et longitude doivent être des nombres' });
    }

    try {
        const apiKey = 'f825e98894ea4d1589c121424261601'; // MA CLE API
        const query = `${parseFloat(lat)},${parseFloat(long)}`;
        const apiUrl = `https://api.weatherapi.com/v1/current.json?key=${apiKey}&q=${query}&aqi=yes`;

        console.log('📍 Requête météo vers:', apiUrl);

        const fetchResponse = await fetch(apiUrl);
        const jsonData = await fetchResponse.json();

        console.log('Réponse API:', jsonData);

        if (jsonData.error) {
            return res.status(400).json({ error: jsonData.error.message });
        }

        res.json(jsonData);
    } catch (error) {
        console.error(' Erreur météo:', error);
        res.status(500).json({ error: 'Erreur serveur: ' + error.message });
    }
});


app.post('/api/locations', (req, res) => {
    const { lat, long, mood } = req.body;

    // Validation
    if (!lat || !long) {
        return res.status(400).json({ error: 'Latitude et longitude requises' });
    }

    const timestamp = Date.now();

    // Sauvegarder dans SQLite
    inserer(lat, long, mood, timestamp);

    // Aussi dans l'array (pour référence)
    records.push({
        id: records.length + 1,
        latitude: lat,
        longitude: long,
        mood,
        timestamp
    });

    res.json({ status: 'ok', message: 'Données enregistrées' });
});


app.get('/api/all', (req, res) => {
    res.json({ status: 'ok', data: records });
});

app.listen(PORT, () => {
    console.log(`✅ Serveur démarré sur http://localhost:${PORT}`);
});
