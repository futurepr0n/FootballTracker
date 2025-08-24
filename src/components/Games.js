/**
 * NFL Games Component
 * Displays NFL weekly schedules and game results with navigation
 */

import React, { useState, useEffect } from 'react';
import nflDataService from '../services/nflDataService';
import GameCard from './GameCard';
import './Games.css';

// Helper function to get current NFL week - simplified to just show current data
const getCurrentNFLWeek = () => {
  // Return null to indicate "show all current games" instead of filtering by week
  // This avoids the hardcoded date arithmetic that was causing "Preseason Week 4" issues
  return null;
};

// Helper function to get current NFL season type
const getCurrentNFLSeason = () => {
  const now = new Date();
  const currentYear = now.getFullYear();
  
  // Preseason: August
  const preseasonStart = new Date(currentYear, 7, 1); // August 1
  const preseasonEnd = new Date(currentYear, 7, 31); // August 31
  
  // Regular season: September - January
  const regularSeasonStart = new Date(currentYear, 8, 5); // September 5
  const regularSeasonEnd = new Date(currentYear + 1, 0, 31); // January 31 next year
  
  if (now >= preseasonStart && now <= preseasonEnd) {
    return 'preseason';
  } else if (now >= regularSeasonStart && now <= regularSeasonEnd) {
    return 'regular';
  } else {
    // Default to preseason if outside normal season
    return 'preseason';
  }
};

const Games = ({ currentWeek, currentSeason, currentSeasonType, onSeasonChange }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedWeek, setSelectedWeek] = useState(currentWeek || getCurrentNFLWeek());
  const [selectedSeason, setSelectedSeason] = useState(currentSeasonType || getCurrentNFLSeason());
  const [selectedTeamFilter, setSelectedTeamFilter] = useState('ALL');
  const [includeMatchup, setIncludeMatchup] = useState(false);
  const [games, setGames] = useState([]);
  const [teams, setTeams] = useState({});
  const [preseasonGames, setPreseasonGames] = useState([]);

  useEffect(() => {
    loadInitialData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (currentWeek) {
      setSelectedWeek(currentWeek);
    }
  }, [currentWeek]);
  
  useEffect(() => {
    if (currentSeasonType) {
      setSelectedSeason(currentSeasonType);
    }
  }, [currentSeasonType]);

  useEffect(() => {
    // Only load games after preseason games list is available
    if (preseasonGames.length > 0 || selectedSeason !== 'preseason') {
      loadGamesData();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedWeek, selectedSeason, selectedTeamFilter, includeMatchup, preseasonGames]);

  const loadInitialData = async () => {
    try {
      const teamsData = await nflDataService.loadNFLTeams();
      setTeams(teamsData.teams || {});
      
      // Load preseason games for season navigation
      const preseasonData = await loadPreseasonGames();
      setPreseasonGames(preseasonData);
      
    } catch (err) {
      console.error('Error loading initial data:', err);
      setError('Failed to load teams data');
    }
  };

  const loadPreseasonGames = async () => {
    // Use dynamic loading from nflDataService to get all available preseason games
    try {
      const allPreseasonGames = await nflDataService.loadAllPreseasonGames();
      console.log(`Games component loaded ${allPreseasonGames.length} preseason games`);
      return allPreseasonGames;
    } catch (error) {
      console.error('Failed to load preseason games dynamically:', error);
      
      // Fallback to basic hardcoded list if dynamic loading fails
      const fallbackGames = [
        '2025-08-01_401772971', '2025-08-07_401773001', 
        '2025-08-08_401772996', '2025-08-16_401773000'
      ];

      return fallbackGames.map(filename => ({
        filename,
        game_id: filename.split('_')[1],
        date: filename.split('_')[0]
      }));
    }
  };

  const loadGamesData = async () => {
    try {
      setLoading(true);
      setError(null);

      let gamesData = [];

      // Use API method - load ALL games without week filtering first
      if (selectedSeason === 'preseason') {
        gamesData = await nflDataService.loadRecentGames(50); // Get all available games
        
        console.log('Games received from API:', gamesData.length, gamesData);
        
        // Don't filter by week initially - let user see all games
        // Filter by selected week only if user specifically selects a week
        if (selectedWeek && selectedWeek !== getCurrentNFLWeek()) {
          console.log('Filtering for selected week:', selectedWeek);
          const filteredGames = filterPreseasonGamesByWeek(gamesData, selectedWeek);
          console.log('Games after filtering:', filteredGames.length, filteredGames);
          gamesData = filteredGames;
        }
      } else {
        // For regular season, still try the old method as fallback
        gamesData = await loadRegularSeasonSchedule();
      }

      // Apply team filter with matchup logic
      if (selectedTeamFilter !== 'ALL') {
        if (includeMatchup) {
          // Find the opponent team for the selected team's games
          const selectedTeamGames = gamesData.filter(game => 
            game.home_team?.abbreviation === selectedTeamFilter || 
            game.away_team?.abbreviation === selectedTeamFilter ||
            game.home_team === selectedTeamFilter || 
            game.away_team === selectedTeamFilter
          );
          
          // Get all opponents of the selected team
          const opponents = new Set();
          selectedTeamGames.forEach(game => {
            const homeTeam = game.home_team?.abbreviation || game.home_team;
            const awayTeam = game.away_team?.abbreviation || game.away_team;
            
            if (homeTeam === selectedTeamFilter) {
              opponents.add(awayTeam);
            } else {
              opponents.add(homeTeam);
            }
          });
          
          // Show games involving selected team OR any of their opponents
          gamesData = gamesData.filter(game => {
            const homeTeam = game.home_team?.abbreviation || game.home_team;
            const awayTeam = game.away_team?.abbreviation || game.away_team;
            
            return homeTeam === selectedTeamFilter || 
                   awayTeam === selectedTeamFilter ||
                   opponents.has(homeTeam) ||
                   opponents.has(awayTeam);
          });
        } else {
          // Standard filter: only games involving selected team
          gamesData = gamesData.filter(game => {
            const homeTeam = game.home_team?.abbreviation || game.home_team;
            const awayTeam = game.away_team?.abbreviation || game.away_team;
            
            return homeTeam === selectedTeamFilter || awayTeam === selectedTeamFilter;
          });
        }
      }

      setGames(gamesData);
    } catch (err) {
      console.error('Error loading games data:', err);
      
      if (selectedSeason === 'preseason') {
        setError('Unable to load preseason games. Please check if the API is running on localhost:9000.');
      } else {
        setError(`No regular season data available for Week ${selectedWeek}. Regular season schedule data may not be loaded yet.`);
      }
      
      setGames([]);
    } finally {
      setLoading(false);
    }
  };

  const loadRegularSeasonSchedule = async () => {
    try {
      // First, try to load scheduled games from the schedule data
      let scheduledGames = [];
      try {
        scheduledGames = await nflDataService.getGamesForWeek(selectedWeek, 'regular');
        console.log(`📅 Found ${scheduledGames.length} scheduled games for regular season week ${selectedWeek}`);
      } catch (scheduleError) {
        console.warn('Could not load scheduled regular season games, trying weekly data fallback');
      }

      // Also try to load completed games from weekly data files (if available)
      let completedGames = [];
      try {
        const weekData = await nflDataService.fetchWithCache(`/data/weekly/week_${selectedWeek}_${currentSeason}.json`);
        
        // Convert weekly team data to game format
        const processedGames = new Set();

        Object.entries(weekData.teams || {}).forEach(([teamAbbr, teamData]) => {
          teamData.stats.forEach((statGroup) => {
            Object.values(statGroup).forEach((players) => {
              if (Array.isArray(players)) {
                players.forEach((player) => {
                  if (player.game_id && !processedGames.has(player.game_id)) {
                    processedGames.add(player.game_id);
                    
                    completedGames.push({
                      game_id: player.game_id,
                      home_team: teamAbbr,
                      away_team: 'TBD', // Would need actual schedule data for opponent
                      game_date: `2025-09-${7 + (selectedWeek - 1) * 7}`, // Estimated
                      game_time: '1:00 PM EST',
                      status: 'completed',
                      home_score: null,
                      away_score: null,
                      venue: teams[teamAbbr] ? `${teams[teamAbbr]} Stadium` : 'Stadium TBD',
                      source: 'completed'
                    });
                  }
                });
              }
            });
          });
        });
      } catch (weekDataError) {
        console.warn('Could not load weekly data:', weekDataError);
      }

      // Combine scheduled and completed games, removing duplicates
      const allGames = [...scheduledGames];
      
      // Add completed games that aren't already in scheduled games
      for (const completedGame of completedGames) {
        const isDuplicate = scheduledGames.some(sg => sg.game_id === completedGame.game_id);
        if (!isDuplicate) {
          allGames.push(completedGame);
        }
      }

      // Sort games by date (most recent first)
      allGames.sort((a, b) => new Date(b.game_date) - new Date(a.game_date));
      
      console.log(`🏈 Final game list for regular season week ${selectedWeek}: ${allGames.length} games`);
      return allGames;
      
    } catch (err) {
      throw new Error(`Failed to load regular season week ${selectedWeek} data`);
    }
  };


  // Week navigation is now handled by the parent App component

  // Season changes are now handled by the parent App component

  const getTeamOptions = () => {
    return Object.entries(teams).map(([abbr, name]) => ({
      value: abbr,
      label: `${name} (${abbr})`
    }));
  };
  
  // Helper function to filter preseason games by week
  const filterPreseasonGamesByWeek = (games, week) => {
    // Define preseason week date ranges based on actual 2025 NFL schedule
    // Corrected to 3 weeks total: Aug 1-20 (Weeks 1-2), Aug 21-Sept 3 (Week 3)
    const preseasonWeeks = {
      1: { start: '2025-08-01', end: '2025-08-10' }, // Aug 1-10 (Preseason Week 1)
      2: { start: '2025-08-11', end: '2025-08-20' }, // Aug 11-20 (Preseason Week 2) 
      3: { start: '2025-08-21', end: '2025-09-03' }  // Aug 21 - Sept 3 (Preseason Week 3)
    };
    
    const weekRange = preseasonWeeks[week];
    if (!weekRange) return games;
    
    return games.filter(game => {
      // Handle both old format (game_date) and new API format (date)
      const gameDate = game.date || game.game_date;
      return gameDate >= weekRange.start && gameDate <= weekRange.end;
    });
  };
  
  // Helper function for playoff week names
  const getPlayoffWeekName = (week) => {
    const playoffNames = {
      1: 'Wild Card',
      2: 'Divisional',
      3: 'Conference Championship',
      4: 'Super Bowl'
    };
    return playoffNames[week] || `Playoff Week ${week}`;
  };
  
  // Helper function to get preseason week date ranges
  const getPreseasonWeekDateRange = (week) => {
    const ranges = {
      1: 'Aug 1-10, 2025',
      2: 'Aug 11-20, 2025', 
      3: 'Aug 21 - Sept 3, 2025'
    };
    return ranges[week] || '';
  };

  // Helper function to get regular season week date ranges
  const getRegularSeasonWeekDateRange = (week) => {
    const baseDate = new Date('2025-09-04'); // Week 1 starts Sept 4, 2025
    const weekStart = new Date(baseDate);
    weekStart.setDate(baseDate.getDate() + (week - 1) * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    
    const formatDate = (date) => {
      const month = date.toLocaleDateString('en-US', { month: 'short' });
      const day = date.getDate();
      return `${month} ${day}`;
    };
    
    return `${formatDate(weekStart)}-${formatDate(weekEnd)}, 2025`;
  };

  // Helper function to group games by week for display
  const groupGamesByWeek = (games, seasonType) => {
    if (!games || games.length === 0) return {};
    
    const grouped = {};
    
    games.forEach(game => {
      const gameDate = game.date || game.game_date;
      let weekKey = 'Unknown';
      
      if (seasonType === 'preseason') {
        // Determine preseason week based on date
        if (gameDate >= '2025-08-01' && gameDate <= '2025-08-10') {
          weekKey = 'Preseason Week 1';
        } else if (gameDate >= '2025-08-11' && gameDate <= '2025-08-20') {
          weekKey = 'Preseason Week 2';
        } else if (gameDate >= '2025-08-21' && gameDate <= '2025-09-03') {
          weekKey = 'Preseason Week 3';
        }
      } else if (seasonType === 'regular') {
        // Calculate regular season week based on date
        const startDate = new Date('2025-09-04');
        const currentDate = new Date(gameDate);
        const daysDiff = Math.floor((currentDate - startDate) / (1000 * 60 * 60 * 24));
        const week = Math.floor(daysDiff / 7) + 1;
        
        if (week >= 1 && week <= 18) {
          weekKey = `Week ${week}`;
        }
      }
      
      if (!grouped[weekKey]) {
        grouped[weekKey] = [];
      }
      grouped[weekKey].push(game);
    });
    
    return grouped;
  };

  if (loading && games.length === 0) {
    return (
      <div className="games-container">
        <div className="games-loading">
          <div className="loading-spinner"></div>
          <p>Loading games...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="games-container">
      <div className="games-header">
        <h2 className="games-title">
          🏈 NFL {selectedWeek ? (selectedSeason === 'preseason' ? `Preseason Week ${selectedWeek}` : `Week ${selectedWeek}`) : 'Current'} Games
        </h2>
        
        <div className="games-controls">
          <div className="games-info">
            <span className="season-indicator">
              {!selectedWeek && 'Showing Recent Games'}
              {selectedSeason === 'preseason' && selectedWeek && `Preseason Week ${selectedWeek}`}
              {selectedSeason === 'regular' && selectedWeek && `Regular Season Week ${selectedWeek}`}
              {selectedSeason === 'playoffs' && selectedWeek && getPlayoffWeekName(selectedWeek)}
            </span>
          </div>

          <div className="team-filter">
            <select 
              value={selectedTeamFilter} 
              onChange={(e) => setSelectedTeamFilter(e.target.value)}
              className="team-select"
            >
              <option value="ALL">All Teams</option>
              {getTeamOptions().map(team => (
                <option key={team.value} value={team.value}>
                  {team.label}
                </option>
              ))}
            </select>
            
            {selectedTeamFilter !== 'ALL' && (
              <div className="matchup-filter">
                <label className="matchup-checkbox">
                  <input
                    type="checkbox"
                    checked={includeMatchup}
                    onChange={(e) => setIncludeMatchup(e.target.checked)}
                  />
                  Include Matchup
                </label>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="games-content">
        {error && (
          <div className="games-error">
            <p>{error}</p>
          </div>
        )}

        {games.length === 0 && !error && !loading && (
          <div className="games-empty">
            <p>No games scheduled for this {selectedSeason === 'preseason' ? 'preseason' : 'week'}.</p>
          </div>
        )}

        {games.length > 0 && (
          <>
            <div className="games-stats">
              <span className="games-count">{games.length} games</span>
              {selectedTeamFilter !== 'ALL' && (
                <span className="filter-indicator">
                  {includeMatchup 
                    ? `Showing ${teams[selectedTeamFilter]} (${selectedTeamFilter}) and their opponents`
                    : `Filtered by ${teams[selectedTeamFilter]} (${selectedTeamFilter})`
                  }
                </span>
              )}
            </div>

            {/* Display games grouped by weeks if no specific week is selected */}
            {!selectedWeek ? (
              <div className="weekly-games-container">
                {Object.entries(groupGamesByWeek(games, selectedSeason)).map(([weekKey, weekGames]) => (
                  <div key={weekKey} className="weekly-games-block">
                    <div className="weekly-games-header">
                      <h3 className="weekly-games-title">{weekKey}</h3>
                      <div className="weekly-games-info">
                        <span className="weekly-games-count">{weekGames.length} games</span>
                        {selectedSeason === 'preseason' && weekKey.includes('Week') && (
                          <span className="weekly-date-range">
                            {getPreseasonWeekDateRange(parseInt(weekKey.split(' ')[2]))}
                          </span>
                        )}
                        {selectedSeason === 'regular' && weekKey.includes('Week') && (
                          <span className="weekly-date-range">
                            {getRegularSeasonWeekDateRange(parseInt(weekKey.split(' ')[1]))}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="games-grid">
                      {weekGames
                        .sort((a, b) => {
                          // Sort by completion status (completed games first) then by date
                          const aCompleted = a.status === 'completed' || a.home_score != null;
                          const bCompleted = b.status === 'completed' || b.home_score != null;
                          
                          if (aCompleted && !bCompleted) return -1;
                          if (!aCompleted && bCompleted) return 1;
                          
                          const dateA = new Date(a.date || a.game_date);
                          const dateB = new Date(b.date || b.game_date);
                          return dateA - dateB;
                        })
                        .map((game, index) => (
                          <GameCard
                            key={game.game_id || index}
                            game={game}
                            teams={teams}
                          />
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* Display single week games */
              <div className="single-week-container">
                <div className="week-info">
                  {selectedSeason === 'preseason' && (
                    <span className="week-range-indicator">
                      {getPreseasonWeekDateRange(selectedWeek)}
                    </span>
                  )}
                  {selectedSeason === 'regular' && (
                    <span className="week-range-indicator">
                      {getRegularSeasonWeekDateRange(selectedWeek)}
                    </span>
                  )}
                </div>
                <div className="games-grid">
                  {games
                    .sort((a, b) => {
                      // Sort by completion status (completed games first) then by date
                      const aCompleted = a.status === 'completed' || a.home_score != null;
                      const bCompleted = b.status === 'completed' || b.home_score != null;
                      
                      if (aCompleted && !bCompleted) return -1;
                      if (!aCompleted && bCompleted) return 1;
                      
                      const dateA = new Date(a.date || a.game_date);
                      const dateB = new Date(b.date || b.game_date);
                      return dateA - dateB;
                    })
                    .map((game, index) => (
                      <GameCard
                        key={game.game_id || index}
                        game={game}
                        teams={teams}
                      />
                    ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Games;