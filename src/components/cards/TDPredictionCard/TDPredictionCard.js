import React, { useState, useEffect } from 'react';
import './TDPredictionCard.css';
import { debugLog } from '../../../utils/debugConfig';

const TDPredictionCard = ({ playersWithTouchdownPrediction = [], isLoading, teams = {}, currentWeek, currentSeason }) => {
  const [displayedPlayers, setDisplayedPlayers] = useState([]);
  const [sortBy, setSortBy] = useState('tdProbability');
  const [showAll, setShowAll] = useState(false);

  // Process and sort players when data changes
  useEffect(() => {
    if (!playersWithTouchdownPrediction || playersWithTouchdownPrediction.length === 0) {
      setDisplayedPlayers([]);
      return;
    }

    let processed = [...playersWithTouchdownPrediction];

    // Sort based on selected criteria
    processed.sort((a, b) => {
      switch (sortBy) {
        case 'tdProbability':
          return (b.tdProbability || 0) - (a.tdProbability || 0);
        case 'fantasyScore':
          return (b.fantasyScore || 0) - (a.fantasyScore || 0);
        case 'name':
          return (a.playerName || a.name || '').localeCompare(b.playerName || b.name || '');
        case 'position':
          return (a.position || '').localeCompare(b.position || '');
        default:
          return (b.tdProbability || 0) - (a.tdProbability || 0);
      }
    });

    // Limit display unless showing all
    if (!showAll && processed.length > 10) {
      processed = processed.slice(0, 10);
    }

    setDisplayedPlayers(processed);
    debugLog(`TD Prediction Card: Displaying ${processed.length} players sorted by ${sortBy}`, 'cards');
  }, [playersWithTouchdownPrediction, sortBy, showAll]);

  const getTeamAbbr = (player) => {
    return player.team || player.Team || 'UNK';
  };

  const getPlayerName = (player) => {
    return player.playerName || player.name || 'Unknown Player';
  };

  const getTeamColor = (teamAbbr) => {
    const team = teams[teamAbbr];
    return team?.primaryColor || '#333333';
  };

  const getPositionColor = (position) => {
    const colors = {
      'QB': '#4CAF50',    // Green
      'RB': '#2196F3',    // Blue  
      'WR': '#FF9800',    // Orange
      'TE': '#9C27B0',    // Purple
      'K': '#795548',     // Brown
      'DEF': '#607D8B'    // Blue Grey
    };
    return colors[position] || '#666666';
  };

  const formatProbability = (prob) => {
    if (typeof prob !== 'number') return '0%';
    return `${prob.toFixed(1)}%`;
  };

  const formatFantasyScore = (score) => {
    if (typeof score !== 'number') return '0.0';
    return score.toFixed(1);
  };

  if (isLoading) {
    return (
      <div className="card td-prediction-card">
        <div className="glass-card-container">
          <div className="glass-header">
            <h3>🏈 TD Predictions</h3>
          </div>
          <div className="loading-spinner">
            <div className="spinner"></div>
            <p>Loading touchdown predictions...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card td-prediction-card">
      <div className="glass-card-container">
        <div className="glass-header">
          <h3>🏈 TD Predictions - Week {currentWeek}</h3>
          <div className="header-controls">
            <select 
              value={sortBy} 
              onChange={(e) => setSortBy(e.target.value)}
              className="sort-select"
            >
              <option value="tdProbability">TD Probability</option>
              <option value="fantasyScore">Fantasy Score</option>
              <option value="name">Player Name</option>
              <option value="position">Position</option>
            </select>
            {playersWithTouchdownPrediction.length > 10 && (
              <button 
                onClick={() => setShowAll(!showAll)}
                className="show-all-btn"
              >
                {showAll ? 'Show Top 10' : 'Show All'}
              </button>
            )}
          </div>
        </div>
        
        <div className="scrollable-container">
          {displayedPlayers.length === 0 ? (
            <div className="no-data">
              <p>No touchdown predictions available for Week {currentWeek}</p>
              <small>Check back after data processing</small>
            </div>
          ) : (
            <div className="predictions-list">
              {displayedPlayers.map((player, index) => {
                const teamAbbr = getTeamAbbr(player);
                const playerName = getPlayerName(player);
                const teamColor = getTeamColor(teamAbbr);
                const positionColor = getPositionColor(player.position);
                
                return (
                  <div key={`${playerName}-${teamAbbr}-${index}`} className="prediction-item">
                    <div className="player-info">
                      <div className="player-name">{playerName}</div>
                      <div className="player-details">
                        <span 
                          className="team-badge"
                          style={{ backgroundColor: teamColor }}
                        >
                          {teamAbbr}
                        </span>
                        <span 
                          className="position-badge"
                          style={{ backgroundColor: positionColor }}
                        >
                          {player.position || 'N/A'}
                        </span>
                      </div>
                    </div>
                    
                    <div className="prediction-stats">
                      <div className="stat-item">
                        <span className="stat-label">TD Prob</span>
                        <span className="stat-value primary">
                          {formatProbability(player.tdProbability)}
                        </span>
                      </div>
                      <div className="stat-item">
                        <span className="stat-label">Fantasy</span>
                        <span className="stat-value">
                          {formatFantasyScore(player.fantasyScore)}
                        </span>
                      </div>
                      {player.confidence && (
                        <div className="stat-item">
                          <span className="stat-label">Conf</span>
                          <span className="stat-value confidence">
                            {Math.round(player.confidence * 100)}%
                          </span>
                        </div>
                      )}
                    </div>
                    
                    {player.tdScore && (
                      <div className="td-score-bar">
                        <div 
                          className="score-fill"
                          style={{ 
                            width: `${Math.min(100, player.tdScore)}%`,
                            backgroundColor: player.tdScore > 75 ? '#4CAF50' : 
                                           player.tdScore > 50 ? '#FF9800' : '#f44336'
                          }}
                        ></div>
                        <span className="score-text">{Math.round(player.tdScore || 0)}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        
        <div className="card-footer">
          <div className="footer-stats">
            <span>Total Players: {playersWithTouchdownPrediction.length}</span>
            <span>Displaying: {displayedPlayers.length}</span>
          </div>
          <div className="update-time">
            Updated: Week {currentWeek}, {currentSeason}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TDPredictionCard;