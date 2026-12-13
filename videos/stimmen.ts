// Listet die ElevenLabs-Stimmen deines Kontos auf (eigene, gespeicherte und Standardstimmen).
// Die gewünschte voice_id kommt in .env als ELEVENLABS_VOICE_ID.
//
// Aufruf:  npm run video:stimmen

try {
  process.loadEnvFile(new URL('../.env', import.meta.url).pathname);
} catch {
  // keine .env
}

const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) {
  console.error('ELEVENLABS_API_KEY fehlt in .env (Vorlage: .env.example).');
  process.exit(1);
}

type Voice = { voice_id: string; name: string; category?: string; labels?: Record<string, string> };

const response = await fetch('https://api.elevenlabs.io/v2/voices?page_size=100', {
  headers: { 'xi-api-key': apiKey }
});
if (!response.ok) {
  console.error(`ElevenLabs ${response.status}: ${await response.text()}`);
  process.exit(1);
}
const { voices } = (await response.json()) as { voices: Voice[] };

const current = process.env.ELEVENLABS_VOICE_ID;
for (const v of voices) {
  const labels = Object.values(v.labels ?? {}).join(', ');
  const mark = v.voice_id === current ? '→' : ' ';
  console.log(`${mark} ${v.voice_id}  ${v.name}${labels ? `  (${labels})` : ''}`);
}
if (current && !voices.some((v) => v.voice_id === current)) {
  console.log('\nHinweis: Die Stimme aus ELEVENLABS_VOICE_ID ist nicht in dieser Liste. Stimmen aus der');
  console.log('Voice Library erscheinen hier erst, wenn du sie in deinem Konto speicherst.');
}
