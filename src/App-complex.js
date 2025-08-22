import React, { useState, useEffect } from 'react';
import { 
  BrowserRouter as Router,
  Routes,
  Route
} from 'react-router-dom';

// Import debug control for immediate availability in console
import './utils/debugControl';
import PlayerStats from './components/PlayerStats';
import EnhancedPlayerAnalysis from './components/EnhancedPlayerAnalysis';
import TeamStats from './components/TeamStats';
import GameResults from './components/GameResults';
import Dashboard from './components/Dashboard';
import CapSheet from './components/CapSheet';
import MatchupAnalyzer from './components/MatchupAnalyzer';
import Navigation from './components/Navigation';
import { TeamFilterProvider } from './components/TeamFilterContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { PlayerScratchpadProvider } from './contexts/PlayerScratchpadContext';
import ScratchpadWidget from './components/ScratchpadWidget/ScratchpadWidget';
import { 
  fetchPlayerData, 
  fetchTeamData, 
  fetchGameData,
  formatDateString
} from './services/dataService';

import PinheadsPlayhouse from './components/PinheadsPlayhouse/PinheadsPlayhouse';
import TDMatchupHub from './components/TDMatchupHub/TDMatchupHub';
import DailyWeakspotAnalysis from './components/DailyWeakspotAnalysis/DailyWeakspotAnalysis';

import './styles/theme-variables.css'; // Import theme variables FIRST
import './styles/theme-override.css'; // Global theme override for consistent cross-browser styling
import './App.css';
import './styles/classic-mode.css';

function App() {
  const [playerData, setPlayerData] = useState([]);
  const [teamData, setTeamData] = useState({});
  const [gameData, setGameData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentWeek, setCurrentWeek] = useState(1);
  const [currentSeason, setCurrentSeason] = useState(new Date().getFullYear());

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        
        // Format date as YYYY-MM-DD for current date
        const dateStr = formatDateString(new Date());
        
        // Load player data for the selected week/season
        const players = await fetchPlayerData(dateStr, currentWeek, currentSeason);
        setPlayerData(players);
        
        // Load team data
        const teams = await fetchTeamData();
        setTeamData(teams);
        
        // Load game data for the selected week/season
        const games = await fetchGameData(dateStr, currentWeek, currentSeason);
        setGameData(games);
        
        setLoading(false);
      } catch (err) {
        console.error('Error loading data:', err);
        setError('Failed to load data. Please try again.');
        setLoading(false);
      }
    };
    
    loadData();
  }, [currentWeek, currentSeason]);

  const handleWeekChange = (newWeek) => {
    setCurrentWeek(newWeek);
  };

  const handleSeasonChange = (newSeason) => {
    setCurrentSeason(newSeason);
  };

  if (loading) return <div className="loading">Loading NFL statistics...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <ThemeProvider>
      <Router>
        <div className="app">
          <header className="app-header">
            <div className="header-top-row">
              <div className="logo-section">
                <a href="https://capping.pro" target="_blank" rel="noopener noreferrer" aria-label="Visit Capping.Pro">
                  <img src="/data/logos/capping_pro_logo_w.svg" alt="Capping.Pro Logo" className="main-logo" />
                </a>
                <h1>Capping.Pro - NFL</h1>
              </div>
              <div className="header-controls">
                <div className="social-icons">
                  <a href="https://x.com/capping_pro" target="_blank" rel="noopener noreferrer" aria-label="Capping.Pro on X">
                    <img src="/data/logos/x_logo_icon.svg" alt="X (formerly Twitter) Logo" />
                  </a>
                  <a href="https://discord.gg/YYSWGcWnZm" target="_blank" rel="noopener noreferrer" aria-label="Capping.Pro Discord Server">
                    <img src="/data/logos/discord_icon.svg" alt="Discord Logo" />
                  </a>
                </div>
              </div>
            </div>
          <Navigation />
          
          <div className="week-selector">
            <button 
              onClick={() => {
                const newWeek = Math.max(1, currentWeek - 1);
                handleWeekChange(newWeek);
              }}
              disabled={currentWeek <= 1}
            >
              Previous Week
            </button>
            
            <span className="current-week">
              Week {currentWeek} - {currentSeason} Season
            </span>
            
            <button 
              onClick={() => {
                const newWeek = Math.min(22, currentWeek + 1);
                handleWeekChange(newWeek);
              }}
              disabled={currentWeek >= 22}
            >
              Next Week
            </button>
          </div>
        </header>
        
        <main className="app-content">
          {/* Wrap routes with PlayerScratchpadProvider and TeamFilterProvider to enable filtering */}
          <PlayerScratchpadProvider>
            <TeamFilterProvider teamData={teamData} gameData={gameData}>
            <Routes>
              <Route path="/" element={<Dashboard 
                playerData={playerData} 
                teamData={teamData} 
                gameData={gameData} 
                currentWeek={currentWeek}
                currentSeason={currentSeason}
              />} />
              
              <Route path="/players" element={<EnhancedPlayerAnalysis 
                currentWeek={currentWeek}
                currentSeason={currentSeason}
              />} />
              
              <Route path="/player-stats" element={<PlayerStats 
                playerData={playerData} 
                currentWeek={currentWeek}
                currentSeason={currentSeason}
              />} />
              
              <Route path="/teams" element={<TeamStats 
                teamData={teamData} 
                gameData={gameData} 
                playerData={playerData} 
                currentWeek={currentWeek}
                currentSeason={currentSeason}
              />} />
              
              <Route path="/games" element={<GameResults 
                gameData={gameData} 
                teamData={teamData} 
                currentWeek={currentWeek}
                currentSeason={currentSeason}
              />} />
              
              <Route path="/capsheet" element={<CapSheet 
                playerData={playerData} 
                gameData={gameData} 
                currentWeek={currentWeek}
                currentSeason={currentSeason}
              />} />
              
              <Route path="/matchup-analyzer" element={<MatchupAnalyzer 
                playerData={playerData} 
                gameData={gameData} 
                teamData={teamData}
                currentWeek={currentWeek}
                currentSeason={currentSeason}
              />} />

              <Route path="/pinheads-playhouse" element={<PinheadsPlayhouse 
                  playerData={playerData} 
                  teamData={teamData} 
                  gameData={gameData} 
                  currentWeek={currentWeek}
                  currentSeason={currentSeason}
                />} />

              <Route path="/td-matchups" element={<TDMatchupHub 
                  playerData={playerData} 
                  teamData={teamData} 
                  gameData={gameData} 
                  currentWeek={currentWeek}
                  currentSeason={currentSeason}
                />} />

              <Route path="/daily-weakspot-analysis" element={<DailyWeakspotAnalysis 
                  playerData={playerData} 
                  teamData={teamData} 
                  gameData={gameData} 
                  currentWeek={currentWeek}
                  currentSeason={currentSeason}
                />} />

            </Routes>
            
            {/* Scratchpad Widget - Available on all pages */}
            <ScratchpadWidget />
          </TeamFilterProvider>
          </PlayerScratchpadProvider>
        </main>
        
        <footer className="app-footer">
          <p>© 2025 Capping.Pro - NFL Stat Tracker Dashboard - Data updated weekly - Absolutely and totally unaffiliated with NFL and or any Team or Organization.</p>
        </footer>
      </div>
    </Router>
    </ThemeProvider>
  );
}

export default App;