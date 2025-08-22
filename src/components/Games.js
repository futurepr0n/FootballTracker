/**
 * NFL Games Component
 * Displays NFL weekly schedules and game results with navigation
 */

import React, { useState, useEffect } from 'react';
import nflDataService from '../services/nflDataService';
import GameCard from './GameCard';
import './Games.css';

const Games = ({ currentWeek, currentSeason, currentSeasonType, onSeasonChange }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedWeek, setSelectedWeek] = useState(currentWeek || 1);
  const [selectedSeason, setSelectedSeason] = useState(currentSeasonType || 'preseason');
  const [selectedTeamFilter, setSelectedTeamFilter] = useState('ALL');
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
  }, [selectedWeek, selectedSeason, selectedTeamFilter, preseasonGames]);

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

      if (selectedSeason === 'preseason') {
        gamesData = await loadPreseasonSchedule();
      } else {
        gamesData = await loadRegularSeasonSchedule();
      }

      // Apply team filter
      if (selectedTeamFilter !== 'ALL') {
        gamesData = gamesData.filter(game => 
          game.home_team === selectedTeamFilter || 
          game.away_team === selectedTeamFilter
        );
      }

      setGames(gamesData);
    } catch (err) {
      console.error('Error loading games data:', err);
      
      if (selectedSeason === 'preseason') {
        setError('Unable to load preseason games. Please check if the data files are available.');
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

  const loadPreseasonSchedule = async () => {
    try {
      // First, try to load scheduled games from the schedule data
      let scheduledGames = [];
      try {
        scheduledGames = await nflDataService.getGamesForWeek(selectedWeek, 'preseason');
        console.log(`📅 Found ${scheduledGames.length} scheduled games for preseason week ${selectedWeek}`);
      } catch (scheduleError) {
        console.warn('Could not load scheduled games, falling back to completed games only');
      }

      // Also load completed games from box score files
      const completedGames = [];

      // Process completed preseason games (for historical weeks)
      for (let game of preseasonGames) {
        try {
          const boxScoreData = await nflDataService.fetchWithCache(`/data/preseason/box_scores/${game.filename}_box_score.json`);
          
          // Format game date properly
          const gameDate = boxScoreData.game_info?.date || game.date;
          const formattedDate = gameDate.includes('T') ? gameDate.split('T')[0] : game.date;
          
          const gameInfo = {
            game_id: boxScoreData.game_info?.game_id || game.game_id,
            game_date: formattedDate,
            status: boxScoreData.game_info?.status?.type?.description || 'Final',
            venue: boxScoreData.game_info?.venue?.fullName || 'Stadium TBD',
            game_time: '8:00 PM EST', // Default for preseason games
            home_team: null,
            away_team: null,
            home_score: null,
            away_score: null,
            source: 'completed' // Mark as completed game
          };

          // Extract team information from team_stats
          if (boxScoreData.team_stats) {
            const teamEntries = Object.entries(boxScoreData.team_stats);
            if (teamEntries.length >= 2) {
              const [team1, team1Data] = teamEntries[0];
              const [team2, team2Data] = teamEntries[1];

              if (team1Data.home_away === 'home') {
                gameInfo.home_team = team1;
                gameInfo.away_team = team2;
                gameInfo.home_score = team1Data.score;
                gameInfo.away_score = team2Data.score;
              } else {
                gameInfo.home_team = team2;
                gameInfo.away_team = team1;
                gameInfo.home_score = team2Data.score;
                gameInfo.away_score = team1Data.score;
              }
            }
          }

          completedGames.push(gameInfo);
        } catch (gameErr) {
          console.warn(`Failed to load game ${game.filename}:`, gameErr);
        }
      }

      // Combine scheduled and completed games, removing duplicates
      const allGames = [...scheduledGames];
      
      // Add completed games that aren't already in scheduled games
      for (const completedGame of completedGames) {
        const isDuplicate = scheduledGames.some(sg => 
          sg.game_id === completedGame.game_id || 
          (sg.game_date === completedGame.game_date && 
           sg.home_team === completedGame.home_team && 
           sg.away_team === completedGame.away_team)
        );
        
        if (!isDuplicate) {
          allGames.push(completedGame);
        }
      }

      // Sort games by date (most recent first)
      let sortedGames = allGames.sort((a, b) => new Date(b.game_date) - new Date(a.game_date));
      
      // Filter by preseason week if selectedWeek is set
      if (selectedWeek && selectedSeason === 'preseason') {
        sortedGames = filterPreseasonGamesByWeek(sortedGames, selectedWeek);
      }
      
      console.log(`🏈 Final game list for preseason week ${selectedWeek}: ${sortedGames.length} games`);
      return sortedGames;
    } catch (err) {
      throw new Error('Failed to load preseason schedule');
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
    // Define preseason week date ranges based on actual 2025 NFL schedule from ESPN
    // Week dates verified against ESPN.com/nfl/schedule
    const preseasonWeeks = {
      1: { start: '2025-08-01', end: '2025-08-14' }, // Aug 1-14 (Early preseason games)
      2: { start: '2025-08-07', end: '2025-08-14' }, // Aug 7-14 (Week 2 overlaps with Week 1)
      3: { start: '2025-08-15', end: '2025-08-18' }, // Aug 15-18 (Week 3 games - verified)
      4: { start: '2025-08-21', end: '2025-08-24' }  // Aug 21-24 (Week 4 games - verified)
    };
    
    const weekRange = preseasonWeeks[week];
    if (!weekRange) return games;
    
    return games.filter(game => {
      const gameDate = game.game_date;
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
      1: 'Aug 1-14, 2025',
      2: 'Aug 7-14, 2025', 
      3: 'Aug 15-18, 2025',
      4: 'Aug 21-24, 2025'
    };
    return ranges[week] || '';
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
          🏈 NFL {selectedSeason === 'preseason' ? 'Preseason' : `Week ${selectedWeek}`} Games
        </h2>
        
        <div className="games-controls">
          <div className="games-info">
            <span className="season-indicator">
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
              {selectedSeason === 'preseason' && selectedWeek && (
                <span className="week-range-indicator">
                  {getPreseasonWeekDateRange(selectedWeek)}
                </span>
              )}
              {selectedTeamFilter !== 'ALL' && (
                <span className="filter-indicator">
                  Filtered by {teams[selectedTeamFilter]} ({selectedTeamFilter})
                </span>
              )}
            </div>

            <div className="games-grid">
              {games.map((game, index) => (
                <GameCard
                  key={game.game_id || index}
                  game={game}
                  teams={teams}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Games;