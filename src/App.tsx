import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';

type Meal = {
  id: string;
  date: string;
  approx_time: string;
  title: string;
  details: string;
  updated_by: string;
  updated_at: string;
};

function App() {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [status, setStatus] = useState('Łączenie...');

  useEffect(() => {
    const fetchMeals = async () => {
      const { data, error } = await supabase
        .from('meals')
        .select('*')
        .order('date', { ascending: true });

      if (error) {
        setStatus(`Błąd pobierania: ${error.message}`);
        return;
      }

      setMeals(data ?? []);
      setStatus('Połączono (nasłuchuję Realtime)');
    };

    fetchMeals();

    const channel = supabase
      .channel('meals-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'meals' },
        (payload) => {
          console.log('Zmiana Realtime:', payload);
          fetchMeals();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <main>
      <h1>Co na obiad</h1>
      <p style={{ color: 'var(--muted)', marginBottom: '16px' }}>{status}</p>

      <ul style={{ listStyle: 'none', display: 'grid', gap: '12px' }}>
        {meals.map((meal) => (
          <li
            key={meal.id}
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '10px',
              padding: '12px',
            }}
          >
            <strong>{meal.date}</strong> · {meal.approx_time}
            <h2 style={{ marginTop: '4px' }}>{meal.title}</h2>
            {meal.details && <p>{meal.details}</p>}
          </li>
        ))}
      </ul>
    </main>
  );
}

export default App;