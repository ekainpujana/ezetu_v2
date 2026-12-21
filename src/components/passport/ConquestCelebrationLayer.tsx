import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useApp } from '@/lib/app-context';
import { useSpots } from '@/lib/data';
import { buildConquest } from '@/lib/passport-conquest';
import { toPassportLang } from '@/lib/passport-strings';
import { ConquestCelebrationModal, type CelebrationItem } from './ConquestCelebrationModal';

function ConquestCelebrationInner() {
  const {
    user,
    lang,
    spotsRefreshKey,
    visitedSpotIds,
    newlyVisitedSpotIds,
    consumeNewlyVisitedSpotIds,
    setTab,
  } = useApp();

  const { spots, loading: spotsLoading } = useSpots(spotsRefreshKey);
  const [queue, setQueue] = useState<CelebrationItem[]>([]);

  // Limpiar cola si se cierra sesión
  useEffect(() => {
    if (!user) setQueue([]);
  }, [user]);

  // Detectar nuevos países o capitales conquistados al marcar un lugar
  useEffect(() => {
    if (!user || newlyVisitedSpotIds.length === 0 || spotsLoading || spots.length === 0) return;

    const allPresent = newlyVisitedSpotIds.every((id) => spots.some((s) => s.id === id));

    const processPending = () => {
      const passLang = toPassportLang(lang);
      const pendingSet = new Set(newlyVisitedSpotIds);

      const prevSpots = spots.filter((s) => visitedSpotIds.has(s.id) && !pendingSet.has(s.id));
      const currSpots = spots.filter((s) => visitedSpotIds.has(s.id) || pendingSet.has(s.id));

      const prevSnap = buildConquest(passLang, prevSpots);
      const currSnap = buildConquest(passLang, currSpots);

      const prevCountryVisited = new Set(prevSnap.countries.filter((r) => r.visited).map((r) => r.id));
      const prevCapitalVisited = new Set(prevSnap.capitals.filter((r) => r.visited).map((r) => r.id));

      const unlocked: CelebrationItem[] = [];

      for (const row of currSnap.countries) {
        if (row.visited && !prevCountryVisited.has(row.id)) {
          const contPrev = prevSnap.countries.filter((r) => r.continent === row.continent && r.visited).length;
          const contCurr = currSnap.countries.filter((r) => r.continent === row.continent && r.visited).length;
          const contTotal = currSnap.countries.filter((r) => r.continent === row.continent).length;
          unlocked.push({
            kind: 'country',
            row,
            continentPrev: contPrev,
            continentCurr: contCurr,
            continentTotal: contTotal,
            worldCurr: currSnap.countriesVisited,
            worldTotal: currSnap.countriesTotal,
          });
        }
      }

      for (const row of currSnap.capitals) {
        if (row.visited && !prevCapitalVisited.has(row.id)) {
          const contPrev = prevSnap.capitals.filter((r) => r.continent === row.continent && r.visited).length;
          const contCurr = currSnap.capitals.filter((r) => r.continent === row.continent && r.visited).length;
          const contTotal = currSnap.capitals.filter((r) => r.continent === row.continent).length;
          const worldCapCurr = currSnap.capitals.filter((r) => r.visited).length;
          unlocked.push({
            kind: 'capital',
            row,
            continentPrev: contPrev,
            continentCurr: contCurr,
            continentTotal: contTotal,
            worldCurr: worldCapCurr,
            worldTotal: currSnap.capitals.length,
          });
        }
      }

      consumeNewlyVisitedSpotIds(newlyVisitedSpotIds);

      if (unlocked.length > 0) {
        setQueue((prev) => [...prev, ...unlocked]);
      }
    };

    if (allPresent) {
      processPending();
      return;
    }

    // Espera hasta 10 s si el lugar es recién creado hasta que refresque la lista de spots
    const staleTimer = window.setTimeout(() => consumeNewlyVisitedSpotIds(newlyVisitedSpotIds), 10000);
    return () => window.clearTimeout(staleTimer);
  }, [user, lang, spots, spotsLoading, visitedSpotIds, newlyVisitedSpotIds, consumeNewlyVisitedSpotIds]);

  // Precarga en segundo plano las imágenes de toda la cola mientras ves el primer logro
  useEffect(() => {
    if (queue.length === 0) return;
    for (const item of queue) {
      const bucket = item.kind === 'country' ? 'stamps' : 'postcards';
      const fileName = `${item.row.id.toLowerCase()}.webp`;
      const url = supabase
        ? supabase.storage.from(bucket).getPublicUrl(fileName).data.publicUrl
        : `https://rbleiikyergtuxqldxfh.supabase.co/storage/v1/object/public/${bucket}/${fileName}`;
      const img = new Image();
      img.src = url;
    }
  }, [queue]);

  const current = queue[0];
  if (!current) return null;

  return (
    <ConquestCelebrationModal
      key={`${current.kind}-${current.row.id}`}
      lang={lang}
      item={current}
      remainingCount={queue.length - 1}
      onNext={() => setQueue((prev) => prev.slice(1))}
      onOpenPassport={() => {
        setQueue([]);
        setTab('passport');
      }}
      onCloseAll={() => setQueue([])}
    />
  );
}

export function ConquestCelebrationLayer() {
  const { isAuthenticated } = useApp();
  if (!isAuthenticated) return null;
  return <ConquestCelebrationInner />;
}