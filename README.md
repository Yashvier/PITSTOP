# 🏎️ PITSTOP: Hot Wheels Price Tracker

Pitstop is a premium market intelligence dashboard designed for Hot Wheels collectors. It monitors prices across major Indian marketplaces (Amazon, Flipkart) and provides real-time alerts when your target assets hit their strike price.

![Pitstop Dashboard](public/dashboard-preview.png)

## ✨ Features

- **Premium Dashboard**: Glassmorphism UI with real-time stats and market sentiment.
- **Asset Repository**: Detailed collection management with custom SVG price history charts.
- **Market Intelligence**: A live chronological feed of price updates across all tracked items.
- **MacBook-style Notifications**: In-app toast alerts for immediate deal detection.
- **Automated Alerts**: Email notifications triggered by an automated scraping engine.
- **Responsive Design**: State-of-the-art aesthetics optimized for a premium experience.

## 🛠️ Technology Stack

- **Framework**: [Next.js](https://nextjs.org/) (App Router)
- **Database**: [Prisma](https://www.prisma.io/) with SQLite
- **Scraping**: [Axios](https://axios-http.com/) & [Cheerio](https://cheerio.js.org/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Mailing**: [Nodemailer](https://nodemailer.com/)

## 🚀 Getting Started

### 1. Prerequisites
- Node.js 18+ 
- npm or yarn

### 2. Installation
```bash
git clone https://github.com/your-username/pitstop.git
cd pitstop
npm install
```

### 3. Setup Environment
Copy `.env.example` to `.env` and configure your SMTP settings:
```bash
cp .env.example .env
```

### 4. Database Initialization
```bash
npx prisma db push
```

### 5. Run the Engine
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view your dashboard.

## 📈 Roadmap
- [x] Multi-marketplace support (Amazon, Flipkart)
- [x] Custom SVG Price Charts
- [x] Real-time activity feed
- [ ] Mobile Application (iOS/Android)
- [ ] Global Community Price Trends
- [ ] RLC Exclusive Drops Calendar

## 📄 License
MIT License - created by Yashvier.
