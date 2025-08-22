import React, { useState, useEffect } from 'react';
import './MostRecentInterceptionsCard.css';

const MostRecentInterceptionsCard = ({ selectedTeam }) => {
  const [interceptions, setInterceptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadInterceptionData = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch('/data/preseason/aggregated/interception_data.json');
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        
        // Filter by selected team if specified
        let filteredInterceptions = data;
        if (selectedTeam && selectedTeam !== 'ALL') {
          filteredInterceptions = data.filter(int => 
            int.team === selectedTeam || 
            (int.opponent && int.opponent === selectedTeam) || 
            (int.intercepting_team && int.intercepting_team === selectedTeam)
          );
        }

        setInterceptions(filteredInterceptions.slice(0, 8)); // Show top 8 most recent
      } catch (err) {
        console.error('Error loading interception data:', err);
        setError(err.message);
        setInterceptions([]);
      } finally {
        setLoading(false);
      }
    };

    loadInterceptionData();
  }, [selectedTeam]);

  if (loading) {
    return (
      <div className="card most-recent-interceptions-card">
        <div className="card-header">
          <h3>🛡️ Most Recent Interceptions</h3>
        </div>
        <div className="card-content">
          <div className="loading-spinner">Loading interceptions...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card most-recent-interceptions-card">
        <div className="card-header">
          <h3>🛡️ Most Recent Interceptions</h3>
        </div>
        <div className="card-content">
          <div className="error-message">
            <span className="error-icon">⚠️</span>
            <span>Error loading interception data: {error}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card most-recent-interceptions-card">
      <div className="card-header">
        <h3>🛡️ Most Recent Interceptions</h3>
        <div className="data-count">
          {interceptions.length} {interceptions.length === 1 ? 'interception' : 'interceptions'}
        </div>
      </div>
      
      <div className="card-content">
        {interceptions.length === 0 ? (
          <div className="no-data-message">
            <div className="no-data-icon">🛡️</div>
            <div className="no-data-text">
              {selectedTeam && selectedTeam !== 'ALL' 
                ? `No recent interceptions found for ${selectedTeam}`
                : 'No recent interceptions available'
              }
            </div>
            <div className="no-data-subtitle">
              Check back after more preseason games are processed
            </div>
          </div>
        ) : (
          <div className="interceptions-list">
            {interceptions.map((int_data, index) => (
              <div key={`${int_data.game_id || 'unknown'}-${index}`} className="interception-item">
                <div className="interception-main-info">
                  <div className="player-info">
                    <span className="player-name">{int_data.player || 'Unknown Player'}</span>
                    <span className="int-type-badge">Interception</span>
                  </div>
                  <div className="game-date">
                    {new Date(int_data.date).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </div>
                </div>
                
                <div className="interception-details">
                  <div className="team-info">
                    {int_data.team && int_data.team !== 'TBD' ? (
                      <>
                        <span className="team-label">Team:</span>
                        <span className="team-name intercepting-team">{int_data.team}</span>
                        {int_data.opponent && int_data.opponent !== 'TBD' && (
                          <>
                            <span className="vs-separator">vs</span>
                            <span className="team-name opponent-team">{int_data.opponent}</span>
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
          <span>📊 Preseason Data</span>
          {selectedTeam && selectedTeam !== 'ALL' && (
            <span className="filter-indicator">• Filtered by {selectedTeam}</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default MostRecentInterceptionsCard;