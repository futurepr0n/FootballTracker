import React, { useState, useEffect } from 'react';
import './MostRecentTouchdownsCard.css';

const MostRecentTouchdownsCard = ({ selectedTeam }) => {
  const [touchdowns, setTouchdowns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadTouchdownData = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch('/data/preseason/aggregated/touchdown_leaders.json');
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        
        // Filter by selected team if specified
        let filteredTouchdowns = data;
        if (selectedTeam && selectedTeam !== 'ALL') {
          filteredTouchdowns = data.filter(td => 
            td.team === selectedTeam || (td.opponent && td.opponent === selectedTeam)
          );
        }

        setTouchdowns(filteredTouchdowns.slice(0, 8)); // Show top 8 most recent
      } catch (err) {
        console.error('Error loading touchdown data:', err);
        setError(err.message);
        setTouchdowns([]);
      } finally {
        setLoading(false);
      }
    };

    loadTouchdownData();
  }, [selectedTeam]);

  if (loading) {
    return (
      <div className="card most-recent-touchdowns-card">
        <div className="card-header">
          <h3>🏈 Most Recent Touchdowns</h3>
        </div>
        <div className="card-content">
          <div className="loading-spinner">Loading touchdowns...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card most-recent-touchdowns-card">
        <div className="card-header">
          <h3>🏈 Most Recent Touchdowns</h3>
        </div>
        <div className="card-content">
          <div className="error-message">
            <span className="error-icon">⚠️</span>
            <span>Error loading touchdown data: {error}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card most-recent-touchdowns-card">
      <div className="card-header">
        <h3>🏈 Most Recent Touchdowns</h3>
        <div className="data-count">
          {touchdowns.length} {touchdowns.length === 1 ? 'touchdown' : 'touchdowns'}
        </div>
      </div>
      
      <div className="card-content">
        {touchdowns.length === 0 ? (
          <div className="no-data-message">
            <div className="no-data-icon">📊</div>
            <div className="no-data-text">
              {selectedTeam && selectedTeam !== 'ALL' 
                ? `No recent touchdowns found for ${selectedTeam}`
                : 'No recent touchdowns available'
              }
            </div>
            <div className="no-data-subtitle">
              Check back after more preseason games are processed
            </div>
          </div>
        ) : (
          <div className="touchdowns-list">
            {touchdowns.map((td, index) => (
              <div key={`${td.game_id || 'unknown'}-${index}`} className="touchdown-item">
                <div className="touchdown-main-info">
                  <div className="player-info">
                    <span className="player-name">{td.player || 'Unknown Player'}</span>
                    <span className="td-type-badge">{td.type || 'rushing'}</span>
                  </div>
                  <div className="game-date">
                    {new Date(td.date).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </div>
                </div>
                
                <div className="touchdown-details">
                  <div className="team-info">
                    {td.team && td.team !== 'TBD' ? (
                      <>
                        <span className="team-name scoring-team">{td.team}</span>
                        {td.opponent && td.opponent !== 'TBD' && (
                          <>
                            <span className="vs-separator">vs</span>
                            <span className="team-name opponent-team">{td.opponent}</span>
                          </>
                        )}
                      </>
                    ) : (
                      <span className="team-placeholder">Team matchup processing...</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card-footer">
        <div className="data-source">
          <span>📈 Preseason Data</span>
          {selectedTeam && selectedTeam !== 'ALL' && (
            <span className="filter-indicator">• Filtered by {selectedTeam}</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default MostRecentTouchdownsCard;