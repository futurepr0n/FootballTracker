import React, { useState, useEffect } from 'react';
import './DefensiveLeadersCard.css';
import { debugLog } from '../../../utils/debugConfig';

const DefensiveLeadersCard = ({ defenders = [], isLoading, timePeriodText, teams = {} }) => {
  const [displayedDefenders, setDisplayedDefenders] = useState([]);
  const [sortBy, setSortBy] = useState('totalTackles');
  const [showAll, setShowAll] = useState(false);

  // Process and sort defenders when data changes
  useEffect(() => {
    if (!defenders || defenders.length === 0) {
      setDisplayedDefenders([]);
      return;
    }

    let processed = [...defenders];

    // Sort based on selected criteria
    processed.sort((a, b) => {
      switch (sortBy) {
        case 'totalTackles':
          return (b.totalTackles || b.tackles || 0) - (a.totalTackles || a.tackles || 0);
        case 'soloTackles':
          return (b.soloTackles || 0) - (a.soloTackles || 0);
        case 'assistTackles':
          return (b.assistTackles || 0) - (a.assistTackles || 0);
        case 'sacks':
          return (b.sacks || 0) - (a.sacks || 0);
        case 'interceptions':
          return (b.interceptions || b.ints || 0) - (a.interceptions || a.ints || 0);
        case 'passDeflections':
          return (b.passDeflections || b.passesDefended || 0) - (a.passDeflections || a.passesDefended || 0);
        case 'forcedFumbles':
          return (b.forcedFumbles || 0) - (a.forcedFumbles || 0);
        case 'fumbleRecoveries':
          return (b.fumbleRecoveries || 0) - (a.fumbleRecoveries || 0);
        case 'defensiveTDs':
          return (b.defensiveTDs || 0) - (a.defensiveTDs || 0);
        case 'name':
          return (a.playerName || a.name || '').localeCompare(b.playerName || b.name || '');
        default:
          return (b.totalTackles || b.tackles || 0) - (a.totalTackles || a.tackles || 0);
      }
    });

    // Limit display unless showing all
    if (!showAll && processed.length > 10) {
      processed = processed.slice(0, 10);
    }

    setDisplayedDefenders(processed);
    debugLog(`Defensive Leaders Card: Displaying ${processed.length} defenders sorted by ${sortBy}`, 'cards');
  }, [defenders, sortBy, showAll]);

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
      'LB': '#795548',    // Brown
      'CB': '#607D8B',    // Blue Grey
      'S': '#424242',     // Dark Grey
      'FS': '#424242',    // Dark Grey
      'SS': '#424242',    // Dark Grey
      'DE': '#8BC34A',    // Light Green
      'DT': '#4CAF50',    // Green
      'NT': '#388E3C',    // Dark Green
      'OLB': '#6D4C41',   // Brown variant
      'ILB': '#5D4037',   // Dark Brown
      'MLB': '#4E342E'    // Darker Brown
    };
    return colors[position] || '#607D8B';
  };

  const formatStat = (stat) => {
    if (typeof stat !== 'number') return '0';
    return stat.toString();
  };

  const formatDecimal = (stat) => {
    if (typeof stat !== 'number') return '0.0';
    return stat.toFixed(1);
  };

  if (isLoading) {
    return (
      <div className="card defensive-leaders-card">
        <div className="glass-card-container">
          <div className="glass-header">
            <h3>🛡️ Defensive Leaders</h3>
          </div>
          <div className="loading-spinner">
            <div className="spinner"></div>
            <p>Loading defensive statistics...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card defensive-leaders-card">
      <div className="glass-card-container">
        <div className="glass-header">
          <h3>🛡️ Defensive Leaders - {timePeriodText}</h3>
          <div className="header-controls">
            <select 
              value={sortBy} 
              onChange={(e) => setSortBy(e.target.value)}
              className="sort-select"
            >
              <option value="totalTackles">Total Tackles</option>
              <option value="soloTackles">Solo Tackles</option>
              <option value="assistTackles">Assist Tackles</option>
              <option value="sacks">Sacks</option>
              <option value="interceptions">Interceptions</option>
              <option value="passDeflections">Pass Def</option>
              <option value="forcedFumbles">Forced Fumbles</option>
              <option value="fumbleRecoveries">Fumble Rec</option>
              <option value="defensiveTDs">Defensive TDs</option>
              <option value="name">Player Name</option>
            </select>
            {defenders.length > 10 && (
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
          {displayedDefenders.length === 0 ? (
            <div className="no-data">
              <p>No defensive statistics available for {timePeriodText}</p>
              <small>Check back after data processing</small>
            </div>
          ) : (
            <div className="leaders-list">
              {displayedDefenders.map((player, index) => {
                const teamAbbr = getTeamAbbr(player);
                const playerName = getPlayerName(player);
                const teamColor = getTeamColor(teamAbbr);
                const positionColor = getPositionColor(player.position);
                
                return (
                  <div key={`${playerName}-${teamAbbr}-${index}`} className="leader-item">
                    <div className="rank-badge">#{index + 1}</div>
                    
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
                          {player.position || 'DEF'}
                        </span>
                      </div>
                    </div>
                    
                    <div className="stats-grid">
                      <div className="stat-item primary">
                        <span className="stat-label">Tackles</span>
                        <span className="stat-value">
                          {formatStat(player.totalTackles || player.tackles)}
                        </span>
                      </div>
                      <div className="stat-item">
                        <span className="stat-label">Solo</span>
                        <span className="stat-value">
                          {formatStat(player.soloTackles)}
                        </span>
                      </div>
                      <div className="stat-item">
                        <span className="stat-label">Sacks</span>
                        <span className="stat-value">
                          {formatDecimal(player.sacks)}
                        </span>
                      </div>
                      <div className="stat-item">
                        <span className="stat-label">INTs</span>
                        <span className="stat-value">
                          {formatStat(player.interceptions || player.ints)}
                        </span>
                      </div>
                      <div className="stat-item">
                        <span className="stat-label">PD</span>
                        <span className="stat-value">
                          {formatStat(player.passDeflections || player.passesDefended)}
                        </span>
                      </div>
                      {(player.forcedFumbles || player.fumbleRecoveries) && (
                        <div className="stat-item">
                          <span className="stat-label">FF/FR</span>
                          <span className="stat-value confidence">
                            {formatStat(player.forcedFumbles)}/{formatStat(player.fumbleRecoveries)}
                          </span>
                        </div>
                      )}
                    </div>
                    
                    {/* Performance indicator bar */}
                    <div className="performance-bar">
                      <div 
                        className="performance-fill"
                        style={{ 
                          width: `${Math.min(100, (player.totalTackles || player.tackles || 0) / 2)}%`,
                          backgroundColor: (player.totalTackles || player.tackles || 0) > 120 ? '#4CAF50' : 
                                         (player.totalTackles || player.tackles || 0) > 80 ? '#FF9800' : '#607D8B'
                        }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        
        <div className="card-footer">
          <div className="footer-stats">
            <span>Total Defenders: {defenders.length}</span>
            <span>Displaying: {displayedDefenders.length}</span>
          </div>
          <div className="gambling-note">
            <small>💰 Defensive props: Tackles, Sacks, INTs, TDs</small>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DefensiveLeadersCard;