// =========== Elements ===========
const startLocationBtn = document.getElementById('startLocationBtn');
const locationStatus = document.getElementById('locationStatus');
const latitudeValue = document.getElementById('latitudeValue');
const longitudeValue = document.getElementById('longitudeValue');
const accuracyValue = document.getElementById('accuracyValue');

const globalStatus = document.getElementById('globalStatus');
const recordStatus = document.getElementById('recordStatus');
const recordTimerEl = document.getElementById('recordTimer');
const speakerResult = document.getElementById('speakerResult');
const waveform = document.getElementById('waveform');

const startRecordBtn = document.getElementById('startRecordBtn');
const stopRecordBtn = document.getElementById('stopRecordBtn');

let watchId = null;
let mediaRecorder = null;
let audioChunks = [];
let recordStartTime = null;
let timerInterval = null;

// =========== Helpers ===========
function setGlobalStatus(text) {
  globalStatus.childNodes[1].textContent = ' ' + text;
}

function setRecordStatus(text, type = 'normal') {
  recordStatus.textContent = text;
  recordStatus.classList.remove('recording', 'error');
  if (type === 'recording') recordStatus.classList.add('recording');
  if (type === 'error') recordStatus.classList.add('error');
}

function startTimer() {
  recordStartTime = Date.now();
  timerInterval = setInterval(() => {
    const elapsed = Math.floor((Date.now() - recordStartTime) / 1000);
    const m = String(Math.floor(elapsed / 60)).padStart(2, '0');
    const s = String(elapsed % 60).padStart(2, '0');
    recordTimerEl.textContent = `${m}:${s}`;
  }, 250);
}

function stopTimer() {
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = null;
  recordTimerEl.textContent = '00:00';
}

// =========== Live Location ===========
startLocationBtn.addEventListener('click', () => {
  if (!navigator.geolocation) {
    locationStatus.textContent = 'Geolocation is not supported by your browser.';
    setGlobalStatus('Location not supported');
    return;
  }

  locationStatus.textContent = 'Requesting permission...';
  setGlobalStatus('Requesting location access');

  watchId = navigator.geolocation.watchPosition(
    (pos) => {
      const { latitude, longitude, accuracy } = pos.coords;
      locationStatus.textContent = 'Location tracking active';
      latitudeValue.textContent = latitude.toFixed(6);
      longitudeValue.textContent = longitude.toFixed(6);
      accuracyValue.textContent = `±${Math.round(accuracy)} m`;
      setGlobalStatus('Location locked');
    },
    (err) => {
      locationStatus.textContent = `Error: ${err.message}`;
      setGlobalStatus('Location error');
    },
    {
      enableHighAccuracy: true,
      maximumAge: 1000,
      timeout: 10000
    }
  );
});

// =========== Voice / Speaker Recognition ===========
async function startRecording() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(stream);
    audioChunks = [];

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        audioChunks.push(e.data);
      }
    };

    mediaRecorder.onstart = () => {
      waveform.classList.add('active');
      setRecordStatus('Recording... speak now.', 'recording');
      startRecordBtn.disabled = true;
      stopRecordBtn.disabled = false;
      speakerResult.textContent = '—';
      setGlobalStatus('Recording audio');
      startTimer();
    };

    mediaRecorder.onstop = async () => {
      waveform.classList.remove('active');
      setRecordStatus('Processing audio...');
      startRecordBtn.disabled = false;
      stopRecordBtn.disabled = true;
      stopTimer();
      setGlobalStatus('Analyzing voice');

      const blob = new Blob(audioChunks, { type: 'audio/webm' });
      const formData = new FormData();
      formData.append('audio', blob, 'recording.webm');

      try {
        const res = await fetch('/api/predict-speaker', {
          method: 'POST',
          body: formData
        });

        if (!res.ok) {
          throw new Error('Server error: ' + res.status);
        }

        const data = await res.json();
        if (data.error) {
          setRecordStatus('Error from recognition engine.', 'error');
          speakerResult.textContent = '—';
          setGlobalStatus('Recognition error');
        } else {
          setRecordStatus('Done');
          speakerResult.textContent = data.speaker || 'Unknown';
          setGlobalStatus('Speaker identified');
        }
      } catch (err) {
        console.error(err);
        setRecordStatus('Error contacting server.', 'error');
        speakerResult.textContent = '—';
        setGlobalStatus('Network error');
      }
    };

    mediaRecorder.start();
  } catch (err) {
    console.error(err);
    setRecordStatus('Microphone access denied or error.', 'error');
    setGlobalStatus('Mic access denied');
  }
}

function stopRecording() {
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
  }
}

startRecordBtn.addEventListener('click', startRecording);
stopRecordBtn.addEventListener('click', stopRecording);