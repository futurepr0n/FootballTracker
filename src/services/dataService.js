/**
 * Data service for NFL Statistics Tracker
 * Adapted from Baseball dataService but for NFL weekly structure
 * Handles weekly NFL games instead of daily MLB games
 */

import { debugLog } from '../utils/debugConfig.js';

// Cache for loaded data to minimize file reads
const dataCache = {
  players: {},
  teams: null,
  games: {},
  weekRangeData: {},  // Cache for week range data
  multiGameData: {}   // Cache for multiple game history per player
};

// Default empty data structures
const DEFAULT_PLAYER_DATA = [];
const DEFAULT_GAME_DATA = [];

/**
 * Format date as string (YYYY-MM-DD)
 * @param {Date} date - Date object
 * @returns {string} Formatted date string
 */
export const formatDateString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Format date as display string (MM/DD)
 * @param {string} dateStr - Date string in YYYY-MM-DD format
 * @returns {string} Formatted date for display (MM/DD)
 */
export const formatDateForDisplay = (dateStr) => {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-');
  return `${month}/${day}`;
};

/**
 * Get week number from date for NFL season
 * @param {string} dateStr - Date string in YYYY-MM-DD format
 * @returns {number} NFL week number (1-22)
 */
export const getNFLWeekFromDate = (dateStr) => {
  const date = new Date(dateStr);
  const year = date.getFullYear();
  
  // NFL season typically starts first Thursday of September
  const seasonStart = new Date(year, 8, 7); // September 7th as baseline
  
  // Calculate week difference
  const diffTime = date.getTime() - seasonStart.getTime();
  const diffWeeks = Math.floor(diffTime / (1000 * 60 * 60 * 24 * 7));
  
  return Math.max(1, Math.min(22, diffWeeks + 1));
};

/**
 * Check if data file exists for a specific week
 * @param {number} week - NFL week number (1-22)
 * @param {number} season - NFL season year
 * @returns {Promise<boolean>} True if file exists, false otherwise
 */
export const checkWeekDataExists = async (week, season) => {
  try {
    // Construct the file path for weekly data
    const weekName = getWeekName(week);
    const filePath = `/data/${season}/${weekName}/${weekName}_${season}.json`;
    
    // Try to fetch the file head to check if it exists
    const response = await fetch(filePath, { method: 'HEAD' });
    return response.ok;
  } catch (error) {
    console.error(`Error checking if data exists for Week ${week}, ${season}:`, error);
    return false;
  }
};

/**
 * Get week name for file paths
 * @param {number} weekNum - Week number (1-22)
 * @returns {string} Week name for file paths
 */
export const getWeekName = (weekNum) => {
  if (weekNum >= 1 && weekNum <= 18) {
    return `week_${weekNum.toString().padStart(2, '0')}`;
  } else if (weekNum === 19) {
    return 'wildcard';
  } else if (weekNum === 20) {
    return 'divisional';
  } else if (weekNum === 21) {
    return 'conference';
  } else if (weekNum === 22) {
    return 'superbowl';
  }
  return `week_${weekNum.toString().padStart(2, '0')}`;
};

/**
 * Find closest available week with data
 * @param {number} week - Target week number
 * @param {number} season - Target season
 * @param {number} direction - Direction to search (-1 for past, 1 for future)
 * @param {number} maxAttempts - Maximum number of attempts
 * @returns {Promise<{week: number, season: number}|null>} Week/season with available data
 */
export const findClosestWeekWithData = async (week, season, direction = -1, maxAttempts = 10) => {
  let currentWeek = week;
  let currentSeason = season;
  let attempts = 0;
  
  while (attempts < maxAttempts) {
    // Move to next/previous week
    currentWeek += direction;
    
    // Handle season boundaries
    if (currentWeek < 1) {
      currentSeason--;
      currentWeek = 22; // Last week of previous season
    } else if (currentWeek > 22) {
      currentSeason++;
      currentWeek = 1; // First week of next season
    }
    
    // Check if data exists
    const exists = await checkWeekDataExists(currentWeek, currentSeason);
    if (exists) {
      return { week: currentWeek, season: currentSeason };
    }
    
    attempts++;
  }
  
  return null;
};

/**
 * Fetch player data for a specific week
 * @param {number} week - NFL week number
 * @param {number} season - NFL season year
 * @returns {Promise<Array>} Array of player data objects
 */
export const fetchPlayerData = async (week, season) => {
  try {
    const cacheKey = `${season}_${week}`;
    
    // Check cache first
    if (dataCache.players[cacheKey]) {
      debugLog(`Using cached player data for Week ${week}, ${season}`);
      return dataCache.players[cacheKey];
    }

    // Check if data exists for this week
    const dataExists = await checkWeekDataExists(week, season);
    if (!dataExists) {
      debugLog(`No data found for Week ${week}, ${season}. Looking for closest week.`);
      
      // Try to find closest available week
      const closestWeek = await findClosestWeekWithData(week, season);
      if (closestWeek) {
        debugLog(`Using closest available data: Week ${closestWeek.week}, ${closestWeek.season}`);
        return fetchPlayerData(closestWeek.week, closestWeek.season);
      } else {
        debugLog(`No data found within search range for Week ${week}, ${season}`);
        return DEFAULT_PLAYER_DATA;
      }
    }

    // Construct file path
    const weekName = getWeekName(week);
    const filePath = `/data/${season}/${weekName}/${weekName}_${season}.json`;
    
    debugLog(`Fetching player data from: ${filePath}`);
    
    const response = await fetch(filePath);
    if (!response.ok) {
      throw new Error(`Failed to fetch player data: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    // Extract players from the data structure
    let players = [];
    if (data.players) {
      players = data.players;
    } else if (Array.isArray(data)) {
      players = data;
    } else if (data.games && Array.isArray(data.games)) {
      // Extract players from games
      players = data.games.flatMap(game => [
        ...(game.homeTeam?.players || []),
        ...(game.awayTeam?.players || [])
      ]);
    }
    
    // Cache the result
    dataCache.players[cacheKey] = players;
    
    debugLog(`Successfully loaded ${players.length} players for Week ${week}, ${season}`);
    return players;
    
  } catch (error) {
    console.error(`Error fetching player data for Week ${week}, ${season}:`, error);
    return DEFAULT_PLAYER_DATA;
  }
};

/**
 * Fetch game data for a specific week
 * @param {number} week - NFL week number
 * @param {number} season - NFL season year
 * @returns {Promise<Array>} Array of game data objects
 */
export const fetchGameData = async (week, season) => {
  try {
    const cacheKey = `${season}_${week}`;
    
    // Check cache first
    if (dataCache.games[cacheKey]) {
      debugLog(`Using cached game data for Week ${week}, ${season}`);
      return dataCache.games[cacheKey];
    }

    // Check if data exists for this week
    const dataExists = await checkWeekDataExists(week, season);
    if (!dataExists) {
      debugLog(`No game data found for Week ${week}, ${season}`);
      return DEFAULT_GAME_DATA;
    }

    // Construct file path
    const weekName = getWeekName(week);
    const filePath = `/data/${season}/${weekName}/${weekName}_${season}.json`;
    
    debugLog(`Fetching game data from: ${filePath}`);
    
    const response = await fetch(filePath);
    if (!response.ok) {
      throw new Error(`Failed to fetch game data: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    // Extract games from the data structure
    let games = [];
    if (data.games && Array.isArray(data.games)) {
      games = data.games;
    } else if (Array.isArray(data)) {
      games = data;
    }
    
    // Cache the result
    dataCache.games[cacheKey] = games;
    
    debugLog(`Successfully loaded ${games.length} games for Week ${week}, ${season}`);
    return games;
    
  } catch (error) {
    console.error(`Error fetching game data for Week ${week}, ${season}:`, error);
    return DEFAULT_GAME_DATA;
  }
};

/**
 * Fetch NFL team data
 * @returns {Promise<Object>} Object containing team information
 */
export const fetchTeamData = async () => {
  try {
    // Check cache first
    if (dataCache.teams) {
      debugLog('Using cached team data');
      return dataCache.teams;
    }

    debugLog('Fetching NFL team data from: /data/stats/nfl_teams.json');
    
    const response = await fetch('/data/stats/nfl_teams.json');
    if (!response.ok) {
      throw new Error(`Failed to fetch team data: ${response.statusText}`);
    }
    
    const teams = await response.json();
    
    // Cache the result
    dataCache.teams = teams;
    
    debugLog(`Successfully loaded ${Object.keys(teams).length} NFL teams`);
    return teams;
    
  } catch (error) {
    console.error('Error fetching team data:', error);
    return {};
  }
};

/**
 * Fetch roster data
 * @returns {Promise<Array>} Array of roster information
 */
export const fetchRosterData = async () => {
  try {
    debugLog('Fetching roster data from: /data/rosters.json');
    
    const response = await fetch('/data/rosters.json');
    if (!response.ok) {
      throw new Error(`Failed to fetch roster data: ${response.statusText}`);
    }
    
    const roster = await response.json();
    debugLog(`Successfully loaded roster data with ${roster.length} players`);
    return roster;
    
  } catch (error) {
    console.error('Error fetching roster data:', error);
    return [];
  }
};

/**
 * Fetch player data for a range of weeks
 * @param {number} startWeek - Starting week number
 * @param {number} endWeek - Ending week number  
 * @param {number} season - NFL season year
 * @returns {Promise<Array>} Combined player data from multiple weeks
 */
export const fetchPlayerDataForWeekRange = async (startWeek, endWeek, season) => {
  try {
    const cacheKey = `${season}_${startWeek}_${endWeek}`;
    
    // Check cache first
    if (dataCache.weekRangeData[cacheKey]) {
      debugLog(`Using cached week range data for Weeks ${startWeek}-${endWeek}, ${season}`);
      return dataCache.weekRangeData[cacheKey];
    }

    const allPlayers = [];
    
    for (let week = startWeek; week <= endWeek; week++) {
      const weekPlayers = await fetchPlayerData(week, season);
      allPlayers.push(...weekPlayers);
    }
    
    // Cache the result
    dataCache.weekRangeData[cacheKey] = allPlayers;
    
    debugLog(`Successfully loaded ${allPlayers.length} players for week range ${startWeek}-${endWeek}, ${season}`);
    return allPlayers;
    
  } catch (error) {
    console.error(`Error fetching player data for week range ${startWeek}-${endWeek}, ${season}:`, error);
    return [];
  }
};

/**
 * Clear data cache (useful for refreshing data)
 */
export const clearDataCache = () => {
  Object.keys(dataCache).forEach(key => {
    if (typeof dataCache[key] === 'object' && dataCache[key] !== null) {
      if (Array.isArray(dataCache[key])) {
        dataCache[key] = [];
      } else {
        dataCache[key] = {};
      }
    } else {
      dataCache[key] = null;
    }
  });
  debugLog('Data cache cleared');
};

/**
 * Get cache statistics for debugging
 * @returns {Object} Cache statistics
 */
export const getCacheStats = () => {
  return {
    playerCacheSize: Object.keys(dataCache.players).length,
    gamesCacheSize: Object.keys(dataCache.games).length,
    weekRangeCacheSize: Object.keys(dataCache.weekRangeData).length,
    teamsLoaded: dataCache.teams !== null
  };
};