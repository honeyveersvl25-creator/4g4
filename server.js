// server.js
const express = require('express');
const path = require('path');
const multer = require('multer');
const cors = require('cors');

const app = express();
const port = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files (index.html, etc.)
app.use(express.static(path.join(__dirname)));

// Multer for in‑memory uploads
const upload = multer({ storage: multer.memoryStorage() });

// Fake speaker list
const knownSpeakers = ['Alice', 'Bob', 'Charlie', 'David', 'Eva'];

// Fake “model”: picks a deterministic name from buffer
function fakePredictSpeaker(buffer) {
  if (!buffer || buffer.length < 1500) return 'Unknown / Too short';

  let sum = 0;
  const step = Math.max(1, Math.floor(buffer.length / 2000));
  for (let i = 0; i < buffer.length; i += step) {
    sum = (sum + buffer[i]) % 100000;
  }
  const idx = sum % knownSpeakers.length;
  return knownSpeakers[idx];
}

// Voice recognition endpoint
app.post('/api/predict-speaker', upload.single('audio'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio uploaded.' });
    }
    const audioBuffer = req.file.buffer;
    const speaker = fakePredictSpeaker(audioBuffer);
    return res.json({ speaker });
  } catch (err) {
    console.error('Error in /api/predict-speaker:', err);
    res.status(500).json({ error: 'Server error while predicting.' });
  }
});

// OPTIONAL: reverse geocode endpoint stub (if you call /api/reverse-geocode in your JS)
// Right now this just returns a dummy address so your HTML won’t break.l
app.get('/api/reverse-geocode', (req, res) => {
  const { lat, lng } = req.query;
  res.json({
    formatted_address: `Lat ${lat}, Lng ${lng} (demo address)`
  });
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
  console.log(`Open http://localhost:${port} in the browser`);
});