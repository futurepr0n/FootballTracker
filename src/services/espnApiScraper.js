/**
 * ESPN API Schedule Scraper
 * 
 * Directly uses ESPN's API to get complete NFL schedule data
 * Much more reliable than HTML scraping
 */

const fs = require('fs').promises;
const path = require('path');

class ESPNApiScraper {
  constructor() {
    this.currentYear = new Date().getFullYear();
    this.scheduleBasePath = path.join(__dirname, '../../public/data/schedules');
    this.baseUrl = 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard';
  }

  /**
   * Generate complete NFL schedule from ESPN API
   */
  async generateCompleteSchedule() {
    try {
      console.log(`🏈 Generating complete 2025 NFL schedule from ESPN API...`);
      
      // Generate preseason schedule
      const preseasonGames = await this.generatePreseasonFromAPI();
      await this.saveScheduleData('preseason', preseasonGames);
      
      // Generate regular season schedule
      const regularGames = await this.generateRegularSeasonFromAPI();
      await this.saveScheduleData('regular', regularGames);
      
      console.log('🎉 Complete NFL schedule generation finished!');
      
    } catch (error) {
      console.error('❌ Error generating complete schedule:', error);
      throw error;
    }
  }

  /**
   * Generate preseason schedule from ESPN API
   */
  async generatePreseasonFromAPI() {
    console.log('📡 Fetching preseason schedule from ESPN API...');
    
    const allGames = [];
    
    // Fetch all 4 preseason weeks using week-based API
    for (let week = 1; week <= 4; week++) {
      console.log(`   📅 Fetching preseason week ${week}...`);
      
      // Use ESPN's week-based API endpoint for complete week schedules
      const weekGames = await this.fetchWeekGames(week, 1); // seasontype 1 = preseason
      
      // Add week info to each game
      weekGames.forEach(game => {
        game.week = week;
        game.season_type = 1;
      });
      
      allGames.push(...weekGames);
      
      // Add small delay to avoid overwhelming ESPN's servers
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    const gamesByWeek = this.organizeGamesByWeek(allGames);
    console.log(`✅ Generated preseason schedule: ${allGames.length} games across ${Object.keys(gamesByWeek).length} weeks`);
    
    return gamesByWeek;
  }

  /**
   * Generate regular season schedule from ESPN API
   */
  async generateRegularSeasonFromAPI() {
    console.log('📡 Fetching regular season schedule from ESPN API...');
    
    const allGames = [];
    
    // Try the ESPN week-based API for complete schedules
    for (let week = 1; week <= 18; week++) {
      console.log(`   📅 Fetching regular season week ${week}...`);
      
      // Use ESPN's week-based API endpoint which should return all games for the week
      const weekGames = await this.fetchWeekGames(week, 2); // seasontype 2 = regular
      
      // Add week info to each game
      weekGames.forEach(game => {
        game.week = week;
        game.season_type = 2;
      });
      
      allGames.push(...weekGames);
      
      // Add small delay to avoid overwhelming ESPN's servers
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    const gamesByWeek = this.organizeGamesByWeek(allGames);
    console.log(`✅ Generated regular season schedule: ${allGames.length} games across ${Object.keys(gamesByWeek).length} weeks`);
    
    return gamesByWeek;
  }

  /**
   * Fetch games for a specific week from ESPN API (more complete than date-based)
   */
  async fetchWeekGames(week, seasonType) {
    try {
      // ESPN's week-based scoreboard API - should return all games for the week
      const url = `${this.baseUrl}?week=${week}&seasontype=${seasonType}&year=${this.currentYear}`;
      
      console.log(`      🔍 Fetching week ${week}: ${url}`);
      
      const response = await fetch(url);
      if (!response.ok) {
        console.warn(`⚠️ No games found for week ${week} (${response.status})`);
        return [];
      }
      
      const data = await response.json();
      const games = [];
      
      if (data.events) {
        for (const event of data.events) {
          const game = this.parseESPNGame(event);
          if (game) {
            games.push(game);
          }
        }
      }
      
      console.log(`      📊 Found ${games.length} games for week ${week}`);
      return games;
      
    } catch (error) {
      console.error(`❌ Error fetching week ${week}:`, error);
      return [];
    }
  }

  /**
   * Fetch games for a specific date from ESPN API
   */
  async fetchGamesForDate(date, seasonType) {
    try {
      const url = `${this.baseUrl}?dates=${date.replace(/-/g, '')}&seasontype=${seasonType}`;
      
      const response = await fetch(url);
      if (!response.ok) {
        console.warn(`⚠️ No games found for ${date} (${response.status})`);
        return [];
      }
      
      const data = await response.json();
      const games = [];
      
      if (data.events) {
        for (const event of data.events) {
          const game = this.parseESPNGame(event);
          if (game) {
            games.push(game);
          }
        }
      }
      
      return games;
      
    } catch (error) {
      console.error(`❌ Error fetching games for ${date}:`, error);
      return [];
    }
  }

  /**
   * Parse ESPN game event into our format
   */
  parseESPNGame(event) {
    try {
      if (!event.competitions || event.competitions.length === 0) {
        return null;
      }
      
      const competition = event.competitions[0];
      const competitors = competition.competitors || [];
      
      if (competitors.length < 2) {
        return null;
      }
      
      const homeTeam = competitors.find(c => c.homeAway === 'home');
      const awayTeam = competitors.find(c => c.homeAway === 'away');
      
      if (!homeTeam || !awayTeam) {
        return null;
      }
      
      // Parse the date/time properly for Eastern Time
      const gameDateTime = this.parseESPNDateTime(event.date);
      
      const game = {
        game_id: event.id,
        game_date: gameDateTime.date,
        game_time: gameDateTime.time,
        home_team: homeTeam.team.abbreviation,
        away_team: awayTeam.team.abbreviation,
        home_score: homeTeam.score || null,
        away_score: awayTeam.score || null,
        status: competition.status?.type?.description || 'Scheduled',
        venue: competition.venue?.fullName || 'TBD Stadium'
      };
      
      return game;
      
    } catch (error) {
      console.error('Error parsing ESPN game:', error);
      return null;
    }
  }

  /**
   * Parse ESPN date/time properly for Eastern Time Zone
   */
  parseESPNDateTime(dateString) {
    if (!dateString) {
      return { date: null, time: 'TBD' };
    }
    
    try {
      // ESPN provides UTC timestamps (e.g., "2025-09-05T00:20Z")
      const utcDate = new Date(dateString);
      
      // Convert to Eastern Time using proper timezone handling
      const easternDate = new Date(utcDate.toLocaleString("en-US", {timeZone: "America/New_York"}));
      
      // Format date in YYYY-MM-DD format using Eastern Time
      const year = easternDate.getFullYear();
      const month = String(easternDate.getMonth() + 1).padStart(2, '0');
      const day = String(easternDate.getDate()).padStart(2, '0');
      const formattedDate = `${year}-${month}-${day}`;
      
      // Format time in 12-hour format with timezone
      const timeOptions = {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZone: 'America/New_York'
      };
      
      const formattedTime = utcDate.toLocaleTimeString('en-US', timeOptions) + ' EDT';
      
      return {
        date: formattedDate,
        time: formattedTime
      };
      
    } catch (error) {
      console.error('Error parsing ESPN date/time:', error);
      return { date: null, time: 'TBD' };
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
      console.log(`💾 Schedule saved: ${filename} (${scheduleData.total_games} games)`);
      
      // Also save a latest version for easy access
      const latestFilename = `nfl_${seasonType}_schedule_latest.json`;
      const latestFilepath = path.join(this.scheduleBasePath, latestFilename);
      await fs.writeFile(latestFilepath, JSON.stringify(scheduleData, null, 2));
      
    } catch (error) {
      console.error('Error saving schedule data:', error);
      throw error;
    }
  }
}

// CLI usage
if (require.main === module) {
  const scraper = new ESPNApiScraper();
  
  scraper.generateCompleteSchedule()
    .then(() => {
      console.log('🎉 NFL schedule generation complete!');
      process.exit(0);
    })
    .catch(error => {
      console.error('❌ Failed to generate NFL schedule:', error);
      process.exit(1);
    });
}

module.exports = ESPNApiScraper;