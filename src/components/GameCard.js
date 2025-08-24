/**
 * GameCard Component
 * Displays individual NFL game information in a card format
 */

import React from 'react';

const GameCard = ({ game, teams }) => {
  const formatGameDate = (dateString) => {
    if (!dateString) return 'TBD';
    
    try {
      // Fix for JavaScript date parsing issue: add time to avoid UTC midnight conversion
      const dateWithTime = dateString.includes('T') ? dateString : `${dateString}T12:00:00`;
      const date = new Date(dateWithTime);
      
      return date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric'
      });
    } catch (err) {
      return dateString;
    }
  };

  const formatGameTime = () => {
    // Use the pre-formatted game_time field if available (includes timezone)
    if (game.game_time && game.game_time !== 'TBD') {
      return game.game_time;
    }
    
    // Fallback to parsing game_date if no game_time provided
    if (game.game_date) {
      try {
        const date = new Date(game.game_date);
        return date.toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          timeZoneName: 'short'
        });
      } catch (err) {
        return 'TBD';
      }
    }
    
    return 'TBD';
  };

  const getStatusClass = (status) => {
    if (!status) return 'scheduled';
    
    const statusLower = status.toLowerCase();
    if (statusLower.includes('final') || statusLower.includes('completed')) {
      return 'final';
    } else if (statusLower.includes('live') || statusLower.includes('progress')) {
      return 'live';
    } else {
      return 'scheduled';
    }
  };

  const getTeamName = (team) => {
    if (!team || team === 'TBD') return 'TBD';
    
    // Handle object format from API: {name, abbreviation, score, home_away}
    if (typeof team === 'object') {
      const teamAbbr = team.abbreviation || team.name;
      return teams[teamAbbr] || teamAbbr;
    }
    
    // Handle string format (legacy)
    return teams[team] || team;
  };

  const getTeamAbbr = (team) => {
    if (!team || team === 'TBD') return 'TBD';
    
    // Handle object format from API
    if (typeof team === 'object') {
      return team.abbreviation || team.name || 'TBD';
    }
    
    // Handle string format (legacy)
    return team;
  };

  const getTeamScore = (team) => {
    if (!team || typeof team !== 'object') return null;
    return team.score || null;
  };

  // const getTeamDisplay = (teamAbbr) => {
  //   if (!teamAbbr || teamAbbr === 'TBD') return 'TBD';
  //   const fullName = teams[teamAbbr];
  //   return fullName ? `${fullName} (${teamAbbr})` : teamAbbr;
  // };

  const statusClass = getStatusClass(game.status);
  
  // Get scores from team objects or legacy fields
  const homeScore = getTeamScore(game.home_team) || game.home_score;
  const awayScore = getTeamScore(game.away_team) || game.away_score;
  const showScores = statusClass === 'final' && homeScore !== null && awayScore !== null;

  return (
    <div className={`game-card ${statusClass}`}>
      <div className="game-card-header">
        <div className="game-date">
          {formatGameDate(game.date || game.game_date)}
        </div>
        <div className={`game-status ${statusClass}`}>
          {game.status || 'Scheduled'}
        </div>
      </div>

      <div className="game-matchup">
        <div className="team away-team">
          <div className="team-info">
            <div className="team-name">
              {getTeamName(game.away_team)}
            </div>
            <div className="team-abbr">
              {getTeamAbbr(game.away_team)}
            </div>
          </div>
          {showScores && (
            <div className="team-score">
              {awayScore}
            </div>
          )}
        </div>

        <div className="game-separator">
          <span className="vs-text">@</span>
        </div>

        <div className="team home-team">
          <div className="team-info">
            <div className="team-name">
              {getTeamName(game.home_team)}
            </div>
            <div className="team-abbr">
              {getTeamAbbr(game.home_team)}
            </div>
          </div>
          {showScores && (
            <div className="team-score">
              {homeScore}
            </div>
          )}
        </div>
      </div>

      <div className="game-card-footer">
        <div className="game-time">
          {statusClass === 'scheduled' ? formatGameTime() : ''}
        </div>
        <div className="game-venue">
          {game.venue && game.venue !== 'Stadium TBD' ? game.venue : ''}
        </div>
      </div>

      {game.game_id && (
        <div className="game-id">
          Game ID: {game.game_id}
        </div>
      )}
    </div>
  );
};

export default GameCard;