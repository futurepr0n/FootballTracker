import React, { useState, useEffect } from 'react';
import { 
  BrowserRouter as Router,
  Routes,
  Route
} from 'react-router-dom';

// Import components
import Dashboard from './components/Dashboard';
import Navigation from './components/Navigation';
import Games from './components/Games';
import nflDataService from './services/nflDataService';
import './App.css';

// Season detection utility
const detectCurrentSeason = () => {
  const now = new Date();
  const month = now.getMonth(); // 0-11
  const day = now.getDate();
  
  // August - Preseason
  if (month === 7) { // August = month 7
    return { seasonType: 'preseason', week: getCurrentPreseasonWeek(now) };
  }
  // September - Could be preseason or regular season
  else if (month === 8 && day <= 3) { // Early September = late preseason (through Sept 3)
    return { seasonType: 'preseason', week: getCurrentPreseasonWeek(now) };
  }
  // September-January - Regular season
  else if ((month === 8 && day >= 4) || (month >= 9 && month <= 11) || (month === 0 && day <= 8)) {
    return { seasonType: 'regular', week: getCurrentRegularSeasonWeek(now) };
  }
  // January-February - Playoffs
  else if ((month === 0 && day > 8) || month === 1) {
    return { seasonType: 'playoffs', week: 1 };
  }
  // Off-season default to preseason week 1
  else {
    return { seasonType: 'preseason', week: 1 };
  }
};

const getCurrentPreseasonWeek = (date) => {
  const month = date.getMonth();
  const day = date.getDate();
  
  // Calculate week based on corrected NFL preseason schedule (3 weeks total)
  // Week 1: Aug 7-13, Week 2: Aug 14-20, Week 3: Aug 21-Sept 3
  if (month === 7) { // August
    if (day >= 7 && day <= 13) {
      return 1; // Aug 7-13 = Week 1
    } else if (day >= 14 && day <= 20) {
      return 2; // Aug 14-20 = Week 2  
    } else if (day >= 21) {
      return 3; // Aug 21+ = Week 3
    } else {
      return 1; // Before Aug 7, default to week 1
    }
  }
  else if (month === 8 && day <= 3) { // Early September (through Sept 3)
    return 3; // Sept 1-3 = Week 3
  }
  
  return 1; // Default to week 1
};

const getCurrentRegularSeasonWeek = (date) => {
  // This is a simplified calculation - would need actual NFL schedule data
  // for precise week calculation. Using September 4, 2025 as Week 1 start
  const seasonStart = new Date(2025, 8, 4); // Sep 4, 2025
  const diffTime = Math.abs(date - seasonStart);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const week = Math.max(1, Math.min(18, Math.ceil(diffDays / 7)));
  return week;
};

function App() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Auto-detect current season and week
  const initialSeasonData = detectCurrentSeason();
  const [currentSeasonType, setCurrentSeasonType] = useState(initialSeasonData.seasonType);
  const [currentWeek, setCurrentWeek] = useState(initialSeasonData.week);
  // eslint-disable-next-line no-unused-vars
  const [currentSeason, setCurrentSeason] = useState(new Date().getFullYear());

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setLoading(true);
        // Load NFL teams and basic data to verify system
        await nflDataService.loadNFLTeams();
        setLoading(false);
      } catch (err) {
        console.error('Error loading initial data:', err);
        setError('Failed to load NFL data. Please check data pipeline.');
        setLoading(false);
      }
    };
    
    loadInitialData();
  }, []);

  // Helper function to convert season type and week to absolute week number
  const getAbsoluteWeek = (seasonType, week) => {
    switch (seasonType) {
      case 'preseason':
        return week; // Weeks 1-3
      case 'regular':
        return 3 + week; // Weeks 4-21 (3 preseason + 18 regular)
      case 'playoffs':
        return 21 + week; // Weeks 22-25 (3 preseason + 18 regular + 4 playoff)
      default:
        return week;
    }
  };

  // Helper function to convert absolute week number back to season type and week
  const getSeasonFromAbsoluteWeek = (absoluteWeek) => {
    if (absoluteWeek < 1) return null; // Before season starts
    if (absoluteWeek <= 3) {
      return { seasonType: 'preseason', week: absoluteWeek };
    } else if (absoluteWeek <= 21) {
      return { seasonType: 'regular', week: absoluteWeek - 3 };
    } else if (absoluteWeek <= 25) {
      return { seasonType: 'playoffs', week: absoluteWeek - 21 };
    } else {
      return null; // After season ends
    }
  };

  const handleWeekChange = (direction) => {
    // Convert current season/week to absolute week number
    let absoluteWeek = getAbsoluteWeek(currentSeasonType, currentWeek);
    
    // Move forward or backward
    if (direction === 'next') {
      absoluteWeek += 1;
    } else if (direction === 'prev') {
      absoluteWeek -= 1;
    }
    
    // Convert back to season type and week
    const seasonData = getSeasonFromAbsoluteWeek(absoluteWeek);
    if (seasonData) {
      setCurrentSeasonType(seasonData.seasonType);
      setCurrentWeek(seasonData.week);
    }
  };
  
  const getSeasonDisplayText = () => {
    switch (currentSeasonType) {
      case 'preseason':
        return `Preseason Week ${currentWeek} - ${currentSeason} NFL`;
      case 'regular':
        return `Week ${currentWeek} - ${currentSeason} NFL Season`;
      case 'playoffs':
        return `${getPlayoffWeekName(currentWeek)} - ${currentSeason} NFL Playoffs`;
      default:
        return `Week ${currentWeek} - ${currentSeason} NFL Season`;
    }
  };
  
  const getPlayoffWeekName = (week) => {
    const playoffNames = {
      1: 'Wild Card',
      2: 'Divisional',
      3: 'Conference Championship',
      4: 'Super Bowl'
    };
    return playoffNames[week] || `Playoff Week ${week}`;
  };
  
  // Check if we're at the beginning or end of the entire season
  const isAtSeasonStart = () => {
    return getAbsoluteWeek(currentSeasonType, currentWeek) <= 1;
  };

  const isAtSeasonEnd = () => {
    return getAbsoluteWeek(currentSeasonType, currentWeek) >= 25; // Total weeks: 3 preseason + 18 regular + 4 playoffs
  };


  if (loading) return <div className="loading">Loading NFL Football Tracker...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <Router>
      <div className="app">
        <header className="app-header">
          <div className="header-top-row">
            <div className="logo-section">
              <a href="https://capping.pro" target="_blank" rel="noopener noreferrer" aria-label="Visit Capping.Pro">
                <img src="/data/logos/capping_pro_logo_w.svg" alt="Capping.Pro Logo" className="main-logo" />
              </a>
              <h1>Capping.Pro</h1>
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
          
          <div className="date-selector">
            <div className="week-navigation">
              <button 
                onClick={() => handleWeekChange('prev')}
                disabled={isAtSeasonStart()}
                className="week-nav-btn"
              >
                ← Previous Week
              </button>
              
              <span className="current-date">
                🏈 {getSeasonDisplayText()}
              </span>
              
              <button 
                onClick={() => handleWeekChange('next')}
                disabled={isAtSeasonEnd()}
                className="week-nav-btn"
              >
                Next Week →
              </button>
            </div>
          </div>
        </header>
        
        <main className="app-content">
          <Routes>
            <Route path="/" element={<Dashboard 
              currentWeek={currentWeek}
              currentSeason={currentSeason}
              currentSeasonType={currentSeasonType}
            />} />
            
            {/* Placeholder routes for future implementation */}
            <Route path="/players" element={<div className="coming-soon">Player Analysis - Coming Soon</div>} />
            <Route path="/teams" element={<div className="coming-soon">Team Analysis - Coming Soon</div>} />
            <Route path="/games" element={<Games 
              currentWeek={currentWeek}
              currentSeason={currentSeason}
              currentSeasonType={currentSeasonType}
            />} />
            <Route path="/capsheet" element={<div className="coming-soon">CapSheet - Coming Soon</div>} />
            <Route path="/matchup-analyzer" element={<div className="coming-soon">Matchup Analyzer - Coming Soon</div>} />
            <Route path="/td-matchups" element={<div className="coming-soon">TD Matchups - Coming Soon</div>} />
            <Route path="/daily-analysis" element={<div className="coming-soon">Daily Analysis - Coming Soon</div>} />
          </Routes>
        </main>
        
        <footer className="app-footer">
          <p>© 2025 Capping.Pro - NFL Football Tracker Dashboard - Data updated weekly - Absolutely and totally unaffiliated with NFL and or any Team or Organization.</p>
        </footer>
      </div>
    </Router>
  );
}

export default App;