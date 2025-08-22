/**
 * Debug configuration for NFL Football Tracker
 * Provides centralized debug logging control
 */

// Debug configuration
const DEBUG_CONFIG = {
  enabled: process.env.NODE_ENV === 'development', // Enable debug in development
  categories: {
    dataService: true,
    dashboard: true,
    cards: true,
    teamFilter: true,
    api: true
  }
};

/**
 * Centralized debug logging function
 * @param {string} message - Debug message
 * @param {string} category - Debug category (optional)
 * @param {*} data - Additional data to log (optional)
 */
export const debugLog = (message, category = 'general', data = null) => {
  if (!DEBUG_CONFIG.enabled) return;
  
  if (category && !DEBUG_CONFIG.categories[category]) return;
  
  const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
  const prefix = `[${timestamp}] [NFL-${category.toUpperCase()}]`;
  
  if (data) {
    console.log(`${prefix} ${message}`, data);
  } else {
    console.log(`${prefix} ${message}`);
  }
};

/**
 * Enable/disable debug logging
 * @param {boolean} enabled - Whether to enable debug logging
 */
export const setDebugEnabled = (enabled) => {
  DEBUG_CONFIG.enabled = enabled;
};

/**
 * Enable/disable specific debug category
 * @param {string} category - Debug category
 * @param {boolean} enabled - Whether to enable this category
 */
export const setDebugCategory = (category, enabled) => {
  DEBUG_CONFIG.categories[category] = enabled;
};

/**
 * Get current debug configuration
 * @returns {Object} Current debug configuration
 */
export const getDebugConfig = () => {
  return { ...DEBUG_CONFIG };
};