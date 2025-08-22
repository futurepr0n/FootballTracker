import React, { useState, useEffect } from 'react';
import './ReceivingLeadersCard.css';

const ReceivingLeadersCard = ({ selectedTeam }) => {
  const [receivingLeaders, setReceivingLeaders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadReceivingData = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch('/data/preseason/aggregated/dashboard_summary.json');
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        let leaders = data.receiving_leaders || [];
        
        // Filter by selected team if specified
        if (selectedTeam && selectedTeam !== 'ALL') {
          leaders = leaders.filter(player => player.team === selectedTeam);
        }

        // Sort by total yards (descending)
        leaders.sort((a, b) => b.yards - a.yards);

        setReceivingLeaders(leaders.slice(0, 12)); // Show top 12 leaders
      } catch (err) {
        console.error('Error loading receiving data:', err);
        setError(err.message);
        setReceivingLeaders([]);
      } finally {
        setLoading(false);
      }
    };

    loadReceivingData();
  }, [selectedTeam]);

  const formatAverage = (avg) => {
    return avg ? avg.toFixed(1) : '0.0';
  };

  if (loading) {
    return (
      <div className="card receiving-leaders-card">
        <div className="card-header">
          <h3>🙌 Receiving Yard Leaders</h3>
        </div>
        <div className="card-content">
          <div className="loading-spinner">Loading receiving leaders...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card receiving-leaders-card">
        <div className="card-header">
          <h3>🙌 Receiving Yard Leaders</h3>
        </div>
        <div className="card-content">
          <div className="error-message">
            <span className="error-icon">⚠️</span>
            <span>Error loading receiving data: {error}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card receiving-leaders-card">
      <div className="card-header">
        <h3>🙌 Receiving Yard Leaders</h3>
        <div className="data-count">
          {receivingLeaders.length} {receivingLeaders.length === 1 ? 'player' : 'players'}
        </div>
      </div>
      
      <div className="card-content">
        {receivingLeaders.length === 0 ? (
          <div className="no-data-message">
            <div className="no-data-icon">🙌</div>
            <div className="no-data-text">
              {selectedTeam && selectedTeam !== 'ALL' 
                ? `No receiving leaders found for ${selectedTeam}`
                : 'No receiving leaders available'
              }
            </div>
            <div className="no-data-subtitle">
              Receiving stats will appear after more preseason games are processed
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
                <div className="stat-column">Rec</div>
                <div className="stat-column">Avg</div>
                <div className="stat-column">TD</div>
              </div>
            </div>
            
            <div className="leaders-list">
              {receivingLeaders.map((player, index) => (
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
                    
                    <div className="stat-item receptions-stat">
                      <span className="stat-value">{player.receptions}</span>
                      <span className="stat-label">REC</span>
                    </div>
                    
                    <div className="stat-item average-stat">
                      <span className="stat-value">{formatAverage(player.avg)}</span>
                      <span className="stat-label">AVG</span>
                    </div>
                    
                    <div className="stat-item touchdowns-stat">
                      <span className="stat-value">{player.tds}</span>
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
            <span className="filter-indicator">• {selectedTeam} Only</span>
          )}
        </div>
        <div className="stats-note">
          <span>Yards per reception average</span>
        </div>
      </div>
    </div>
  );
};

export default ReceivingLeadersCard;