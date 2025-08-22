/**
 * NFL Master Schedule Generator
 * 
 * Creates and maintains the authoritative list of NFL game weeks for the season.
 * This eliminates wasted requests and ensures complete coverage of all actual game weeks.
 * Adapted from BaseballTracker's generateMasterSchedule.js for NFL weekly structure.
 */

const fs = require('fs').promises;
const path = require('path');

class NFLMasterScheduleGenerator {
  constructor() {
    this.currentYear = new Date().getFullYear();
    this.scheduleFilePath = path.join(__dirname, '../../public/data', `nfl_season_weeks_${this.currentYear}.json`);
    this.backupFilePath = path.join(__dirname, '../../public/data', `nfl_season_weeks_${this.currentYear}_backup.json`);
  }

  /**
   * Generate complete NFL season schedule from ESPN API
   */
  async generateFullSeasonSchedule() {
    try {
      console.log(`🏈 Generating NFL master schedule for ${this.currentYear} season...`);
      
      // NFL season structure: Preseason (weeks 1-4), Regular Season (weeks 1-18), Playoffs (weeks 19-22)
      const gameWeeks = new Set();
      
      // Check current date to determine which weeks to include
      const now = new Date();
      const currentMonth = now.getMonth() + 1; // January = 1, December = 12
      
      // NFL season spans two calendar years (Aug Year -> Feb Year+1)
      let seasonYear = this.currentYear;
      if (currentMonth <= 2) {
        // January/February - we're in the playoff portion of the season that started last year
        seasonYear = this.currentYear - 1;
      }
      
      console.log(`📡 Fetching NFL schedule for ${seasonYear} season from ESPN...`);
      
      // Fetch schedule data from ESPN NFL API
      // ESPN uses different year parameter - the year the season started
      const scheduleUrl = `https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard`;
      
      // Try to fetch current week first to understand ESPN's structure
      const response = await fetch(scheduleUrl);
      
      if (!response.ok) {
        throw new Error(`ESPN NFL API failed: ${response.status} ${response.statusText}`);
      }
      
      const scheduleData = await response.json();
      
      // Extract season information from ESPN response
      let seasonType = 1; // Default to preseason
      let currentWeek = 1;
      
      if (scheduleData.season) {
        seasonType = scheduleData.season.type;
        currentWeek = scheduleData.week?.number || 1;
        
        console.log(`📅 ESPN Season Type: ${seasonType}, Current Week: ${currentWeek}`);
        console.log(`📅 Season Types: 1=Preseason, 2=Regular Season, 3=Playoffs`);
      }
      
      // Generate week ranges based on NFL structure
      const weekRanges = this.generateNFLWeekRanges(seasonYear, currentMonth);
      
      // Add weeks to our set based on current progress
      weekRanges.forEach(weekInfo => {
        gameWeeks.add(weekInfo);
      });
      
      // Convert to sorted array
      const sortedGameWeeks = Array.from(gameWeeks).sort((a, b) => {
        // Sort by season type first, then by week number
        if (a.seasonType !== b.seasonType) {
          return a.seasonType - b.seasonType;
        }
        return a.week - b.week;
      });
      
      console.log(`📅 Generated ${sortedGameWeeks.length} game weeks for ${seasonYear} NFL season`);
      console.log(`📅 Season range: Week ${sortedGameWeeks[0]?.week} (${this.getSeasonTypeName(sortedGameWeeks[0]?.seasonType)}) to Week ${sortedGameWeeks[sortedGameWeeks.length - 1]?.week} (${this.getSeasonTypeName(sortedGameWeeks[sortedGameWeeks.length - 1]?.seasonType)})`);
      
      // Save master schedule
      await this.saveMasterSchedule(sortedGameWeeks, seasonYear);
      
      return sortedGameWeeks;
    } catch (error) {
      console.error('❌ Error generating NFL master schedule:', error);
      
      // Try to generate from existing data as fallback
      console.log('🔄 Attempting to generate schedule from existing data files...');
      return await this.generateFromExistingData();
    }
  }

  /**
   * Generate NFL week ranges based on season year and current month
   */
  generateNFLWeekRanges(seasonYear, currentMonth) {
    const weekRanges = [];
    
    // Preseason (August) - 4 weeks
    // Only include if we're in the right time frame
    if (currentMonth >= 8 || currentMonth <= 2) {
      for (let week = 1; week <= 4; week++) {
        weekRanges.push({
          seasonType: 1, // Preseason
          week: week,
          year: seasonYear,
          description: `Preseason Week ${week}`,
          startDate: this.calculateWeekStartDate(seasonYear, 1, week)
        });
      }
    }
    
    // Regular Season (September - January) - 18 weeks  
    if (currentMonth >= 9 || currentMonth <= 1) {
      for (let week = 1; week <= 18; week++) {
        weekRanges.push({
          seasonType: 2, // Regular Season
          week: week,
          year: seasonYear,
          description: `Week ${week}`,
          startDate: this.calculateWeekStartDate(seasonYear, 2, week)
        });
      }
    }
    
    // Playoffs (January - February) - 5 weeks
    if (currentMonth <= 2 || currentMonth >= 12) {
      const playoffWeeks = [
        { week: 1, name: 'Wild Card' },
        { week: 2, name: 'Divisional' },
        { week: 3, name: 'Conference Championships' },
        { week: 4, name: 'Pro Bowl' },
        { week: 5, name: 'Super Bowl' }
      ];
      
      playoffWeeks.forEach(playoff => {
        weekRanges.push({
          seasonType: 3, // Playoffs
          week: playoff.week,
          year: seasonYear,
          description: playoff.name,
          startDate: this.calculateWeekStartDate(seasonYear, 3, playoff.week)
        });
      });
    }
    
    return weekRanges;
  }

  /**
   * Calculate approximate start date for a given week
   */
  calculateWeekStartDate(seasonYear, seasonType, week) {
    const baseDate = new Date(seasonYear, 7, 1); // August 1st of season year
    
    let weeksFromStart = 0;
    
    switch (seasonType) {
      case 1: // Preseason starts around August 10th
        weeksFromStart = week + 1; // Preseason week 1 is ~August 10th
        break;
      case 2: // Regular season starts around September 7th  
        weeksFromStart = 5 + week; // 4 preseason weeks + regular season week
        break;
      case 3: // Playoffs start around January 13th
        weeksFromStart = 23 + week; // 4 preseason + 18 regular season + playoff week
        break;
    }
    
    const startDate = new Date(baseDate);
    startDate.setDate(startDate.getDate() + (weeksFromStart * 7));
    
    return startDate.toISOString().split('T')[0]; // Return YYYY-MM-DD format
  }

  /**
   * Get season type name for display
   */
  getSeasonTypeName(seasonType) {
    const types = {
      1: 'Preseason',
      2: 'Regular Season', 
      3: 'Playoffs'
    };
    return types[seasonType] || 'Unknown';
  }

  /**
   * Generate schedule from existing data files (fallback method)
   */
  async generateFromExistingData() {
    try {
      const dataDir = path.join(__dirname, '../../public/data', this.currentYear.toString());
      const gameWeeks = new Set();
      
      // Check if year directory exists
      try {
        await fs.access(dataDir);
      } catch {
        console.log(`📁 No data directory found for ${this.currentYear}, creating basic schedule`);
        return this.generateBasicSchedule();
      }
      
      // Scan through week directories
      const files = await fs.readdir(dataDir);
      
      for (const file of files) {
        if (file.match(/^week_\d{2}$/)) {
          // Extract week number from directory name: week_01, week_02, etc.
          const match = file.match(/^week_(\d{2})$/);
          if (match) {
            const weekNum = parseInt(match[1]);
            
            // Check if this week directory has game files
            const weekDir = path.join(dataDir, file);
            try {
              const weekFiles = await fs.readdir(weekDir);
              if (weekFiles.length > 0) {
                // Determine season type based on week number
                let seasonType = 2; // Default to regular season
                if (weekNum <= 4 && this.isPreseasonTime()) {
                  seasonType = 1; // Preseason
                } else if (weekNum > 18) {
                  seasonType = 3; // Playoffs
                }
                
                gameWeeks.add({
                  seasonType,
                  week: weekNum,
                  year: this.currentYear,
                  description: this.getWeekDescription(seasonType, weekNum),
                  startDate: this.calculateWeekStartDate(this.currentYear, seasonType, weekNum)
                });
              }
            } catch (error) {
              // Week directory exists but can't read it, skip
              continue;
            }
          }
        }
      }
      
      const sortedGameWeeks = Array.from(gameWeeks).sort((a, b) => {
        if (a.seasonType !== b.seasonType) {
          return a.seasonType - b.seasonType;
        }
        return a.week - b.week;
      });
      
      console.log(`📅 Generated schedule from existing data: ${sortedGameWeeks.length} game weeks`);
      
      if (sortedGameWeeks.length > 0) {
        await this.saveMasterSchedule(sortedGameWeeks, this.currentYear);
      }
      
      return sortedGameWeeks;
    } catch (error) {
      console.error('❌ Error generating schedule from existing data:', error);
      return this.generateBasicSchedule();
    }
  }

  /**
   * Generate basic schedule when no data exists
   */
  generateBasicSchedule() {
    console.log('📅 Generating basic NFL schedule structure...');
    
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    let seasonYear = this.currentYear;
    
    // Adjust season year if we're in January/February
    if (currentMonth <= 2) {
      seasonYear = this.currentYear - 1;
    }
    
    return this.generateNFLWeekRanges(seasonYear, currentMonth);
  }

  /**
   * Check if we're in preseason time (August/early September)
   */
  isPreseasonTime() {
    const now = new Date();
    const month = now.getMonth() + 1;
    return month === 8 || (month === 9 && now.getDate() <= 7);
  }

  /**
   * Get week description based on season type and week number
   */
  getWeekDescription(seasonType, weekNum) {
    switch (seasonType) {
      case 1:
        return `Preseason Week ${weekNum}`;
      case 2:
        return `Week ${weekNum}`;
      case 3:
        const playoffNames = {
          1: 'Wild Card',
          2: 'Divisional', 
          3: 'Conference Championships',
          4: 'Pro Bowl',
          5: 'Super Bowl'
        };
        return playoffNames[weekNum] || `Playoff Week ${weekNum}`;
      default:
        return `Week ${weekNum}`;
    }
  }

  /**
   * Save master schedule to file
   */
  async saveMasterSchedule(gameWeeks, seasonYear) {
    try {
      // Create backup if file exists
      try {
        await fs.access(this.scheduleFilePath);
        await fs.copyFile(this.scheduleFilePath, this.backupFilePath);
        console.log('💾 Created backup of existing NFL schedule');
      } catch {
        // No existing file, no backup needed
      }
      
      // Ensure directory exists
      const dir = path.dirname(this.scheduleFilePath);
      await fs.mkdir(dir, { recursive: true });
      
      const scheduleData = {
        generated: new Date().toISOString(),
        seasonYear: seasonYear,
        currentYear: this.currentYear,
        weekCount: gameWeeks.length,
        firstWeek: gameWeeks[0] || null,
        lastWeek: gameWeeks[gameWeeks.length - 1] || null,
        gameWeeks: gameWeeks,
        structure: {
          preseason: gameWeeks.filter(w => w.seasonType === 1).length,
          regularSeason: gameWeeks.filter(w => w.seasonType === 2).length,
          playoffs: gameWeeks.filter(w => w.seasonType === 3).length
        }
      };
      
      await fs.writeFile(this.scheduleFilePath, JSON.stringify(scheduleData, null, 2));
      
      console.log(`✅ NFL master schedule saved: ${this.scheduleFilePath}`);
      console.log(`📊 Schedule contains ${gameWeeks.length} game weeks`);
      console.log(`📊 Structure: ${scheduleData.structure.preseason} preseason, ${scheduleData.structure.regularSeason} regular, ${scheduleData.structure.playoffs} playoff weeks`);
      
    } catch (error) {
      console.error('❌ Error saving NFL master schedule:', error);
      throw error;
    }
  }

  /**
   * Load existing master schedule
   */
  async loadMasterSchedule() {
    try {
      const data = await fs.readFile(this.scheduleFilePath, 'utf8');
      const scheduleData = JSON.parse(data);
      return scheduleData.gameWeeks || [];
    } catch (error) {
      console.warn('⚠️ Could not load NFL master schedule:', error.message);
      return [];
    }
  }

  /**
   * Check if schedule file exists and is current
   */
  async isScheduleCurrent() {
    try {
      const data = await fs.readFile(this.scheduleFilePath, 'utf8');
      const scheduleData = JSON.parse(data);
      
      // Check if it's for the current year
      if (scheduleData.currentYear !== this.currentYear) {
        return false;
      }
      
      // Check if it was generated recently (within last 7 days)
      const generated = new Date(scheduleData.generated);
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      
      return generated > weekAgo;
    } catch {
      return false;
    }
  }

  /**
   * Get game weeks for a specific season type
   */
  async getGameWeeksByType(seasonType) {
    const allGameWeeks = await this.loadMasterSchedule();
    return allGameWeeks.filter(week => week.seasonType === seasonType);
  }

  /**
   * Get current week info based on date
   */
  async getCurrentWeek() {
    const allGameWeeks = await this.loadMasterSchedule();
    const now = new Date();
    
    // Find the week that contains the current date
    for (const week of allGameWeeks) {
      const weekStart = new Date(week.startDate);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6); // Week is 7 days
      
      if (now >= weekStart && now <= weekEnd) {
        return week;
      }
    }
    
    // If no exact match, return the closest upcoming week
    const upcomingWeeks = allGameWeeks.filter(week => new Date(week.startDate) > now);
    return upcomingWeeks.length > 0 ? upcomingWeeks[0] : null;
  }

  /**
   * Main entry point - generate or load schedule as needed
   */
  async ensureMasterSchedule() {
    if (await this.isScheduleCurrent()) {
      console.log('✅ NFL master schedule is current, loading existing schedule');
      return await this.loadMasterSchedule();
    } else {
      console.log('🔄 NFL master schedule needs update, generating new schedule');
      return await this.generateFullSeasonSchedule();
    }
  }
}

// CLI usage
if (require.main === module) {
  const generator = new NFLMasterScheduleGenerator();
  
  const command = process.argv[2] || 'ensure';
  
  switch (command) {
    case 'generate':
      generator.generateFullSeasonSchedule()
        .then(weeks => {
          console.log(`🎉 Generated NFL master schedule with ${weeks.length} game weeks`);
          process.exit(0);
        })
        .catch(error => {
          console.error('❌ Failed to generate NFL schedule:', error);
          process.exit(1);
        });
      break;
      
    case 'load':
      generator.loadMasterSchedule()
        .then(weeks => {
          console.log(`📅 Loaded ${weeks.length} game weeks from NFL master schedule`);
          console.log('First 5 weeks:', weeks.slice(0, 5));
          process.exit(0);
        })
        .catch(error => {
          console.error('❌ Failed to load NFL schedule:', error);
          process.exit(1);
        });
      break;
      
    case 'current':
      generator.getCurrentWeek()
        .then(week => {
          if (week) {
            console.log(`📅 Current NFL week: ${week.description} (Week ${week.week}, ${generator.getSeasonTypeName(week.seasonType)})`);
          } else {
            console.log('📅 No current NFL week found');
          }
          process.exit(0);
        })
        .catch(error => {
          console.error('❌ Failed to get current week:', error);
          process.exit(1);
        });
      break;
      
    case 'ensure':
    default:
      generator.ensureMasterSchedule()
        .then(weeks => {
          console.log(`✅ NFL master schedule ready with ${weeks.length} game weeks`);
          process.exit(0);
        })
        .catch(error => {
          console.error('❌ Failed to ensure NFL schedule:', error);
          process.exit(1);
        });
      break;
  }
}

module.exports = NFLMasterScheduleGenerator;