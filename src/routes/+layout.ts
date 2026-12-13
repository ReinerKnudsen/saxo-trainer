// Die App braucht Mikrofon und Web Audio – beides gibt es nur im Browser.
// Server-Side Rendering bringt uns nichts und war die Ursache des ersten Fehlers
// (cancelAnimationFrame im Server). Deshalb rendern wir alle Seiten nur im Browser.
export const ssr = false;
