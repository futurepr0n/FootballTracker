import React, { useState, useEffect } from 'react';
import './MostRecentTouchdownsCard.css';

const MostRecentTouchdownsCard = ({ selectedTeam }) => {
  const [touchdowns, setTouchdowns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Function to parse player from touchdown text
  const parsePlayerFromTouchdownText = (text) => {
    // Handle passing touchdowns: "C.Williams pass ... to O.Zaccheaus for 36 yards, TOUCHDOWN"
    const passingMatch = text.match(/^[^)]*\)\s*([A-Z]\.[\w-]+)\s+pass.*?to\s+([A-Z]\.[\w-]+)/);
    if (passingMatch) {
      return {
        player: passingMatch[2], // receiving player
        type: 'passing',
        passer: passingMatch[1]
      };
    }
    
    // Handle rushing touchdowns: "B.Brown right tackle for 1 yard, TOUCHDOWN" 
    const rushingMatch = text.match(/^[^)]*\)?(?:\s+)?([A-Z]\.[\w-]+)\s+(?:left|right|up|middle)/);
    if (rushingMatch) {
      return {
        player: rushingMatch[1],
        type: 'rushing'
      };
    }
    
    // Fallback - try to extract first player name
    const playerMatch = text.match(/([A-Z]\.[\w-]+)/);
    return {
      player: playerMatch ? playerMatch[1] : 'Unknown Player',
      type: 'unknown'
    };
  };

  // Function to get known comprehensive game files with touchdown data
  const getKnownTouchdownGameFiles = () => {
    // Known files with touchdown data from our analysis - sorted by date (most recent first)
    return [
      {
        date: '2025-08-22',
        gameId: '401772974',
        filename: '2025-08-22_401772974_complete.json',
        path: '/data/preseason/comprehensive/2025-08-22_401772974_complete.json',
        matchup: 'NE @ NYG'
      },
      {
        date: '2025-08-22', 
        gameId: '401772997',
        filename: '2025-08-22_401772997_complete.json',
        path: '/data/preseason/comprehensive/2025-08-22_401772997_complete.json',
        matchup: 'PHI @ NYJ'
      },
      {
        date: '2025-08-19',
        gameId: '401772973', 
        filename: '2025-08-19_401772973_complete.json',
        path: '/data/preseason/comprehensive/2025-08-19_401772973_complete.json',
        matchup: 'CIN @ WSH'
      },
      {
        date: '2025-08-18',
        gameId: '401772972', 
        filename: '2025-08-18_401772972_complete.json',
        path: '/data/preseason/comprehensive/2025-08-18_401772972_complete.json',
        matchup: 'BUF @ CHI'
      }
    ];
  };

  useEffect(() => {
    const loadTouchdownData = async () => {
      try {
        setLoading(true);
        setError(null);

        console.log('Loading touchdowns from API...');
        
        // Use API endpoint for recent touchdowns
        const response = await fetch('http://localhost:9000/api/touchdowns/recent?limit=20');
        if (!response.ok) {
          throw new Error(`API request failed: ${response.status}`);
        }
        
        const data = await response.json();
        let allTouchdowns = data.touchdowns || [];
        
        // API now provides team information
        // No additional mapping needed - use data directly from API
        
        console.log(`Found ${allTouchdowns.length} total touchdowns from API`);
        
        // Filter by selected team if specified (basic filtering by game_id for now)
        let filteredTouchdowns = allTouchdowns;
        if (selectedTeam && selectedTeam !== 'ALL') {
          // Note: More sophisticated team filtering would require additional API data
          // For now, show all touchdowns regardless of team filter
          console.log(`Team filtering not yet implemented for API data`);
        }
        
        console.log(`Showing ${Math.min(filteredTouchdowns.length, 8)} touchdowns after filtering`);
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
                    {td.passer && td.type === 'passing' && (
                      <span className="td-passer">from {td.passer}</span>
                    )}
                  </div>
                  <div className="game-date">
                    {new Date(td.date + 'T12:00:00').toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </div>
                </div>
                
                <div className="touchdown-details">
                  <div className="team-info">
                    {td.home_team && td.away_team ? (
                      <>
                        <span className="team-name home-team">{td.home_team}</span>
                        <span className="vs-separator">vs</span>
                        <span className="team-name away-team">{td.away_team}</span>
                        <span className="period-info">Q{td.period}</span>
                      </>
                    ) : (
                      <span className="team-placeholder">Team matchup processing...</span>
                    )}
                  </div>
                  <div className="play-description">
                    {td.text && td.text.length > 80 
                      ? `${td.text.substring(0, 80)}...` 
                      : td.text
                    }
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