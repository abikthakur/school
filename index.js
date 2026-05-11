const express = require('express');
require('dotenv').config();
const { pool, initializeDB } = require('./config/db');

const app = express();
app.use(express.json()); // Middleware to parse JSON bodies

const PORT = process.env.PORT || 3000;

// Helper function to calculate distance using Haversine formula
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in km
}

// Default route for testing
app.get('/', (req, res) => {
  res.send('School Management API is running!');
});

// Add School API
app.post('/addSchool', async (req, res) => {
  const { name, address, latitude, longitude } = req.body;

  // Validation
  if (!name || typeof name !== 'string') {
    return res.status(400).json({ error: 'Name is required and must be a string.' });
  }
  if (!address || typeof address !== 'string') {
    return res.status(400).json({ error: 'Address is required and must be a string.' });
  }
  if (latitude === undefined || typeof latitude !== 'number') {
    return res.status(400).json({ error: 'Latitude is required and must be a number.' });
  }
  if (longitude === undefined || typeof longitude !== 'number') {
    return res.status(400).json({ error: 'Longitude is required and must be a number.' });
  }

  try {
    const query = 'INSERT INTO schools (name, address, latitude, longitude) VALUES (?, ?, ?, ?)';
    const [result] = await pool.query(query, [name, address, latitude, longitude]);
    res.status(201).json({ message: 'School added successfully', id: result.insertId });
  } catch (error) {
    console.error("Error inserting school:", error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// List Schools API
app.get('/listSchools', async (req, res) => {
  const { latitude, longitude } = req.query;

  // Validation
  if (!latitude || !longitude) {
    return res.status(400).json({ error: 'Please provide latitude and longitude query parameters.' });
  }

  const userLat = parseFloat(latitude);
  const userLon = parseFloat(longitude);

  if (isNaN(userLat) || isNaN(userLon)) {
    return res.status(400).json({ error: 'Latitude and longitude must be valid numbers.' });
  }

  try {
    const [schools] = await pool.query('SELECT * FROM schools');
    
    // Calculate distance and add it to each school object
    const schoolsWithDistance = schools.map(school => {
      const distance = calculateDistance(userLat, userLon, school.latitude, school.longitude);
      return { ...school, distance };
    });

    // Sort schools based on proximity (distance)
    schoolsWithDistance.sort((a, b) => a.distance - b.distance);

    res.status(200).json(schoolsWithDistance);
  } catch (error) {
    console.error("Error fetching schools:", error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Start the server and initialize the database
app.listen(PORT, async () => {
  console.log(`Server is running on port ${PORT}`);
  await initializeDB(); // Create the table if it doesn't exist
});
