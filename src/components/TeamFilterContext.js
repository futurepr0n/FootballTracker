import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { usePlayerScratchpad } from '../contexts/PlayerScratchpadContext';
import { teamsMatch } from '../utils/teamNormalizationUtils';

// Create the context
const TeamFilterContext = createContext();

/**
 * TeamFilterProvider - Context provider for team filtering functionality
 * Adapted for NFL team filtering with same functionality as baseball version
 */
export function TeamFilterProvider({ children, teamData, gameData }) {
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [includeMatchup, setIncludeMatchup] = useState(false);
  const [matchupTeam, setMatchupTeam] = useState(null);
  
  // Access scratchpad context for filtering integration
  const scratchpadContext = usePlayerScratchpad();

  // Create a map of team codes to roster players for quick lookups
  const [teamRosterMap, setTeamRosterMap] = useState({});
  
  // Find the matchup team for the selected team
  useEffect(() => {
    if (selectedTeam) {
      // Find a game where the selected team is playing
      const teamGame = gameData.find(game => 
        game.homeTeam === selectedTeam || game.awayTeam === selectedTeam
      );
      
      if (teamGame) {
        // Set the opponent team
        const opponent = teamGame.homeTeam === selectedTeam 
          ? teamGame.awayTeam 
          : teamGame.homeTeam;
        
        setMatchupTeam(opponent);
      } else {
        setMatchupTeam(null);
      }
    } else {
      setMatchupTeam(null);
      setIncludeMatchup(false);
    }
  }, [selectedTeam, gameData]);

  // Load roster data to map players to teams
  useEffect(() => {
    const loadRosterData = async () => {
      try {
        // Load NFL roster data
        const response = await fetch('/data/rosters.json');
        if (response.ok) {
          const rosterData = await response.json();
          
          // Create a map of team codes to player names for quick lookups
          const rosterMap = {};
          
          rosterData.forEach(player => {
            if (player.team) {
              if (!rosterMap[player.team]) {
                rosterMap[player.team] = [];
              }
              rosterMap[player.team].push(player.name.toLowerCase());
            }
          });
          
          setTeamRosterMap(rosterMap);
        }
      } catch (error) {
        console.error('Error loading NFL roster data:', error);
      }
    };
    
    loadRosterData();
  }, []);
  
  // Toggle matchup inclusion
  const toggleMatchup = useCallback(() => {
    setIncludeMatchup(prev => !prev);
  }, []);

  // Clear team filter
  const clearTeamFilter = useCallback(() => {
    setSelectedTeam(null);
    setIncludeMatchup(false);
    setMatchupTeam(null);
  }, []);

  /**
   * Determine if a player should be included based on current filters
   * @param {Object} player - Player object with team information
   * @returns {boolean} True if player should be included
   */
  const shouldIncludePlayer = useCallback((player) => {
    if (!selectedTeam) return true; // No filter applied
    
    // Get player's team from various possible fields
    const playerTeam = player.team || player.Team || player.teamAbbr;
    
    if (!playerTeam) return false; // No team information
    
    // Direct team match
    if (teamsMatch(playerTeam, selectedTeam)) {
      return true;
    }
    
    // Check roster-based team assignment
    if (teamRosterMap[selectedTeam]) {
      const playerName = (player.name || player.Name || '').toLowerCase();
      if (teamRosterMap[selectedTeam].includes(playerName)) {
        return true;
      }
    }
    
    // If matchup is included, also check opponent team
    if (includeMatchup && matchupTeam) {
      if (teamsMatch(playerTeam, matchupTeam)) {
        return true;
      }
      
      // Check roster-based team assignment for matchup team
      if (teamRosterMap[matchupTeam]) {
        const playerName = (player.name || player.Name || '').toLowerCase();
        if (teamRosterMap[matchupTeam].includes(playerName)) {
          return true;
        }
      }
    }
    
    return false;
  }, [selectedTeam, includeMatchup, matchupTeam, teamRosterMap]);

  /**
   * Determine if a game should be included based on current filters
   * @param {Object} game - Game object with team information  
   * @returns {boolean} True if game should be included
   */
  const shouldIncludeGame = useCallback((game) => {
    if (!selectedTeam) return true; // No filter applied
    
    // Check if selected team is in this game
    return teamsMatch(game.homeTeam, selectedTeam) || 
           teamsMatch(game.awayTeam, selectedTeam);
  }, [selectedTeam]);

  /**
   * Get filtered list of players based on current filters
   * @param {Array} players - Array of player objects
   * @returns {Array} Filtered array of players
   */
  const getFilteredPlayers = useCallback((players) => {
    if (!players || !Array.isArray(players)) return [];
    return players.filter(shouldIncludePlayer);
  }, [shouldIncludePlayer]);

  /**
   * Get filtered list of games based on current filters
   * @param {Array} games - Array of game objects
   * @returns {Array} Filtered array of games  
   */
  const getFilteredGames = useCallback((games) => {
    if (!games || !Array.isArray(games)) return [];
    return games.filter(shouldIncludeGame);
  }, [shouldIncludeGame]);

  /**
   * Get display information for current filter state
   * @returns {Object} Filter display information
   */
  const getFilterInfo = useCallback(() => {
    if (!selectedTeam) {
      return {
        isFiltering: false,
        displayText: 'All Teams',
        selectedTeamName: null,
        matchupTeamName: null
      };
    }

    const selectedTeamName = teamData[selectedTeam]?.name || selectedTeam;
    const matchupTeamName = matchupTeam ? (teamData[matchupTeam]?.name || matchupTeam) : null;
    
    let displayText = selectedTeamName;
    if (includeMatchup && matchupTeamName) {
      displayText += ` vs ${matchupTeamName}`;
    }

    return {
      isFiltering: true,
      displayText,
      selectedTeamName,
      matchupTeamName,
      includeMatchup
    };
  }, [selectedTeam, includeMatchup, matchupTeam, teamData]);

  // Context value
  const value = {
    // State
    selectedTeam,
    includeMatchup,
    matchupTeam,
    teamRosterMap,
    
    // Actions
    setSelectedTeam,
    setIncludeMatchup,
    toggleMatchup,
    clearTeamFilter,
    
    // Filters
    shouldIncludePlayer,
    shouldIncludeGame,
    getFilteredPlayers,
    getFilteredGames,
    
    // Info
    getFilterInfo,
    
    // Integration with scratchpad
    scratchpadContext
  };

  return (
    <TeamFilterContext.Provider value={value}>
      {children}
    </TeamFilterContext.Provider>
  );
}

/**
 * Custom hook to use team filter context
 * @returns {Object} Team filter context value
 */
export function useTeamFilter() {
  const context = useContext(TeamFilterContext);
  if (!context) {
    throw new Error('useTeamFilter must be used within a TeamFilterProvider');
  }
  return context;
}