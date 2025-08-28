/**
 * NFL Data Service
 * Handles data loading from centralized FootballData directory
 * Similar to BaseballTracker dataService but adapted for NFL weekly structure
 */

const DATA_BASE_URL = '/data';  // Always use relative URL - proxy handles routing

class NFLDataService {
  constructor() {
    this.cache = new Map();
    this.cacheTimeout = 30 * 1000; // 30 seconds - shorter for testing
  }

  /**
   * Generic fetch with caching and cache-busting
   */
  async fetchWithCache(url, cacheKey = null) {
    const key = cacheKey || url;
    const cached = this.cache.get(key);
    
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.data;
    }

    try {
      // Add cache-busting timestamp for schedule files to force fresh data
      const cacheBustUrl = url.includes('schedule') ? `${url}?t=${Date.now()}` : url;
      
      const response = await fetch(cacheBustUrl);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      // Cache the result
      this.cache.set(key, {
        data,
        timestamp: Date.now()
      });
      
      return data;
    } catch (error) {
      console.error(`Error fetching ${url}:`, error);
      
      // Return cached data if available, even if expired
      if (cached) {
        console.warn(`Using expired cache for ${url}`);
        return cached.data;
      }
      
      throw error;
    }
  }

  /**
   * Load NFL teams data
   */
  async loadNFLTeams() {
    return this.fetchWithCache(`${DATA_BASE_URL}/stats/nfl_teams.json`, 'nfl_teams');
  }

  /**
   * Load weekly data for specific week
   */
  async loadWeeklyData(week, season = 2025) {
    const url = `${DATA_BASE_URL}/weekly/week_${week}_${season}.json`;
    return this.fetchWithCache(url, `weekly_${week}_${season}`);
  }

  /**
   * Load player statistics
   */
  async loadPlayerStats() {
    return this.fetchWithCache(`${DATA_BASE_URL}/stats/player_stats.json`, 'player_stats');
  }

  /**
   * Load team statistics
   */
  async loadTeamStats() {
    return this.fetchWithCache(`${DATA_BASE_URL}/stats/team_stats.json`, 'team_stats');
  }

  /**
   * Load defensive statistics
   */
  async loadDefensiveStats() {
    return this.fetchWithCache(`${DATA_BASE_URL}/stats/defensive_stats.json`, 'defensive_stats');
  }

  /**
   * Load rolling statistics for specific window
   */
  async loadRollingStats(window = 'week_1_2025') {
    const url = `${DATA_BASE_URL}/rolling_stats/${window}.json`;
    return this.fetchWithCache(url, `rolling_${window}`);
  }

  /**
   * Load roster data for specific team
   */
  async loadTeamRoster(teamAbbr) {
    const url = `${DATA_BASE_URL}/rosters/${teamAbbr.toLowerCase()}_roster_2025.json`;
    return this.fetchWithCache(url, `roster_${teamAbbr}`);
  }

  /**
   * Load master roster data
   */
  async loadMasterRoster() {
    return this.fetchWithCache(`${DATA_BASE_URL}/rosters/nfl_master_roster_2025.json`, 'master_roster');
  }

  /**
   * Load processed summary for current data state
   */
  async loadProcessingSummary() {
    return this.fetchWithCache(`${DATA_BASE_URL}/processing_summary.json`, 'processing_summary');
  }

  /**
   * Get available weeks based on weekly data directory
   */
  async getAvailableWeeks(season = 2025) {
    try {
      // Try to load processing summary first
      const summary = await this.loadProcessingSummary();
      if (summary && summary.weeks_processed) {
        return summary.weeks_processed;
      }
    } catch (error) {
      console.warn('Could not load processing summary, falling back to manual check');
    }

    // Fallback: try to load weeks 1-18
    const availableWeeks = [];
    for (let week = 1; week <= 18; week++) {
      try {
        await this.loadWeeklyData(week, season);
        availableWeeks.push(week);
      } catch (error) {
        // Week data not available
        break;
      }
    }
    
    return availableWeeks;
  }

  /**
   * Get current NFL week (approximate)
   */
  getCurrentWeek() {
    const now = new Date();
    const seasonStart = new Date(2025, 8, 1); // September 1, 2025
    const weeksSinceStart = Math.floor((now - seasonStart) / (7 * 24 * 60 * 60 * 1000));
    
    // NFL regular season is weeks 1-18
    return Math.max(1, Math.min(18, weeksSinceStart + 1));
  }

  /**
   * Load preseason aggregated data for dashboard cards
   */
  async loadPreseasonDashboardData() {
    return this.fetchWithCache('/data/preseason/aggregated/dashboard_summary.json', 'preseason_dashboard');
  }

  /**
   * Load touchdown leaders data (from API)
   */
  async loadTouchdownLeaders() {
    try {
      // Try new API endpoints first
      const [rushing, receiving] = await Promise.all([
        fetch('http://localhost:9000/api/leaderboards/rushing?limit=25').then(r => r.json()),
        fetch('http://localhost:9000/api/leaderboards/receiving?limit=25').then(r => r.json())
      ]);
      
      // Combine rushing and receiving touchdowns
      const touchdownLeaders = [
        ...rushing.leaders.filter(p => p.touchdowns > 0),
        ...receiving.leaders.filter(p => p.touchdowns > 0)
      ].sort((a, b) => b.touchdowns - a.touchdowns);
      
      return { leaders: touchdownLeaders };
    } catch (error) {
      console.warn('API not available, falling back to static data:', error);
      return this.fetchWithCache('/data/preseason/aggregated/touchdown_leaders.json', 'touchdown_leaders');
    }
  }

  /**
   * Load interception data (from API)
   */
  async loadInterceptionData() {
    try {
      // Try new API endpoint first
      const response = await fetch('http://localhost:9000/api/leaderboards/interceptions?limit=25');
      const data = await response.json();
      return { leaders: data.leaders };
    } catch (error) {
      console.warn('API not available, falling back to static data:', error);
      return this.fetchWithCache('/data/preseason/aggregated/interception_data.json', 'interception_data');
    }
  }

  /**
   * Load rushing leaders data (from API)
   */
  async loadRushingLeaders() {
    try {
      const response = await fetch('http://localhost:9000/api/leaderboards/rushing?limit=25');
      const data = await response.json();
      return { leaders: data.leaders };
    } catch (error) {
      console.warn('API not available for rushing leaders:', error);
      return { leaders: [] };
    }
  }

  /**
   * Load passing leaders data (from API)
   */
  async loadPassingLeaders() {
    try {
      const response = await fetch('http://localhost:9000/api/leaderboards/passing?limit=25');
      const data = await response.json();
      return { leaders: data.leaders };
    } catch (error) {
      console.warn('API not available for passing leaders:', error);
      return { leaders: [] };
    }
  }

  /**
   * Load receiving leaders data (from API)
   */
  async loadReceivingLeaders() {
    try {
      const response = await fetch('http://localhost:9000/api/leaderboards/receiving?limit=25');
      const data = await response.json();
      return { leaders: data.leaders };
    } catch (error) {
      console.warn('API not available for receiving leaders:', error);
      return { leaders: [] };
    }
  }

  /**
   * Load recent games data (from API and weekly files)
   */
  async loadRecentGames(limit = 50) {
    try {
      // First try the API
      const response = await fetch(`http://localhost:9000/api/games/recent?limit=${limit}`);
      if (response.ok) {
        const data = await response.json();
        if (data.games && data.games.length > 0) {
          return data.games;
        }
      }
    } catch (error) {
      console.warn('API not available for recent games:', error);
    }
    
    // Fallback to loading from weekly files
    try {
      const games = [];
      
      // Load preseason weeks 1-3
      for (let week = 1; week <= 3; week++) {
        try {
          const weekData = await this.fetchWithCache(`/data/preseason_week_${week}_2025.json`);
          if (weekData && weekData.games) {
            games.push(...weekData.games);
          }
        } catch (weekError) {
          console.warn(`Could not load preseason week ${week}:`, weekError);
        }
      }
      
      console.log(`Loaded ${games.length} games from weekly files`);
      return games.slice(0, limit); // Apply limit
      
    } catch (fallbackError) {
      console.warn('Could not load games from weekly files:', fallbackError);
      return [];
    }
  }

  /**
   * Load interception leaders data (from API)
   */
  async loadInterceptionLeaders() {
    try {
      const response = await fetch('http://localhost:9000/api/leaderboards/interceptions?limit=25');
      const data = await response.json();
      return { leaders: data.leaders };
    } catch (error) {
      console.warn('API not available for interception leaders:', error);
      return { leaders: [] };
    }
  }

  /**
   * Load NFL schedule data for specific season type
   */
  async loadNFLSchedule(seasonType = 'preseason') {
    try {
      const scheduleUrl = `/data/schedules/nfl_${seasonType}_schedule_latest.json`;
      return await this.fetchWithCache(scheduleUrl, `nfl_schedule_${seasonType}`);
    } catch (error) {
      console.warn(`Could not load ${seasonType} schedule data:`, error);
      return null;
    }
  }

  /**
   * Get games for specific week from schedule data
   */
  async getGamesForWeek(week, seasonType = 'preseason') {
    try {
      const scheduleData = await this.loadNFLSchedule(seasonType);
      
      if (!scheduleData || !scheduleData.games_by_week) {
        throw new Error('No schedule data available');
      }
      
      return scheduleData.games_by_week[week] || [];
      
    } catch (error) {
      console.error(`Error getting games for week ${week}:`, error);
      return [];
    }
  }

  /**
   * Load all available preseason games dynamically from dashboard summary
   */
  async loadAllPreseasonGames() {
    try {
      // Get the dashboard summary which contains game IDs from all processed games
      const dashboardData = await this.loadPreseasonDashboardData();
      
      if (!dashboardData) {
        throw new Error('No dashboard data available');
      }

      // Extract unique game IDs from all player data
      const gameIds = new Set();
      
      // Extract from rushing leaders
      if (dashboardData.rushing_leaders) {
        dashboardData.rushing_leaders.forEach(leader => {
          if (leader.games) {
            leader.games.forEach(game => gameIds.add(game.game_id));
          }
        });
      }
      
      // Extract from passing leaders  
      if (dashboardData.passing_leaders) {
        dashboardData.passing_leaders.forEach(leader => {
          if (leader.games) {
            leader.games.forEach(game => gameIds.add(game.game_id));
          }
        });
      }
      
      // Extract from receiving leaders
      if (dashboardData.receiving_leaders) {
        dashboardData.receiving_leaders.forEach(leader => {
          if (leader.games) {
            leader.games.forEach(game => gameIds.add(game.game_id));
          }
        });
      }

      // Extract from recent touchdowns
      if (dashboardData.most_recent_touchdowns) {
        dashboardData.most_recent_touchdowns.forEach(td => {
          if (td.game_id) gameIds.add(td.game_id);
        });
      }

      // Extract from recent interceptions  
      if (dashboardData.most_recent_interceptions) {
        dashboardData.most_recent_interceptions.forEach(int => {
          if (int.game_id) gameIds.add(int.game_id);
        });
      }

      // Convert game IDs to game objects with date information
      const games = Array.from(gameIds).map(gameId => {
        // Find a game record to get the date
        let gameDate = null;
        
        // Search through all data sources to find the date for this game
        const findGameDate = () => {
          const allGameSources = [
            ...(dashboardData.rushing_leaders || []),
            ...(dashboardData.passing_leaders || []), 
            ...(dashboardData.receiving_leaders || [])
          ];
          
          for (const leader of allGameSources) {
            if (leader.games) {
              const game = leader.games.find(g => g.game_id === gameId);
              if (game && game.date) {
                return game.date;
              }
            }
          }
          
          // Check touchdowns and interceptions
          const recentEvents = [
            ...(dashboardData.most_recent_touchdowns || []),
            ...(dashboardData.most_recent_interceptions || [])
          ];
          
          for (const event of recentEvents) {
            if (event.game_id === gameId && event.date) {
              return event.date;
            }
          }
          
          return null;
        };
        
        gameDate = findGameDate();
        
        return {
          filename: `${gameDate}_${gameId}`,
          game_id: gameId,
          date: gameDate || '2025-08-01' // fallback date
        };
      });

      // Sort by date (newest first)
      games.sort((a, b) => new Date(b.date) - new Date(a.date));
      
      console.log(`Loaded ${games.length} preseason games dynamically from dashboard data`);
      return games;
      
    } catch (error) {
      console.error('Error loading preseason games from dashboard data:', error);
      
      // Fallback to basic list if dashboard loading fails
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
  }

  /**
   * Load stats summary from API
   */
  async loadStatsSummary() {
    try {
      const response = await fetch('http://localhost:9000/api/summary/stats');
      if (response.ok) {
        const data = await response.json();
        return data;
      }
      throw new Error(`API request failed: ${response.status}`);
    } catch (error) {
      console.warn('Stats summary API not available:', error);
      return {
        total_games: 0,
        total_players: 0,
        total_teams: 32,
        total_touchdowns: 0
      };
    }
  }

  /**
   * Load dashboard data package
   */
  async loadDashboardData(week = null, season = 2025) {
    const currentWeek = week || this.getCurrentWeek();
    
    try {
      const [
        teams,
        weeklyData,
        playerStats,
        teamStats,
        rollingStats,
        preseasonDashboard
      ] = await Promise.all([
        this.loadNFLTeams(),
        this.loadWeeklyData(currentWeek, season).catch(() => null),
        this.loadPlayerStats().catch(() => null),
        this.loadTeamStats().catch(() => null),
        this.loadRollingStats(`week_${currentWeek}_${season}`).catch(() => null),
        this.loadPreseasonDashboardData().catch(() => null)
      ]);

      return {
        teams,
        weeklyData,
        playerStats,
        teamStats,
        rollingStats,
        preseasonDashboard,
        currentWeek,
        season,
        loadedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      throw error;
    }
  }

  /**
   * Transform player data for dashboard consumption
   */
  transformPlayerDataForDashboard(playerStats, rollingStats) {
    if (!playerStats && !rollingStats) return [];

    const players = [];
    
    // From direct player stats
    if (playerStats) {
      Object.entries(playerStats).forEach(([playerId, player]) => {
        players.push({
          id: playerId,
          name: player.name,
          team: player.team,
          position: player.position,
          stats: player,
          source: 'player_stats'
        });
      });
    }
    
    // From rolling stats aggregates
    if (rollingStats && rollingStats.player_aggregates) {
      Object.entries(rollingStats.player_aggregates).forEach(([playerName, player]) => {
        // Avoid duplicates by checking if player already exists
        const existingPlayer = players.find(p => p.name === playerName && p.team === player.team);
        if (!existingPlayer) {
          players.push({
            id: `rolling_${playerName}`,
            name: player.name,
            team: player.team,
            position: player.position,
            stats: player,
            source: 'rolling_stats'
          });
        }
      });
    }
    
    return players;
  }

  /**
   * Transform team data for dashboard consumption
   */
  transformTeamDataForDashboard(teamStats, rollingStats) {
    const teams = [];
    
    // From team stats
    if (teamStats) {
      Object.entries(teamStats).forEach(([teamAbbr, team]) => {
        teams.push({
          abbreviation: teamAbbr,
          name: team.team_name,
          stats: team,
          source: 'team_stats'
        });
      });
    }
    
    // From rolling stats
    if (rollingStats && rollingStats.team_aggregates) {
      Object.entries(rollingStats.team_aggregates).forEach(([teamAbbr, team]) => {
        const existingTeam = teams.find(t => t.abbreviation === teamAbbr);
        if (existingTeam) {
          // Merge rolling stats into existing team data
          existingTeam.rollingStats = team;
        } else {
          teams.push({
            abbreviation: teamAbbr,
            name: team.team || teamAbbr,
            stats: team,
            source: 'rolling_stats'
          });
        }
      });
    }
    
    return teams;
  }


  /**
   * Clear cache
   */
  clearCache() {
    this.cache.clear();
  }

  /**
   * Get cache status
   */
  getCacheStatus() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
      timeout: this.cacheTimeout
    };
  }
}

// Export singleton instance
export const nflDataService = new NFLDataService();
export default nflDataService;