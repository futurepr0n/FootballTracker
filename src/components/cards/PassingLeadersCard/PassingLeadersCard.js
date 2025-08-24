import React, { useState, useEffect } from 'react';
import './PassingLeadersCard.css';
import nflDataService from '../../../services/nflDataService';

const PassingLeadersCard = ({ selectedTeam, includeMatchup }) => {
  const [passingLeaders, setPassingLeaders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadPassingData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Use API endpoint for passing leaders
        const data = await nflDataService.loadPassingLeaders();
        let leaders = data.leaders || [];
        
        // Filter by selected team if specified (simplified like BaseballTracker)
        if (selectedTeam && selectedTeam !== 'ALL') {
          leaders = leaders.filter(player => player.team === selectedTeam);
        }

        // Sort by total yards (descending)
        leaders.sort((a, b) => b.yards - a.yards);

        setPassingLeaders(leaders.slice(0, 12)); // Show top 12 leaders
      } catch (err) {
        console.error('Error loading passing data:', err);
        setError(err.message);
        setPassingLeaders([]);
      } finally {
        setLoading(false);
      }
    };

    loadPassingData();
  }, [selectedTeam, includeMatchup]);

  const formatCompletionRate = (completions, attempts) => {
    if (!attempts || attempts === 0) return '0.0%';
    return ((completions / attempts) * 100).toFixed(1) + '%';
  };

  const formatRating = (rating) => {
    return rating ? rating.toFixed(1) : '0.0';
  };

  if (loading) {
    return (
      <div className="card passing-leaders-card">
        <div className="card-header">
          <h3>🎯 Passing Yard Leaders</h3>
        </div>
        <div className="card-content">
          <div className="loading-spinner">Loading passing leaders...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card passing-leaders-card">
        <div className="card-header">
          <h3>🎯 Passing Yard Leaders</h3>
        </div>
        <div className="card-content">
          <div className="error-message">
            <span className="error-icon">⚠️</span>
            <span>Error loading passing data: {error}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card passing-leaders-card">
      <div className="card-header">
        <h3>🎯 Passing Yard Leaders</h3>
        <div className="data-count">
          {passingLeaders.length} {passingLeaders.length === 1 ? 'player' : 'players'}
        </div>
      </div>
      
      <div className="card-content">
        {passingLeaders.length === 0 ? (
          <div className="no-data-message">
            <div className="no-data-icon">🎯</div>
            <div className="no-data-text">
              {selectedTeam && selectedTeam !== 'ALL' 
                ? `No passing leaders found for ${selectedTeam}`
                : 'No passing leaders available'
              }
            </div>
            <div className="no-data-subtitle">
              Passing stats will appear after more preseason games are processed
            </div>
          </div>
        ) : (
          <>
            <div className="leaders-table-header">
              <div className="rank-header">#</div>
              <div className="player-header">Player</div>
              <div className="team-header">Team</div>
              <div className="stats-header">
                <div className="stat-column">Yards</div>
                <div className="stat-column">C/A</div>
                <div className="stat-column">TD</div>
                <div className="stat-column">INT</div>
                <div className="stat-column">Rate</div>
              </div>
            </div>
            
            <div className="leaders-list">
              {passingLeaders.map((player, index) => (
                <div key={`${player.name}-${player.team}`} className="leader-item">
                  <div className="player-rank">
                    <span className="rank-number">{index + 1}</span>
                  </div>
                  
                  <div className="player-info">
                    <div className="player-name">{player.name}</div>
                    <div className="player-games">
                      {player.games?.length || 0} {(player.games?.length || 0) === 1 ? 'game' : 'games'}
                    </div>
                  </div>
                  
                  <div className="player-team">
                    <span className="team-abbreviation">{player.team}</span>
                  </div>
                  
                  <div className="player-stats">
                    <div className="stat-item yards-stat">
                      <span className="stat-value primary-stat">{player.yards}</span>
                      <span className="stat-label">YDS</span>
                    </div>
                    
                    <div className="stat-item completion-stat">
                      <span className="stat-value">{player.completions}/{player.attempts}</span>
                      <span className="stat-label">{formatCompletionRate(player.completions, player.attempts)}</span>
                    </div>
                    
                    <div className="stat-item touchdowns-stat">
                      <span className="stat-value">{player.tds}</span>
                      <span className="stat-label">TD</span>
                    </div>
                    
                    <div className="stat-item interceptions-stat">
                      <span className="stat-value">{player.interceptions}</span>
                      <span className="stat-label">INT</span>
                    </div>
                    
                    <div className="stat-item rating-stat">
                      <span className="stat-value">{formatRating(player.rating)}</span>
                      <span className="stat-label">QBR</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="card-footer">
        <div className="data-source">
          <span>🏈 Preseason Stats</span>
          {selectedTeam && selectedTeam !== 'ALL' && (
            <span className="filter-indicator">
              • {selectedTeam} {includeMatchup ? '& Matchup' : 'Only'}
            </span>
          )}
        </div>
        <div className="stats-note">
          <span>QB Rating based on NFL formula</span>
        </div>
      </div>
    </div>
  );
};

export default PassingLeadersCard;