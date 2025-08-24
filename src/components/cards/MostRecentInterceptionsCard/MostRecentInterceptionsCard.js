import React, { useState, useEffect } from 'react';
import './MostRecentInterceptionsCard.css';

const MostRecentInterceptionsCard = ({ selectedTeam }) => {
  const [interceptions, setInterceptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Function to parse player from interception text
  const parsePlayerFromInterceptionText = (text) => {
    // Example: "K.McCord pass deep right intended for D.Cooper INTERCEPTED by M.Moore at NYJ 20"
    const interceptionMatch = text.match(/INTERCEPTED by ([A-Z]\.[\w-]+)/i);
    if (interceptionMatch) {
      return interceptionMatch[1];
    }
    
    // Fallback - try to extract any player name
    const playerMatch = text.match(/([A-Z]\.[\w-]+)/);
    return playerMatch ? playerMatch[1] : 'Unknown Player';
  };

  // Function to get known comprehensive game files with interception data
  const getKnownInterceptionGameFiles = () => {
    // Known files with interception data from comprehensive files
    return [
      {
        date: '2025-08-22',
        gameId: '401772997',
        path: '/data/preseason/comprehensive/2025-08-22_401772997_complete.json',
        matchup: 'PHI @ NYJ'
      },
      {
        date: '2025-08-19',
        gameId: '401772973', 
        path: '/data/preseason/comprehensive/2025-08-19_401772973_complete.json',
        matchup: 'CIN @ WSH'
      }
    ];
  };

  useEffect(() => {
    const loadInterceptionData = async () => {
      try {
        setLoading(true);
        setError(null);

        console.log('Loading interceptions from comprehensive game files...');
        
        const knownGameFiles = getKnownInterceptionGameFiles();
        const allInterceptions = [];
        
        // Load interception data from known game files
        for (const gameFile of knownGameFiles) {
          try {
            const response = await fetch(gameFile.path);
            if (response.ok) {
              const gameData = await response.json();
              
              // Extract interceptions from play-by-play data
              if (gameData.play_by_play && gameData.play_by_play.interceptions) {
                gameData.play_by_play.interceptions.forEach(int => {
                  const player = parsePlayerFromInterceptionText(int.text);
                  
                  // Extract teams from game data
                  const teams = gameData.play_by_play.game_info?.teams || [];
                  const homeTeam = teams.find(t => t.home_away === 'home');
                  const awayTeam = teams.find(t => t.home_away === 'away');
                  
                  allInterceptions.push({
                    game_id: gameData.game_id,
                    date: gameData.date,
                    player: player,
                    text: int.text,
                    id: int.id,
                    home_team: homeTeam?.abbreviation || '',
                    away_team: awayTeam?.abbreviation || '',
                    matchup: gameFile.matchup
                  });
                });
              }
            }
          } catch (fileError) {
            // Silently skip files that don't exist or can't be loaded
            continue;
          }
        }
        
        // Sort by date (most recent first)
        allInterceptions.sort((a, b) => {
          const dateA = new Date(a.date);
          const dateB = new Date(b.date);
          return dateB.getTime() - dateA.getTime();
        });
        
        // Filter by selected team if specified
        let filteredInterceptions = allInterceptions;
        if (selectedTeam && selectedTeam !== 'ALL') {
          filteredInterceptions = allInterceptions.filter(int => 
            int.home_team === selectedTeam || int.away_team === selectedTeam
          );
        }

        console.log(`Found ${allInterceptions.length} total interceptions, showing ${Math.min(filteredInterceptions.length, 8)}`);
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
                    {new Date(int_data.date + 'T12:00:00').toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </div>
                </div>
                
                <div className="interception-details">
                  <div className="team-info">
                    {int_data.home_team && int_data.away_team ? (
                      <>
                        <span className="team-name home-team">{int_data.home_team}</span>
                        <span className="vs-separator">vs</span>
                        <span className="team-name away-team">{int_data.away_team}</span>
                      </>
                    ) : int_data.matchup ? (
                      <span className="matchup-info">{int_data.matchup}</span>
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