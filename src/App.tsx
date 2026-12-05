import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAppStore } from './store/appStore';
import { HomeScreen } from './screens/HomeScreen';
import { PlayersScreen } from './screens/PlayersScreen';
import { PlayerDetailScreen } from './screens/PlayerDetailScreen';
import { NewGameScreen } from './screens/NewGameScreen';
import { ActiveGameScreen } from './screens/ActiveGameScreen';
import { EndGameScreen } from './screens/EndGameScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { CompetitionScreen } from './screens/CompetitionScreen';
import { DoublesSetupScreen } from './screens/DoublesSetupScreen';
import { DoublesGameScreen } from './screens/DoublesGameScreen';
import { DoublesEndScreen } from './screens/DoublesEndScreen';
import { TrainingScreen } from './screens/training/TrainingScreen';
import { DailyTrainingScreen } from './screens/training/DailyTrainingScreen';
import { DrillRouter } from './screens/training/DrillRouter';
export default function App() {
  const loadAll = useAppStore(s => s.loadAll);

  useEffect(() => { loadAll() }, [loadAll]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeScreen />} />
        <Route path="/spelers" element={<PlayersScreen />} />
        <Route path="/speler/:id" element={<PlayerDetailScreen />} />
        <Route path="/nieuw-spel" element={<NewGameScreen />} />
        <Route path="/spel" element={<ActiveGameScreen />} />
        <Route path="/einde" element={<EndGameScreen />} />
        <Route path="/geschiedenis" element={<HistoryScreen />} />
        <Route path="/competitie" element={<CompetitionScreen />} />
        <Route path="/dubbels" element={<DoublesSetupScreen />} />
        <Route path="/dubbels/spel" element={<DoublesGameScreen />} />
        <Route path="/dubbels/einde" element={<DoublesEndScreen />} />
        <Route path="/training" element={<TrainingScreen />} />
        <Route path="/training/dagelijks" element={<DailyTrainingScreen />} />
        <Route path="/training/drill/:drillId" element={<DrillRouter />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
