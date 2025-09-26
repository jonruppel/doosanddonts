# Doos and Don'ts - Production Deployment Guide

## 🚀 Deployment Checklist

### Pre-Deployment
- [ ] API keys configured in `api/config.php`
- [ ] Local testing completed
- [ ] Domain/subdomain DNS configured
- [ ] Server meets requirements

### Server Requirements
- [ ] **PHP 8.0+** with extensions:
  - [ ] cURL (for Gemini API)
  - [ ] GD (for image processing)
  - [ ] JSON support
  - [ ] OpenSSL
- [ ] **Web Server**: Apache 2.4+ or Nginx 1.18+
- [ ] **SSL Certificate** for HTTPS
- [ ] **File Upload**: 25MB+ limit
- [ ] **Memory**: 256MB+ PHP memory limit
- [ ] **Execution Time**: 120+ seconds

### 1. Quick Deploy with Script

#### Automated Deployment
```bash
# Run deployment script locally
./deploy.sh

# This will:
# - Validate configuration
# - Create deployment package
# - Upload to server at 208.109.241.221
# - Configure Apache virtual host
# - Set up SSL (if certificates exist)
# - Restart services
```

#### Manual Upload (Alternative)
```bash
# Upload to server (adjust paths as needed)
scp -r . jonruppel@208.109.241.221:/var/www/doosanddonts/
```

### 2. Server Configuration

The deploy script automatically handles server configuration, but for reference:

#### Apache Configuration
- Creates virtual host for `doosanddonts.oneover.com` and `doosanddonts.com`
- Sets up subdirectory access at `/doosanddonts`
- Configures SSL with Let's Encrypt certificates
- Sets PHP upload limits and security headers

#### Directory Structure
```
/var/www/html/doosanddonts/
├── api/
│   ├── config.php
│   └── process.php
├── assets/
│   ├── css/
│   ├── js/
│   └── images/
└── index.html
```

### 3. SSL Certificate Setup

#### Automatic SSL (Recommended)
The deploy script checks for existing SSL certificates. If found, it preserves the configuration.

#### Manual SSL Setup
```bash
# Generate Let's Encrypt certificate for both domains
sudo certbot --apache -d doosanddonts.oneover.com -d doosanddonts.com

# Test auto-renewal
sudo certbot renew --dry-run
```

For detailed SSL setup instructions, see `server-configs/ssl-setup.md`.

### 4. DNS Configuration

Add DNS records to point to the production server:
```
A Record: doosanddonts.oneover.com → 208.109.241.221
A Record: doosanddonts.com → 208.109.241.221
```

### 5. Access URLs

After deployment, the application will be accessible at:

#### Primary Domains
- **HTTPS**: https://doosanddonts.oneover.com (recommended)
- **HTTPS**: https://doosanddonts.com (vanity URL)
- **HTTP**: http://doosanddonts.oneover.com (redirects to HTTPS)
- **HTTP**: http://doosanddonts.com (redirects to HTTPS)

#### Subdirectory Access
- **HTTPS**: https://oneover.com/doosanddonts
- **HTTP**: http://oneover.com/doosanddonts

### 6. File Permissions & Security

The deploy script automatically sets secure permissions:
```bash
# Directory permissions: 755
# File permissions: 644
# Config file: 600 (secure)
# Owner: apache:apache
```

### 7. PHP Configuration

The virtual host configuration includes optimal PHP settings:
```ini
upload_max_filesize = 25M
post_max_size = 25M
max_execution_time = 120
memory_limit = 256M
```

### 8. Testing

#### Basic Functionality
- [ ] Site loads at `https://doosanddonts.oneover.com`
- [ ] SSL certificate valid (no browser warnings)
- [ ] File upload works
- [ ] Text prompt mode works
- [ ] Reference image mode works
- [ ] Images maintain correct dimensions
- [ ] Realistic lighting and shadows in results

#### Performance Testing
- [ ] Image processing completes within reasonable time
- [ ] Large file uploads work (up to 20MB)
- [ ] Mobile interface responsive

#### Security Testing
- [ ] HTTPS enforced (HTTP redirects to HTTPS)
- [ ] Config files not accessible via web
- [ ] Security headers present
- [ ] No sensitive information in error messages

### 9. Monitoring & Logs

#### Log Files
- **Apache Error**: `/var/log/httpd/doosanddonts-error.log`
- **Apache Access**: `/var/log/httpd/doosanddonts-access.log`
- **PHP**: Check `error_log` in PHP configuration

#### Monitoring Commands
```bash
# Watch error logs
sudo tail -f /var/log/httpd/doosanddonts-error.log

# Check SSL certificate expiry
openssl s_client -connect doosanddonts.oneover.com:443 -servername doosanddonts.oneover.com 2>/dev/null | openssl x509 -noout -dates

# Test API endpoint (both domains)
curl -X POST https://doosanddonts.oneover.com/api/process.php
curl -X POST https://doosanddonts.com/api/process.php
```

## 🔧 Troubleshooting

### Common Issues

#### 1. "Service temporarily unavailable"
- Check API key configuration in `api/config.php`
- Verify cURL extension installed: `php -m | grep curl`
- Check PHP error logs

#### 2. File upload errors
- Increase PHP upload limits in virtual host config
- Check file permissions: `ls -la /var/www/html/doosanddonts/api/`
- Verify disk space: `df -h`

#### 3. SSL issues
- Verify certificate installation: `sudo certbot certificates`
- Check intermediate certificates
- Test with SSL Labs: https://www.ssllabs.com/ssltest/

#### 4. Hairstyle results not realistic
- Check Gemini API response in logs
- Verify prompt construction in `api/process.php`
- Test with different image types and sizes

#### 5. Slow processing
- Increase PHP execution time in virtual host config
- Check server resources: `htop` or `top`
- Monitor API response times

#### 6. Domain routing conflicts
- Check Apache configuration: `sudo apachectl configtest`
- Verify no conflicting virtual hosts
- Check DNS propagation: `nslookup doosanddonts.oneover.com`

### Support Commands

```bash
# Check PHP extensions
php -m | grep -E "(curl|gd)"

# Test file permissions
ls -la /var/www/html/doosanddonts/api/

# Check Apache status
sudo systemctl status httpd

# Test SSL configuration (both domains)
curl -I https://doosanddonts.oneover.com
curl -I https://doosanddonts.com

# Check Apache configuration
sudo apachectl configtest

# View active virtual hosts
sudo apachectl -S
```

## 🎯 Post-Deployment

### Optional Enhancements
- [ ] Set up monitoring (Uptime Robot, Pingdom)
- [ ] Configure backups
- [ ] Set up log rotation
- [ ] Add rate limiting
- [ ] Configure CDN (Cloudflare, CloudFront)

### Maintenance
- [ ] Monitor SSL certificate expiry
- [ ] Update dependencies regularly
- [ ] Monitor disk space and logs
- [ ] Test functionality periodically
- [ ] Monitor API usage and costs

### Performance Optimization
- [ ] Enable gzip compression
- [ ] Optimize images
- [ ] Set up caching headers
- [ ] Monitor response times

---

## 📞 Need Help?

If you encounter issues during deployment:

1. Check the troubleshooting section above
2. Review server error logs: `sudo tail -f /var/log/httpd/doosanddonts-error.log`
3. Verify all requirements are met
4. Test with a simple image first
5. Check that other projects on the server still work

### Important Notes
- The deployment script preserves existing Apache configurations to avoid breaking other projects
- SSL certificates are handled automatically if they exist
- The application supports both subdomain and subdirectory access
- All routing is configured to not interfere with existing projects on the server

The application should be fully functional once deployed with proper SSL and server configuration!
