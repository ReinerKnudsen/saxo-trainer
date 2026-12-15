<!--
  Gemeinsamer Rahmen für alle Seiten: globale Styles und Navigation.
  Svelte 5: `children` ist der Inhalt der jeweiligen Seite, `{@render children()}` setzt ihn ein.
-->
<script lang="ts">
  import { page } from '$app/state';
  import { requestPersistentStorage } from '$lib/trainer/storage-protection';
  let { children } = $props();

  // Einmal beim Start um dauerhaften Speicher bitten (ohne await, Fehler werden verschluckt).
  requestPersistentStorage();
</script>

<nav>
  <a href="/" class:active={page.url.pathname === '/'}>Trainer</a>
  <a href="/stuecke" class:active={page.url.pathname.startsWith('/stuecke')}>Melodien</a>
  <a href="/statistik" class:active={page.url.pathname === '/statistik'}>Statistik</a>
  <a href="/tonerkennung" class:active={page.url.pathname === '/tonerkennung'}>Tonerkennung</a>
</nav>

{@render children()}

<style>
  :global(*) { box-sizing: border-box; }
  :global(body) { margin: 0; background: #101827; color: #eef3fb; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
  :global(main) { width: min(100% - 32px, 620px); margin: 0 auto; padding: 18px 0 42px; }
  /* Gemeinsame Checkbox für alle Seiten: <input type="checkbox" class="checkbox">.
     Liegt hier global, damit alle Checkboxen gleich aussehen. Eine Svelte-Komponente
     wäre zu viel für ein einzelnes Input-Feld.
     Eigene Gestaltung statt accent-color: accent-color färbt nur den angehakten
     Zustand, der leere bliebe weiß. So ist sie aus grau, an grün (gleiches Grün wie
     der Start-Button). */
  :global(.checkbox) {
    appearance: none; flex: none; width: 20px; height: 20px; margin: 0;
    border: 1px solid #3a4a63; border-radius: 6px; background: #2c3b53;
    display: grid; place-items: center; cursor: pointer;
  }
  :global(.checkbox:checked) { background: #77e0b3; border-color: #77e0b3; }
  :global(.checkbox:checked::after) {
    content: ''; width: 5px; height: 10px; margin-top: -2px;
    border: solid #081522; border-width: 0 2.5px 2.5px 0; transform: rotate(45deg);
  }
  :global(.checkbox:focus-visible) { outline: 2px solid #8fb6f4; outline-offset: 2px; }
  nav { display: flex; gap: 6px; justify-content: center; padding: max(14px, env(safe-area-inset-top)) 16px 0; }
  nav a { color: #9eafc8; text-decoration: none; font-size: 14px; padding: 8px 14px; border-radius: 999px; }
  nav a.active { background: #1d2b42; color: #eef3fb; }
</style>
