<?php
/**
 * Configuration file for Doos and Don'ts API
 * 
 * Copy this file to config.php and update with your actual API keys
 */

// Gemini API Configuration
define('GEMINI_API_KEY', 'your-gemini-api-key-here');
define('GEMINI_MODEL', 'gemini-2.5-flash-image-preview'); // Best for realistic hairstyle editing
define('IMAGEN_MODEL', 'imagen-4.0-generate-001'); // For image generation only

// API Configuration
define('API_TIMEOUT', 120); // Timeout in seconds for API calls
define('MAX_IMAGE_SIZE', 25 * 1024 * 1024); // 25MB max file size
define('ALLOWED_MIME_TYPES', ['image/jpeg', 'image/png']);

// Error Reporting (set to 0 for production)
define('DEBUG_MODE', false);

// CORS Settings
define('ALLOW_CORS', true);
define('CORS_ORIGINS', ['*']); // Use specific domains in production

/**
 * Instructions for getting API keys:
 * 
 * 1. Gemini API Key:
 *    - Visit: https://makersuite.google.com/app/apikey
 *    - Sign in with your Google account
 *    - Create a new API key
 *    - Copy the key and replace 'your-gemini-api-key-here' above
 * 
 * 2. Security Notes:
 *    - Keep this file secure and never commit it to version control
 *    - Use environment variables in production if possible
 *    - Regularly rotate your API keys
 *    - Monitor API usage and set up billing alerts
 */
