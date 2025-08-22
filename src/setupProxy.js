const express = require('express');
const path = require('path');

module.exports = function(app) {
  // Proxy /data requests to the centralized FootballData directory
  const footballDataPath = path.join(__dirname, '../../FootballData/data');
  console.log('📁 Setting up FootballData proxy:', footballDataPath);
  app.use('/data', express.static(footballDataPath));
};