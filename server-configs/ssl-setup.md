# SSL Certificate Setup for Doos and Don'ts

## Option 1: Let's Encrypt (Recommended)

### For Apache
```bash
# Install certbot
sudo apt update
sudo apt install certbot python3-certbot-apache

# Generate certificate for both domains
sudo certbot --apache -d doosanddonts.oneover.com -d doosanddonts.com

# Test auto-renewal
sudo certbot renew --dry-run
```

### For Nginx
```bash
# Install certbot
sudo apt update
sudo apt install certbot python3-certbot-nginx

# Generate certificate for both domains
sudo certbot --nginx -d doosanddonts.oneover.com -d doosanddonts.com

# Test auto-renewal
sudo certbot renew --dry-run
```

## Option 2: Manual Certificate Installation

### 1. Generate Certificate Signing Request (CSR)
```bash
# Create private key
openssl genrsa -out doosanddonts.oneover.com.key 2048

# Generate CSR
openssl req -new -key doosanddonts.oneover.com.key -out doosanddonts.oneover.com.csr

# When prompted, enter:
# Country Name: US
# State: Your State
# City: Your City
# Organization: Your Organization
# Organizational Unit: IT Department
# Common Name: doosanddonts.oneover.com (or doosanddonts.com)
# Email: your@email.com
# Challenge password: (leave blank)
# Optional company name: (leave blank)
```

### 2. Purchase SSL Certificate
- Submit the CSR to your SSL provider
- Download the certificate files

### 3. Install Certificate Files

#### For Apache
```bash
# Copy certificate files
sudo cp doosanddonts.oneover.com.crt /etc/ssl/certs/
sudo cp doosanddonts.oneover.com.key /etc/ssl/private/
sudo cp intermediate.crt /etc/ssl/certs/  # If provided

# Set permissions
sudo chmod 644 /etc/ssl/certs/doosanddonts.oneover.com.crt
sudo chmod 600 /etc/ssl/private/doosanddonts.oneover.com.key
sudo chmod 644 /etc/ssl/certs/intermediate.crt

# Update Apache configuration
sudo nano /etc/apache2/sites-available/doosanddonts.conf

# Enable SSL module and site
sudo a2enmod ssl
sudo a2ensite doosanddonts.conf
sudo systemctl restart apache2
```

#### For Nginx
```bash
# Copy certificate files
sudo cp doosanddonts.oneover.com.crt /etc/ssl/certs/
sudo cp doosanddonts.oneover.com.key /etc/ssl/private/

# If you have intermediate certificates, combine them
cat doosanddonts.oneover.com.crt intermediate.crt > /etc/ssl/certs/doosanddonts.oneover.com.crt

# Set permissions
sudo chmod 644 /etc/ssl/certs/doosanddonts.oneover.com.crt
sudo chmod 600 /etc/ssl/private/doosanddonts.oneover.com.key

# Test Nginx configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

## Option 3: Cloudflare SSL

### 1. Add Domain to Cloudflare
- Sign up at cloudflare.com
- Add doosanddonts.oneover.com to your account
- Update nameservers to Cloudflare's

### 2. Configure SSL Settings
- Set SSL mode to "Full (strict)" or "Full"
- Enable "Always Use HTTPS"
- Enable "HTTP Strict Transport Security (HSTS)"

### 3. Generate Origin Certificate
```bash
# In Cloudflare dashboard:
# SSL/TLS > Origin Server > Create Certificate
# Download the certificate and private key

# Install on server (same as manual installation above)
```

## Verification

### Test SSL Certificate
```bash
# Check certificate details
openssl s_client -connect doosanddonts.oneover.com:443 -servername doosanddonts.oneover.com

# Check certificate expiry
openssl s_client -connect doosanddonts.oneover.com:443 -servername doosanddonts.oneover.com 2>/dev/null | openssl x509 -noout -dates

# Test with curl (both domains)
curl -I https://doosanddonts.oneover.com
curl -I https://doosanddonts.com
```

### Online SSL Testing
- SSL Labs: https://www.ssllabs.com/ssltest/
- SSL Checker: https://www.sslshopper.com/ssl-checker.html

## Troubleshooting

### Common Issues

#### Certificate Not Trusted
- Ensure intermediate certificates are installed
- Check certificate chain

#### Mixed Content Warnings
- Update all HTTP resources to HTTPS
- Check for hardcoded HTTP URLs

#### Certificate Mismatch
- Verify certificate matches domain name
- Check for www vs non-www issues

### Log Files
- Apache: `/var/log/apache2/doosanddonts_error.log`
- Nginx: `/var/log/nginx/doosanddonts_error.log`

## Renewal

### Let's Encrypt Auto-Renewal
```bash
# Check renewal status
sudo certbot certificates

# Test renewal
sudo certbot renew --dry-run

# Force renewal (if needed)
sudo certbot renew --force-renewal
```

### Manual Certificate Renewal
- Monitor certificate expiry dates
- Renew certificates before expiration
- Update server configuration if needed

## Security Best Practices

1. **Use Strong Ciphers**: Configure modern TLS versions only
2. **Enable HSTS**: Force HTTPS connections
3. **Disable Weak Protocols**: No SSLv3, TLSv1.0, TLSv1.1
4. **Monitor Expiry**: Set up alerts for certificate expiration
5. **Regular Updates**: Keep server and SSL libraries updated
