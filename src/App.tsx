import { supabase } from './lib/supabase';

function App() {
  const isReady = Boolean(supabase);

  return (
    <main>
      <h1>Co na obiad</h1>
      <p>Klient Supabase: {isReady ? 'gotowy' : 'błąd konfiguracji'}</p>
    </main>
  );
}

export default App;