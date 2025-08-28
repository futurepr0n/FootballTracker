import React, { useState, useEffect } from 'react';
import './Dashboard.css';
import nflDataService from '../services/nflDataService';

// Import the new dashboard cards
import MostRecentTouchdownsCard from './cards/MostRecentTouchdownsCard/MostRecentTouchdownsCard';
import MostRecentInterceptionsCard from './cards/MostRecentInterceptionsCard/MostRecentInterceptionsCard';
import RushingLeadersCard from './cards/RushingLeadersCard/RushingLeadersCard';
import PassingLeadersCard from './cards/PassingLeadersCard/PassingLeadersCard';
import ReceivingLeadersCard from './cards/ReceivingLeadersCard/ReceivingLeadersCard';

const Dashboard = ({ currentWeek, currentSeason }) => {
  const [nflData, setNflData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTeam, setSelectedTeam] = useState('ALL');
  const [includeMatchup, setIncludeMatchup] = useState(false);
  const [matchupTeam, setMatchupTeam] = useState(null);

  // Function to find opponent team
  const findOpponentTeam = async (teamCode) => {
    if (!teamCode || teamCode === 'ALL') {
      setMatchupTeam(null);
      return;
    }

    try {
      // Load games for current week to find opponent
      const games = await nflDataService.getGamesForWeek(currentWeek, 'preseason');
      
      for (const game of games) {
        if (game.home_team === teamCode) {
          setMatchupTeam(game.away_team);
          return;
        } else if (game.away_team === teamCode) {
          setMatchupTeam(game.home_team);
          return;
        }
      }
      
      // If no game found, clear matchup team
      setMatchupTeam(null);
    } catch (error) {
      console.error('Error finding opponent team:', error);
      setMatchupTeam(null);
    }
  };

  // Update matchup team when selected team changes
  useEffect(() => {
    findOpponentTeam(selectedTeam);
  }, [selectedTeam, currentWeek]);

  useEffect(() => {
    // Load actual NFL data from centralized data source
    const loadNflData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        console.log(`Loading NFL data for Week ${currentWeek}, ${currentSeason}...`);
        
        // Load dashboard data package and stats summary
        const [dashboardData, statsSummary] = await Promise.all([
          nflDataService.loadDashboardData(currentWeek, currentSeason),
          nflDataService.loadStatsSummary()
        ]);
        
        // Transform data for dashboard consumption
        const players = nflDataService.transformPlayerDataForDashboard(
          dashboardData.playerStats, 
          dashboardData.rollingStats
        );
        
        const teams = nflDataService.transformTeamDataForDashboard(
          dashboardData.teamStats,
          dashboardData.rollingStats
        );
        
        // Get recent games from weekly data
        const recentGames = [];
        if (dashboardData.weeklyData && dashboardData.weeklyData.teams) {
          Object.entries(dashboardData.weeklyData.teams).forEach(([teamAbbr, teamData]) => {
            recentGames.push({
              teams: `${teamAbbr} vs Opponent`,
              score: 'TBD',
              week: currentWeek
            });
          });
        }
        
        const enrichedData = {
          totalGames: statsSummary.total_games || 0,
          totalTeams: statsSummary.total_teams || teams.length || 32,
          totalPlayers: statsSummary.total_players || players.length,
          currentWeek: currentWeek,
          season: currentSeason,
          recentGames: recentGames.slice(0, 5), // Show max 5 games
          teams: teams,
          players: players,
          dataQuality: {
            teamsProcessed: dashboardData.weeklyData?.stats_summary?.teams_processed || 0,
            categoriesProcessed: Object.keys(dashboardData.weeklyData?.stats_summary?.categories_processed || {}).length,
            lastUpdated: dashboardData.loadedAt
          },
          rawData: dashboardData // Keep for debugging
        };
        
        setNflData(enrichedData);
        console.log('NFL data loaded successfully:', enrichedData);
        
      } catch (error) {
        console.error('Error loading NFL data:', error);
        setError(error.message);
        
        // Fallback to basic mock data
        setNflData({
          totalGames: 0,
          totalTeams: 32,
          totalPlayers: 0,
          currentWeek: currentWeek,
          season: currentSeason,
          recentGames: [],
          teams: [],
          players: [],
          dataQuality: {
            teamsProcessed: 0,
            categoriesProcessed: 0,
            lastUpdated: new Date().toISOString()
          },
          error: error.message
        });
      } finally {
        setLoading(false);
      }
    };

    loadNflData();
  }, [currentWeek, currentSeason]);

  if (loading) {
    return <div className="loading">Loading NFL Dashboard...</div>;
  }

  // NFL Teams for filter dropdown
  const nflTeams = [
    'ARI', 'ATL', 'BAL', 'BUF', 'CAR', 'CHI', 'CIN', 'CLE',
    'DAL', 'DEN', 'DET', 'GB', 'HOU', 'IND', 'JAX', 'KC',
    'LV', 'LAC', 'LAR', 'MIA', 'MIN', 'NE', 'NO', 'NYG',
    'NYJ', 'PHI', 'PIT', 'SF', 'SEA', 'TB', 'TEN', 'WSH'
  ];

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>🏈 NFL Dashboard</h1>
        <p>Week {currentWeek} - {currentSeason} Season</p>
        
        {/* Team Filter */}
        <div className="team-filter-section">
          <label htmlFor="team-filter">Filter by Team:</label>
          <select
            id="team-filter"
            value={selectedTeam}
            onChange={(e) => setSelectedTeam(e.target.value)}
            className="team-filter-select"
          >
            <option value="ALL">All Teams</option>
            {nflTeams.map(team => (
              <option key={team} value={team}>{team}</option>
            ))}
          </select>
          
          {selectedTeam !== 'ALL' && (
            <div className="matchup-filter">
              <label className="matchup-checkbox">
                <input
                  type="checkbox"
                  checked={includeMatchup}
                  onChange={(e) => setIncludeMatchup(e.target.checked)}
                />
                Include Matchup
              </label>
              
              {selectedTeam && matchupTeam && includeMatchup && (
                <div className="matchup-indicator">
                  vs {matchupTeam}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity Cards */}
      <div className="dashboard-section">
        <h2>Recent Activity</h2>
        <div className="cards-grid recent-activity-grid">
          <MostRecentTouchdownsCard selectedTeam={selectedTeam} includeMatchup={includeMatchup} />
          <MostRecentInterceptionsCard selectedTeam={selectedTeam} includeMatchup={includeMatchup} />
        </div>
      </div>

      {/* Statistical Leaders */}
      <div className="dashboard-section">
        <h2>Statistical Leaders</h2>
        <div className="cards-grid leaders-grid">
          <RushingLeadersCard selectedTeam={selectedTeam} includeMatchup={includeMatchup} />
          <PassingLeadersCard selectedTeam={selectedTeam} includeMatchup={includeMatchup} />
          <ReceivingLeadersCard selectedTeam={selectedTeam} includeMatchup={includeMatchup} />
        </div>
      </div>

      {/* System Status */}
      <div className="dashboard-section">
        <h2>System Status</h2>
        <div className="status-grid">
          <div className="dashboard-card">
            <h3>📊 Season Overview</h3>
            <div className="stat-row">
              <span>Current Week:</span>
              <span>{nflData?.currentWeek || currentWeek}</span>
            </div>
            <div className="stat-row">
              <span>Total Teams:</span>
              <span>{nflData?.totalTeams || 32}</span>
            </div>
            <div className="stat-row">
              <span>Total Players:</span>
              <span>{nflData?.totalPlayers || 0}</span>
            </div>
            <div className="stat-row">
              <span>Games Processed:</span>
              <span>{nflData?.totalGames || 0}</span>
            </div>
          </div>

          <div className="dashboard-card">
            <h3>🎯 API Integration</h3>
            <p>FootballAPI is running on port 9000</p>
            <div className="api-status">
              <div className="status-item">
                <span>TD Predictions:</span>
                <span className="status-ready">Available</span>
              </div>
              <div className="status-item">
                <span>Six-Component Scoring:</span>
                <span className="status-ready">Active</span>
              </div>
              <div className="status-item">
                <span>Player Analysis:</span>
                <span className="status-ready">Ready</span>
              </div>
            </div>
          </div>

          <div className="dashboard-card">
            <h3>⚙️ Data Quality</h3>
            {error && (
              <div className="error-message">
                <span>⚠️ Data Loading Error:</span>
                <span>{error}</span>
              </div>
            )}
            <div className="status-grid">
              <div className="status-item">
                <span>Teams Processed:</span>
                <span className="status-info">{nflData?.dataQuality?.teamsProcessed || 0}</span>
              </div>
              <div className="status-item">
                <span>Categories Processed:</span>
                <span className="status-info">{nflData?.dataQuality?.categoriesProcessed || 0}</span>
              </div>
              <div className="status-item">
                <span>Last Updated:</span>
                <span className="status-info">
                  {nflData?.dataQuality?.lastUpdated ? 
                    new Date(nflData.dataQuality.lastUpdated).toLocaleTimeString() : 
                    'Unknown'
                  }
                </span>
              </div>
              <div className="status-item">
                <span>Data Pipeline:</span>
                <span className={nflData?.totalPlayers > 0 ? "status-ready" : "status-pending"}>
                  {nflData?.totalPlayers > 0 ? "Active" : "Pending"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;