import { useEffect, useMemo, useState } from 'react';
import { supabase } from './lib/supabase';
import type { CardItem, TradeEvent } from './types/db';

export default function App() {
  const [activeEvent, setActiveEvent] = useState<TradeEvent | null>(null);
  const [cards, setCards] = useState<CardItem[]>([]);
  const [query, setQuery] = useState('');
  const [selectedCard, setSelectedCard] = useState<CardItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [showAuth, setShowAuth] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data: eventData } = await supabase
        .from('events')
        .select('*')
        .eq('status', 'active')
        .limit(1)
        .maybeSingle();

      setActiveEvent(eventData);

      if (eventData) {
        const { data: cardData } = await supabase
          .from('cards')
          .select('*, profiles(display_name, contact_note)')
          .eq('event_id', eventData.id)
          .eq('is_available', true)
          .order('created_at', { ascending: false });

        setCards(cardData ?? []);
      }
      setLoading(false);
    }
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cards;
    return cards.filter(
      (c) =>
        (c.title?.toLowerCase().includes(q) ?? false) ||
        c.tags.some((t) => t.includes(q)) ||
        (c.profiles?.display_name?.toLowerCase().includes(q) ?? false)
    );
  }, [cards, query]);

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    await supabase.auth.signInWithOtp({ email: email.trim() });
    setEmail('');
    setShowAuth(false);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-10 border-b bg-white/95 backdrop-blur px-4 py-3">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-bold">{activeEvent?.name ?? 'Trade Night'}</h1>
            <p className="text-xs text-slate-500">{filtered.length} cards available</p>
          </div>
          <button
            onClick={() => setShowAuth(true)}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white"
          >
            Sign In / Add
          </button>
        </div>
        <div className="mx-auto mt-2.5 max-w-4xl">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title, tag, or owner..."
            className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
        </div>
      </header>

      <main className="mx-auto max-w-4xl p-4">
        {loading ? (
          <p className="py-12 text-center text-sm text-slate-500">Loading catalog...</p>
        ) : filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">No matching cards yet.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {filtered.map((card) => (
              <button
                key={card.id}
                onClick={() => setSelectedCard(card)}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-sm"
              >
                <img
                  src={card.thumb_url}
                  alt={card.title ?? 'Trading card'}
                  loading="lazy"
                  className="aspect-[3/4] w-full object-cover"
                />
                <div className="p-2">
                  <p className="truncate text-xs font-semibold">
                    {card.title || 'Untitled card'}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    {card.profiles?.display_name ?? 'Collector'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>

      {selectedCard && (
        <div
          className="fixed inset-0 z-20 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setSelectedCard(null)}
        >
          <div
            className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={selectedCard.image_url}
              alt={selectedCard.title ?? 'Trading card'}
              className="max-h-[65vh] w-full object-contain bg-slate-100"
            />
            <div className="space-y-2 p-4">
              <h2 className="text-base font-bold">{selectedCard.title || 'Untitled card'}</h2>
              <p className="text-sm text-slate-600">
                Owner: <span className="font-medium">{selectedCard.profiles?.display_name}</span>
                {selectedCard.profiles?.contact_note ? ` · ${selectedCard.profiles.contact_note}` : ''}
              </p>
              {selectedCard.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedCard.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-700"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
              <button
                onClick={() => setSelectedCard(null)}
                className="mt-2 w-full rounded-lg border border-slate-300 py-2 text-sm font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {showAuth && (
        <div
          className="fixed inset-0 z-20 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setShowAuth(false)}
        >
          <form
            onSubmit={handleMagicLink}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm space-y-3 rounded-2xl bg-white p-5 shadow-xl"
          >
            <h2 className="text-base font-bold">Sign in with Magic Link</h2>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-slate-900 py-2 text-sm font-medium text-white"
            >
              Send Sign-In Link
            </button>
          </form>
        </div>
      )}
    </div>
  );
}