/**
 * NFL Schedule Generator
 * 
 * Creates and maintains the authoritative list of NFL game schedules for the season.
 * Similar to BaseballTracker's generateMasterSchedule.js but adapted for NFL weekly structure.
 * Fetches schedule data from ESPN NFL endpoints for upcoming games.
 */

const fs = require('fs').promises;
const path = require('path');

class NFLScheduleGenerator {
  constructor() {
    this.currentYear = new Date().getFullYear();
    this.scheduleBasePath = path.join(__dirname, '../../public/data/schedules');
  }

  /**
   * Generate complete preseason schedule from ESPN
   */
  async generatePreseasonSchedule() {
    try {
      console.log(`🏈 Generating NFL preseason schedule for ${this.currentYear}...`);
      
      const allGames = [];
      
      // ESPN NFL preseason weeks (seasontype=1)
      for (let week = 1; week <= 4; week++) {
        console.log(`📡 Fetching preseason week ${week}...`);
        const weekGames = await this.fetchWeekSchedule(week, 1); // seasontype 1 = preseason
        allGames.push(...weekGames);
      }
      
      console.log(`✅ Found ${allGames.length} total preseason games`);
      
      // Organize games by week for easy filtering
      const gamesByWeek = this.organizeGamesByWeek(allGames);
      
      // Save complete schedule
      await this.saveScheduleData('preseason', gamesByWeek);
      
      return gamesByWeek;
      
    } catch (error) {
      console.error('❌ Error generating preseason schedule:', error);
      throw error;
    }
  }

  /**
   * Generate regular season schedule from ESPN
   */
  async generateRegularSeasonSchedule() {
    try {
      console.log(`🏈 Generating NFL regular season schedule for ${this.currentYear}...`);
      
      const allGames = [];
      
      // ESPN NFL regular season weeks (seasontype=2)
      for (let week = 1; week <= 18; week++) {
        console.log(`📡 Fetching regular season week ${week}...`);
        const weekGames = await this.fetchWeekSchedule(week, 2); // seasontype 2 = regular
        allGames.push(...weekGames);
      }
      
      console.log(`✅ Found ${allGames.length} total regular season games`);
      
      // Organize games by week
      const gamesByWeek = this.organizeGamesByWeek(allGames);
      
      // Save complete schedule
      await this.saveScheduleData('regular', gamesByWeek);
      
      return gamesByWeek;
      
    } catch (error) {
      console.error('❌ Error generating regular season schedule:', error);
      throw error;
    }
  }

  /**
   * Fetch schedule data for a specific week from ESPN
   */
  async fetchWeekSchedule(week, seasonType) {
    try {
      const url = `https://www.espn.com/nfl/schedule/_/week/${week}/year/${this.currentYear}/seasontype/${seasonType}`;
      console.log(`🔍 Fetching: ${url}`);
      
      const response = await fetch(url);
      if (!response.ok) {
        console.warn(`⚠️ Failed to fetch week ${week} (${response.status}): ${response.statusText}`);
        return [];
      }
      
      const html = await response.text();
      const games = this.parseESPNSchedulePage(html, week, seasonType);
      
      console.log(`   📅 Found ${games.length} games for week ${week}`);
      return games;
      
    } catch (error) {
      console.error(`❌ Error fetching week ${week}:`, error);
      return [];
    }
  }

  /**
   * Parse ESPN schedule HTML to extract game information
   */
  parseESPNSchedulePage(html, week, seasonType) {
    const games = [];
    
    try {
      // Look for game data in script tags or structured data
      // ESPN often has JSON data embedded in script tags
      const gameDataRegex = /window\['__espnfitt__'\]\s*=\s*({.*?});/s;
      const scriptMatch = html.match(gameDataRegex);
      
      if (scriptMatch) {
        try {
          const gameData = JSON.parse(scriptMatch[1]);
          // Extract games from the embedded JSON structure
          return this.extractGamesFromESPNData(gameData, week, seasonType);
        } catch (parseError) {
          console.warn('Failed to parse embedded ESPN data, trying HTML parsing...');
        }
      }
      
      // Fallback to HTML parsing if JSON extraction fails
      return this.parseESPNScheduleHTML(html, week, seasonType);
      
    } catch (error) {
      console.error('Error parsing ESPN schedule page:', error);
      return [];
    }
  }

  /**
   * Extract games from ESPN's embedded JSON data structure
   */
  extractGamesFromESPNData(data, week, seasonType) {
    const games = [];
    
    try {
      // ESPN's data structure varies, but usually has events or games array
      const events = data.events || data.games || [];
      
      for (const event of events) {
        if (event.competitions && event.competitions.length > 0) {
          const competition = event.competitions[0];
          const competitors = competition.competitors || [];
          
          if (competitors.length >= 2) {
            const homeTeam = competitors.find(c => c.homeAway === 'home');
            const awayTeam = competitors.find(c => c.homeAway === 'away');
            
            const game = {
              game_id: event.id,
              week: week,
              season_type: seasonType,
              game_date: event.date ? event.date.split('T')[0] : null,
              game_time: this.formatGameTime(event.date),
              home_team: homeTeam ? this.getTeamAbbreviation(homeTeam.team) : 'TBD',
              away_team: awayTeam ? this.getTeamAbbreviation(awayTeam.team) : 'TBD',
              home_score: homeTeam ? homeTeam.score : null,
              away_score: awayTeam ? awayTeam.score : null,
              status: competition.status ? competition.status.type.description : 'Scheduled',
              venue: competition.venue ? competition.venue.fullName : 'TBD Stadium'
            };
            
            games.push(game);
          }
        }
      }
      
    } catch (error) {
      console.error('Error extracting games from ESPN data:', error);
    }
    
    return games;
  }

  /**
   * Fallback HTML parsing for ESPN schedule page
   */
  parseESPNScheduleHTML(html, week, seasonType) {
    const games = [];
    
    // This is a simplified fallback - would need more robust HTML parsing
    // for production use. ESPN's HTML structure can be complex and change.
    
    console.log(`⚠️ Using fallback HTML parsing for week ${week} (${games.length} games found)`);
    return games;
  }

  /**
   * Get team abbreviation from ESPN team data
   */
  getTeamAbbreviation(team) {
    if (!team) return 'TBD';
    
    // ESPN team object usually has abbreviation
    return team.abbreviation || team.abbrev || team.displayName || 'TBD';
  }

  /**
   * Format game time from ISO string
   */
  formatGameTime(dateString) {
    if (!dateString) return 'TBD';
    
    try {
      const date = new Date(dateString);
      return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short'
      });
    } catch (error) {
      return 'TBD';
    }
  }

  /**
   * Organize games by week for easy filtering
   */
  organizeGamesByWeek(allGames) {
    const gamesByWeek = {};
    
    for (const game of allGames) {
      const week = game.week;
      if (!gamesByWeek[week]) {
        gamesByWeek[week] = [];
      }
      gamesByWeek[week].push(game);
    }
    
    // Sort games within each week by date/time
    for (const week in gamesByWeek) {
      gamesByWeek[week].sort((a, b) => {
        if (a.game_date && b.game_date) {
          return new Date(a.game_date) - new Date(b.game_date);
        }
        return 0;
      });
    }
    
    return gamesByWeek;
  }

  /**
   * Save schedule data to JSON files
   */
  async saveScheduleData(seasonType, gamesByWeek) {
    try {
      // Ensure schedules directory exists
      await fs.mkdir(this.scheduleBasePath, { recursive: true });
      
      const filename = `nfl_${seasonType}_schedule_${this.currentYear}.json`;
      const filepath = path.join(this.scheduleBasePath, filename);
      
      const scheduleData = {
        generated_at: new Date().toISOString(),
        season: this.currentYear,
        season_type: seasonType,
        total_weeks: Object.keys(gamesByWeek).length,
        total_games: Object.values(gamesByWeek).reduce((sum, week) => sum + week.length, 0),
        games_by_week: gamesByWeek
      };
      
      await fs.writeFile(filepath, JSON.stringify(scheduleData, null, 2));
      console.log(`💾 Schedule saved: ${filename}`);
      
      // Also save a latest version for easy access
      const latestFilename = `nfl_${seasonType}_schedule_latest.json`;
      const latestFilepath = path.join(this.scheduleBasePath, latestFilename);
      await fs.writeFile(latestFilepath, JSON.stringify(scheduleData, null, 2));
      
    } catch (error) {
      console.error('Error saving schedule data:', error);
      throw error;
    }
  }

  /**
   * Load existing schedule data
   */
  async loadScheduleData(seasonType) {
    try {
      const filename = `nfl_${seasonType}_schedule_latest.json`;
      const filepath = path.join(this.scheduleBasePath, filename);
      
      const data = await fs.readFile(filepath, 'utf8');
      return JSON.parse(data);
      
    } catch (error) {
      console.log(`No existing ${seasonType} schedule found, will generate new one`);
      return null;
    }
  }

  /**
   * Check if schedule data needs updating
   */
  shouldUpdateSchedule(scheduleData) {
    if (!scheduleData) return true;
    
    const generatedAt = new Date(scheduleData.generated_at);
    const now = new Date();
    const hoursSinceUpdate = (now - generatedAt) / (1000 * 60 * 60);
    
    // Update if older than 24 hours
    return hoursSinceUpdate > 24;
  }

  /**
   * Generate or update all NFL schedules
   */
  async generateAllSchedules() {
    try {
      console.log('🏈 Starting NFL schedule generation...');
      
      // Generate preseason schedule
      const preseasonData = await this.loadScheduleData('preseason');
      if (this.shouldUpdateSchedule(preseasonData)) {
        await this.generatePreseasonSchedule();
      } else {
        console.log('✅ Preseason schedule is up to date');
      }
      
      // Generate regular season schedule  
      const regularData = await this.loadScheduleData('regular');
      if (this.shouldUpdateSchedule(regularData)) {
        await this.generateRegularSeasonSchedule();
      } else {
        console.log('✅ Regular season schedule is up to date');
      }
      
      console.log('🎉 NFL schedule generation complete!');
      
    } catch (error) {
      console.error('❌ Error generating NFL schedules:', error);
      throw error;
    }
  }
}

// CLI usage
if (require.main === module) {
  const generator = new NFLScheduleGenerator();
  
  const command = process.argv[2] || 'all';
  
  switch (command) {
    case 'preseason':
      generator.generatePreseasonSchedule().catch(console.error);
      break;
    case 'regular':
      generator.generateRegularSeasonSchedule().catch(console.error);
      break;
    case 'all':
    default:
      generator.generateAllSchedules().catch(console.error);
      break;
  }
}

module.exports = NFLScheduleGenerator;