import React, { useState, useEffect } from 'react';
import './RushingLeadersCard.css';
import nflDataService from '../../../services/nflDataService';

const RushingLeadersCard = ({ selectedTeam, includeMatchup }) => {
  const [rushingLeaders, setRushingLeaders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadRushingData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Use API endpoint for rushing leaders
        const data = await nflDataService.loadRushingLeaders();
        let leaders = data.leaders || [];
        
        // Filter out likely non-rushing players (punters, kickers) based on high per-attempt averages
        // Real running backs typically average 3-6 yards per carry, not 40+ like punters
        leaders = leaders.filter(player => {
          const carries = player.carries || player.attempts || 0;
          const yards = player.yards || 0;
          const avg = carries > 0 ? yards / carries : 0;
          
          return avg < 20 && // Filter out punters with extremely high averages
                 carries >= 1 && // Any rushing attempt (preseason has limited touches)
                 yards >= 1; // Any positive production
        });
        
        // Filter by selected team if specified (simplified like BaseballTracker)
        if (selectedTeam && selectedTeam !== 'ALL') {
          leaders = leaders.filter(player => player.team === selectedTeam);
        }

        // Sort by total yards (descending)
        leaders.sort((a, b) => b.yards - a.yards);

        setRushingLeaders(leaders.slice(0, 12)); // Show top 12 leaders
      } catch (err) {
        console.error('Error loading rushing data:', err);
        setError(err.message);
        setRushingLeaders([]);
      } finally {
        setLoading(false);
      }
    };

    loadRushingData();
  }, [selectedTeam, includeMatchup]);

  const formatAverage = (avg) => {
    return avg ? avg.toFixed(1) : '0.0';
  };

  if (loading) {
    return (
      <div className="card rushing-leaders-card">
        <div className="card-header">
          <h3>🏃 Rushing Yard Leaders</h3>
        </div>
        <div className="card-content">
          <div className="loading-spinner">Loading rushing leaders...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card rushing-leaders-card">
        <div className="card-header">
          <h3>🏃 Rushing Yard Leaders</h3>
        </div>
        <div className="card-content">
          <div className="error-message">
            <span className="error-icon">⚠️</span>
            <span>Error loading rushing data: {error}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card rushing-leaders-card">
      <div className="card-header">
        <h3>🏃 Rushing Yard Leaders</h3>
        <div className="data-count">
          {rushingLeaders.length} {rushingLeaders.length === 1 ? 'player' : 'players'}
        </div>
      </div>
      
      <div className="card-content">
        {rushingLeaders.length === 0 ? (
          <div className="no-data-message">
            <div className="no-data-icon">🏃</div>
            <div className="no-data-text">
              {selectedTeam && selectedTeam !== 'ALL' 
                ? `No rushing leaders found for ${selectedTeam}`
                : 'No rushing leaders available'
              }
            </div>
            <div className="no-data-subtitle">
              Rushing stats will appear after more preseason games are processed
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
                <div className="stat-column">Att</div>
                <div className="stat-column">Avg</div>
                <div className="stat-column">TD</div>
              </div>
            </div>
            
            <div className="leaders-list">
              {rushingLeaders.map((player, index) => (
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
                    
                    <div className="stat-item attempts-stat">
                      <span className="stat-value">{player.carries || player.attempts || 0}</span>
                      <span className="stat-label">ATT</span>
                    </div>
                    
                    <div className="stat-item average-stat">
                      <span className="stat-value">{formatAverage(
                        (player.carries || player.attempts) > 0 ? 
                        player.yards / (player.carries || player.attempts) : 0
                      )}</span>
                      <span className="stat-label">AVG</span>
                    </div>
                    
                    <div className="stat-item touchdowns-stat">
                      <span className="stat-value">{player.touchdowns || player.tds || 0}</span>
                      <span className="stat-label">TD</span>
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
          <span>Minimum 1 attempt, 1+ yards</span>
        </div>
      </div>
    </div>
  );
};

export default RushingLeadersCard;