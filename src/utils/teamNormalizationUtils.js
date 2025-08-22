/**
 * Team normalization utilities for NFL
 * Handles team name variations and abbreviations
 */

// NFL team abbreviation mappings and variations
const NFL_TEAM_MAPPINGS = {
  // Standard abbreviations
  'ARI': ['ARI', 'ARIZONA', 'CARDINALS'],
  'ATL': ['ATL', 'ATLANTA', 'FALCONS'],
  'BAL': ['BAL', 'BALTIMORE', 'RAVENS'],
  'BUF': ['BUF', 'BUFFALO', 'BILLS'],
  'CAR': ['CAR', 'CAROLINA', 'PANTHERS'],
  'CHI': ['CHI', 'CHICAGO', 'BEARS'],
  'CIN': ['CIN', 'CINCINNATI', 'BENGALS'],
  'CLE': ['CLE', 'CLEVELAND', 'BROWNS'],
  'DAL': ['DAL', 'DALLAS', 'COWBOYS'],
  'DEN': ['DEN', 'DENVER', 'BRONCOS'],
  'DET': ['DET', 'DETROIT', 'LIONS'],
  'GB': ['GB', 'GREEN BAY', 'PACKERS', 'GNB'],
  'HOU': ['HOU', 'HOUSTON', 'TEXANS'],
  'IND': ['IND', 'INDIANAPOLIS', 'COLTS'],
  'JAX': ['JAX', 'JACKSONVILLE', 'JAGUARS', 'JAC'],
  'KC': ['KC', 'KANSAS CITY', 'CHIEFS', 'KAN'],
  'LV': ['LV', 'LAS VEGAS', 'RAIDERS', 'OAK', 'OAKLAND'],
  'LAC': ['LAC', 'LOS ANGELES CHARGERS', 'CHARGERS', 'SD', 'SAN DIEGO'],
  'LAR': ['LAR', 'LOS ANGELES RAMS', 'RAMS', 'STL', 'ST LOUIS'],
  'MIA': ['MIA', 'MIAMI', 'DOLPHINS'],
  'MIN': ['MIN', 'MINNESOTA', 'VIKINGS'],
  'NE': ['NE', 'NEW ENGLAND', 'PATRIOTS', 'NEP'],
  'NO': ['NO', 'NEW ORLEANS', 'SAINTS', 'NOR'],
  'NYG': ['NYG', 'NEW YORK GIANTS', 'GIANTS', 'NY GIANTS'],
  'NYJ': ['NYJ', 'NEW YORK JETS', 'JETS', 'NY JETS'],
  'PHI': ['PHI', 'PHILADELPHIA', 'EAGLES'],
  'PIT': ['PIT', 'PITTSBURGH', 'STEELERS'],
  'SF': ['SF', 'SAN FRANCISCO', '49ERS', 'NINERS'],
  'SEA': ['SEA', 'SEATTLE', 'SEAHAWKS'],
  'TB': ['TB', 'TAMPA BAY', 'BUCCANEERS', 'BUCS', 'TAM'],
  'TEN': ['TEN', 'TENNESSEE', 'TITANS'],
  'WAS': ['WAS', 'WASHINGTON', 'COMMANDERS', 'WSH']
};

// Create reverse mapping for quick lookups
const TEAM_LOOKUP = {};
Object.entries(NFL_TEAM_MAPPINGS).forEach(([abbr, variations]) => {
  variations.forEach(variation => {
    TEAM_LOOKUP[variation.toUpperCase()] = abbr;
  });
});

/**
 * Normalize team name/abbreviation to standard form
 * @param {string} teamName - Team name or abbreviation
 * @returns {string|null} Normalized team abbreviation or null if not found
 */
export const normalizeTeamName = (teamName) => {
  if (!teamName || typeof teamName !== 'string') return null;
  
  const normalized = teamName.trim().toUpperCase();
  return TEAM_LOOKUP[normalized] || null;
};

/**
 * Check if two team names/abbreviations refer to the same team
 * @param {string} team1 - First team name/abbreviation
 * @param {string} team2 - Second team name/abbreviation
 * @returns {boolean} True if teams match
 */
export const teamsMatch = (team1, team2) => {
  if (!team1 || !team2) return false;
  
  const normalized1 = normalizeTeamName(team1);
  const normalized2 = normalizeTeamName(team2);
  
  return normalized1 && normalized2 && normalized1 === normalized2;
};

/**
 * Get all variations of a team name
 * @param {string} teamName - Team name or abbreviation
 * @returns {Array<string>} Array of all team name variations
 */
export const getTeamVariations = (teamName) => {
  const normalized = normalizeTeamName(teamName);
  if (!normalized) return [];
  
  return NFL_TEAM_MAPPINGS[normalized] || [];
};

/**
 * Get standard team abbreviation
 * @param {string} teamName - Team name in any format
 * @returns {string|null} Standard 2-3 letter abbreviation
 */
export const getTeamAbbreviation = (teamName) => {
  return normalizeTeamName(teamName);
};

/**
 * Check if a string is a valid NFL team identifier
 * @param {string} teamName - Team name or abbreviation to validate
 * @returns {boolean} True if valid NFL team
 */
export const isValidNFLTeam = (teamName) => {
  return normalizeTeamName(teamName) !== null;
};

/**
 * Get full team name from abbreviation
 * @param {string} abbr - Team abbreviation
 * @param {Object} teamData - Team data object with full names
 * @returns {string} Full team name or abbreviation if not found
 */
export const getFullTeamName = (abbr, teamData = {}) => {
  const normalized = normalizeTeamName(abbr);
  if (!normalized) return abbr;
  
  // Try to get full name from team data
  if (teamData[normalized] && teamData[normalized].name) {
    return teamData[normalized].name;
  }
  
  // Fallback to common full names
  const fullNames = {
    'ARI': 'Arizona Cardinals',
    'ATL': 'Atlanta Falcons',
    'BAL': 'Baltimore Ravens',
    'BUF': 'Buffalo Bills',
    'CAR': 'Carolina Panthers',
    'CHI': 'Chicago Bears',
    'CIN': 'Cincinnati Bengals',
    'CLE': 'Cleveland Browns',
    'DAL': 'Dallas Cowboys',
    'DEN': 'Denver Broncos',
    'DET': 'Detroit Lions',
    'GB': 'Green Bay Packers',
    'HOU': 'Houston Texans',
    'IND': 'Indianapolis Colts',
    'JAX': 'Jacksonville Jaguars',
    'KC': 'Kansas City Chiefs',
    'LV': 'Las Vegas Raiders',
    'LAC': 'Los Angeles Chargers',
    'LAR': 'Los Angeles Rams',
    'MIA': 'Miami Dolphins',
    'MIN': 'Minnesota Vikings',
    'NE': 'New England Patriots',
    'NO': 'New Orleans Saints',
    'NYG': 'New York Giants',
    'NYJ': 'New York Jets',
    'PHI': 'Philadelphia Eagles',
    'PIT': 'Pittsburgh Steelers',
    'SF': 'San Francisco 49ers',
    'SEA': 'Seattle Seahawks',
    'TB': 'Tampa Bay Buccaneers',
    'TEN': 'Tennessee Titans',
    'WAS': 'Washington Commanders'
  };
  
  return fullNames[normalized] || normalized;
};