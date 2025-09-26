#!/bin/bash

# Deploy script for Doos and Don'ts
# Automated deployment to production server

set -e  # Exit on any error

echo "🚀 Deploying Doos and Don'ts to Production..."

# Check if config.php exists
if [ ! -f "api/config.php" ]; then
    echo "❌ Error: api/config.php not found."
    echo "   Please copy api/config.example.php to api/config.php and configure your API keys."
    exit 1
fi

# Validate config file has required settings
if ! grep -q "define('GEMINI_API_KEY'" "api/config.php" || grep -q "define('GEMINI_API_KEY', '')" "api/config.php"; then
    echo "❌ Error: GEMINI_API_KEY not configured in api/config.php"
    echo "   Please set your Gemini API key in the config file."
    exit 1
fi

echo "✅ Configuration validated"

# Clean up and create local zip directory
rm -rf /Users/jonruppel/Sites/doosanddonts/zips && mkdir -p /Users/jonruppel/Sites/doosanddonts/zips

# Copy files to zip directory
cp -r api zips/api/
cp -r assets zips/assets/
cp index.html zips/index.html

# Create Apache configuration file
cat > zips/doosanddonts.conf << 'EOL'
# Handle subdirectory access at /doosanddonts
Alias /doosanddonts /var/www/html/doosanddonts

# Handle HTTP access for both domains and redirect to HTTPS
<VirtualHost *:80>
    ServerName doosanddonts.oneover.com
    ServerAlias doosanddonts.com
    
    # Redirect all HTTP traffic to HTTPS
    RewriteEngine On
    RewriteCond %{HTTPS} off
    RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
</VirtualHost>

# Handle HTTPS access for both domains
<VirtualHost *:443>
    ServerName doosanddonts.oneover.com
    ServerAlias doosanddonts.com
    DocumentRoot /var/www/html/doosanddonts

    SSLEngine on
    SSLCertificateFile /etc/letsencrypt/live/doosanddonts.oneover.com/fullchain.pem
    SSLCertificateKeyFile /etc/letsencrypt/live/doosanddonts.oneover.com/privkey.pem
    Include /etc/letsencrypt/options-ssl-apache.conf
</VirtualHost>

# Shared directory configuration
<Directory /var/www/html/doosanddonts>
    Options -Indexes +FollowSymLinks
    AllowOverride All
    Require all granted

    # PHP settings for large file uploads
    <IfModule mod_php7.c>
        php_value upload_max_filesize 25M
        php_value post_max_size 25M
        php_value max_execution_time 120
        php_value memory_limit 256M
    </IfModule>

    # Enable URL rewriting
    <IfModule mod_rewrite.c>
        RewriteEngine On
        
        # If accessing via domain or subdomain, use root path
        RewriteCond %{HTTP_HOST} ^(doosanddonts\.oneover\.com|doosanddonts\.com)$ [NC]
        RewriteRule ^(.*)$ $1 [L]

        # If accessing via subdirectory, use /doosanddonts base
        RewriteCond %{HTTP_HOST} !^(doosanddonts\.oneover\.com|doosanddonts\.com)$ [NC]
        RewriteBase /doosanddonts/
        
        # If the request is not for a file or directory
        RewriteCond %{REQUEST_FILENAME} !-f
        RewriteCond %{REQUEST_FILENAME} !-d
        # Rewrite to index.html (static SPA)
        RewriteRule ^ index.html [L]
    </IfModule>

    # Security headers
    Header always set X-Frame-Options DENY
    Header always set X-Content-Type-Options nosniff
    Header always set X-XSS-Protection "1; mode=block"
    Header always set Referrer-Policy "strict-origin-when-cross-origin"

    # CORS for API
    <Files "api/process.php">
        Header set Access-Control-Allow-Origin "*"
        Header set Access-Control-Allow-Methods "POST, OPTIONS"
        Header set Access-Control-Allow-Headers "Content-Type"
    </Files>

    # Protect config files
    <Files "config.php">
        Order allow,deny
        Deny from all
    </Files>

    <Files "config.example.php">
        Order allow,deny
        Deny from all
    </Files>
</Directory>

# Logging
LogLevel warn
ErrorLog /var/log/httpd/doosanddonts-error.log
CustomLog /var/log/httpd/doosanddonts-access.log combined
EOL

# Create zip file
zip -r zips.zip zips/*

# Copy zip file to server
scp /Users/jonruppel/Sites/doosanddonts/zips.zip jonruppel@208.109.241.221:/home/jonruppel/

# SSH into server and deploy
ssh jonruppel@208.109.241.221 '
    # Create necessary directories if they dont exist
    sudo mkdir -p /var/www/html/doosanddonts/{api,assets}
    
    # Clean existing directories
    sudo rm -rf /var/www/html/doosanddonts/api/*
    sudo rm -rf /var/www/html/doosanddonts/assets/*
    sudo rm -f /var/www/html/doosanddonts/index.html

    # Extract and move files
    cd /var/www/html/doosanddonts
    sudo unzip -o ~/zips.zip
    sudo mv zips/api/* api/
    sudo mv zips/assets/* assets/
    sudo mv zips/index.html .

    # Set permissions
    sudo chown -R apache:apache /var/www/html/doosanddonts
    sudo chmod -R 755 /var/www/html/doosanddonts
    sudo chmod 600 /var/www/html/doosanddonts/api/config.php  # Secure config file

    # Check if SSL certificates exist
    if sudo test -f /etc/letsencrypt/live/doosanddonts.oneover.com/fullchain.pem && sudo test -f /etc/letsencrypt/live/doosanddonts.oneover.com/privkey.pem; then
        echo "SSL certificate found. Preserving existing Apache configuration to maintain domain routing..."
        # Skip overwriting existing Apache configuration to preserve domain routing
    else
        echo "SSL certificate for doosanddonts.oneover.com not found."
        echo "Setting up HTTP-only configuration. You can add SSL later with:"
        echo "  sudo certbot --apache -d doosanddonts.oneover.com -d doosanddonts.com"
        
        # Create HTTP-only Apache config
        sudo tee /etc/httpd/conf.d/doosanddonts.conf > /dev/null << HTTP_EOF
# Handle subdirectory access at /doosanddonts
Alias /doosanddonts /var/www/html/doosanddonts

# Handle HTTP access for both domains (SSL can be added later)
<VirtualHost *:80>
    ServerName doosanddonts.oneover.com
    ServerAlias doosanddonts.com
    DocumentRoot /var/www/html/doosanddonts
</VirtualHost>

# Shared directory configuration
<Directory /var/www/html/doosanddonts>
    Options -Indexes +FollowSymLinks
    AllowOverride All
    Require all granted

    # PHP settings for large file uploads
    <IfModule mod_php7.c>
        php_value upload_max_filesize 25M
        php_value post_max_size 25M
        php_value max_execution_time 120
        php_value memory_limit 256M
    </IfModule>

    # Enable URL rewriting
    <IfModule mod_rewrite.c>
        RewriteEngine On
        
        # If accessing via domain or subdomain, use root path
        RewriteCond %{HTTP_HOST} ^(doosanddonts\.oneover\.com|doosanddonts\.com)$ [NC]
        RewriteRule ^(.*)$ $1 [L]

        # If accessing via subdirectory, use /doosanddonts base
        RewriteCond %{HTTP_HOST} !^(doosanddonts\.oneover\.com|doosanddonts\.com)$ [NC]
        RewriteBase /doosanddonts/
        
        # If the request is not for a file or directory
        RewriteCond %{REQUEST_FILENAME} !-f
        RewriteCond %{REQUEST_FILENAME} !-d
        # Rewrite to index.html (static SPA)
        RewriteRule ^ index.html [L]
    </IfModule>

    # Security headers
    Header always set X-Frame-Options DENY
    Header always set X-Content-Type-Options nosniff
    Header always set X-XSS-Protection "1; mode=block"
    Header always set Referrer-Policy "strict-origin-when-cross-origin"

    # CORS for API
    <Files "api/process.php">
        Header set Access-Control-Allow-Origin "*"
        Header set Access-Control-Allow-Methods "POST, OPTIONS"
        Header set Access-Control-Allow-Headers "Content-Type"
    </Files>

    # Protect config files
    <Files "config.php">
        Order allow,deny
        Deny from all
    </Files>

    <Files "config.example.php">
        Order allow,deny
        Deny from all
    </Files>
</Directory>

# Logging
LogLevel warn
ErrorLog /var/log/httpd/doosanddonts-error.log
CustomLog /var/log/httpd/doosanddonts-access.log combined
HTTP_EOF
    fi
    sudo rm -rf zips
    sudo rm -f ~/zips.zip

    # Verify Apache configuration and restart
    echo "Testing Apache configuration..."
    if sudo apachectl configtest; then
        echo "Configuration test passed. Restarting Apache..."
        sudo systemctl restart httpd
        echo "✅ Apache restarted successfully."
        
        # Check if we have SSL or not for final message
        if sudo test -f /etc/letsencrypt/live/doosanddonts.oneover.com/fullchain.pem; then
            echo "🎉 Doos and Don'\''ts deployed to:"
            echo "   https://doosanddonts.oneover.com"
            echo "   https://doosanddonts.com"
        else
            echo "🎉 Doos and Don'\''ts deployed to:"
            echo "   http://doosanddonts.oneover.com"
            echo "   http://doosanddonts.com"
            echo "⚠️  Note: Running on HTTP only. Add DNS records and run SSL setup:"
            echo "   sudo certbot --apache -d doosanddonts.oneover.com -d doosanddonts.com"
        fi
    else
        echo "❌ Apache configuration test failed."
        exit 1
    fi
'

# Clean up local zip files
rm -rf /Users/jonruppel/Sites/doosanddonts/zips
rm -f /Users/jonruppel/Sites/doosanddonts/zips.zip

echo ""
echo "🎉 Deployment Complete!"
echo "🌐 Doos and Don'ts is now live!"
echo "📋 Next Steps:"
echo "   1. Add DNS A records:"
echo "      doosanddonts.oneover.com → 208.109.241.221"
echo "      doosanddonts.com → 208.109.241.221"
echo "   2. Once DNS propagates, access at:"
echo "      http://doosanddonts.oneover.com"
echo "      http://doosanddonts.com"
echo "   3. Also accessible at: http://oneover.com/doosanddonts"
echo "   4. Add SSL with: sudo certbot --apache -d doosanddonts.oneover.com -d doosanddonts.com"
