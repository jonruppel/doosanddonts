# Doos and Don'ts - AI Hairstyle Editor

Transform your look with realistic AI-powered hairstyle changes that match your natural lighting and face shape.

![Doos and Don'ts](https://doosanddonts.com/assets/images/doosanddonts-social.jpg)

## 🌟 Features

- **Realistic Hairstyle Transformations**: AI-powered changes that match natural lighting and shadows
- **Dual Input Methods**: 
  - Text prompts for describing desired hairstyles
  - Reference image uploads for copying specific looks
- **Professional Quality**: Photorealistic results that blend seamlessly with your appearance
- **Responsive Design**: Works perfectly on desktop and mobile devices
- **Secure & Fast**: HTTPS-enabled with optimized performance

## 🚀 Live Demo

Visit the live application:
- **Primary URL**: [https://doosanddonts.com](https://doosanddonts.com)
- **Alternative**: [https://doosanddonts.oneover.com](https://doosanddonts.oneover.com)

## 🛠️ Technology Stack

- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Backend**: PHP 8.0+
- **AI Integration**: Google Gemini 2.5 Flash Image Preview
- **Server**: Apache 2.4+ with SSL/TLS
- **Deployment**: Automated deployment script

## 📋 Requirements

### Server Requirements
- **PHP 8.0+** with extensions:
  - cURL (for Gemini API)
  - GD (for image processing)
  - JSON support
  - OpenSSL
- **Web Server**: Apache 2.4+ or Nginx 1.18+
- **SSL Certificate** for HTTPS
- **File Upload**: 25MB+ limit
- **Memory**: 256MB+ PHP memory limit
- **Execution Time**: 120+ seconds

### API Requirements
- Google Gemini API key (get from [Google AI Studio](https://makersuite.google.com/app/apikey))

## 🔧 Installation

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/doosanddonts.git
cd doosanddonts
```

### 2. Configure API Keys
```bash
# Copy the example config file
cp api/config.example.php api/config.php

# Edit the config file and add your API keys
nano api/config.php
```

### 3. Local Development
```bash
# Start PHP development server
php -S localhost:8000

# Visit http://localhost:8000 in your browser
```

### 4. Production Deployment

#### Quick Deploy (Automated)
```bash
# Make deploy script executable
chmod +x deploy.sh

# Run deployment
./deploy.sh
```

#### Manual Deployment
See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed instructions.

## 📁 Project Structure

```
doosanddonts/
├── api/
│   ├── config.example.php    # API configuration template
│   ├── config.php            # API configuration (not in repo)
│   └── process.php           # Main API endpoint
├── assets/
│   ├── css/
│   │   └── styles.css        # Main stylesheet
│   ├── images/
│   │   ├── logo.png          # Application logo
│   │   ├── examples.jpg      # Example transformations
│   │   └── doosanddonts-social.jpg
│   └── js/
│       └── app.js           # Main application logic
├── server-configs/
│   ├── apache-vhost.conf    # Apache virtual host config
│   ├── nginx-site.conf      # Nginx site config
│   └── ssl-setup.md         # SSL setup instructions
├── deploy.sh               # Automated deployment script
├── DEPLOYMENT.md          # Deployment documentation
├── index.html            # Main application file
└── README.md            # This file
```

## 🎨 Usage

1. **Upload a Photo**: Click "Browse" or drag & drop an image
2. **Choose Method**:
   - **Text Prompt**: Describe the hairstyle you want
   - **Reference Image**: Upload a photo of the desired hairstyle
3. **Transform**: Click "Transform Hair!" and wait for AI processing
4. **Download**: Save your transformed image

### Example Prompts
- "long blonde curls"
- "short pixie cut with bangs"
- "man bun with undercut"
- "braided updo for wedding"

## 🔐 Security Features

- **HTTPS Encryption**: All traffic secured with SSL/TLS
- **Input Validation**: Secure file upload handling
- **API Protection**: Config files protected from web access
- **Security Headers**: XSS protection, frame options, content type sniffing prevention
- **CORS Configuration**: Controlled cross-origin requests

## 📊 Performance

- **Image Processing**: ~5-10 seconds average
- **File Size Limit**: 25MB maximum
- **Supported Formats**: JPEG, PNG
- **Output Quality**: Maintains original dimensions and aspect ratio

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Check [DEPLOYMENT.md](DEPLOYMENT.md) for deployment issues
- Review server logs for troubleshooting
- Ensure API keys are properly configured

## 🔄 Updates

- **v1.0.0**: Initial release with text and reference image support
- **v1.1.0**: Added realistic lighting enhancement
- **v1.2.0**: Improved mobile responsiveness and button layouts

## 🙏 Acknowledgments

- Google Gemini AI for powerful image processing capabilities
- Let's Encrypt for free SSL certificates
- The open-source community for inspiration and tools

---

**Built with ❤️ for realistic AI hairstyle transformations**