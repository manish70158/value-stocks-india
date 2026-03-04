# ValueInvest India 📈

ValueInvest India is an institutional-grade web application designed to identify undervalued stocks in the Indian market. It combines automated fundamental research with a premium, interactive dashboard to help long-term investors find high-potential wealth creators.

## 🚀 Features

- **Automated Screener**: Periodically scrapes Screener.in for the highest dividend yield and undervalued stocks.
- **Fundamental Analysis**: Provides in-depth data on P/E, P/B, Dividend Yield, ROE, and 3Y Profit Variation.
- **Dynamic Dashboard**: Interactive UI with sector filtering and detailed analysis modals for each stock.
- **Daily Consolidated Email Reports**: Automated daily reports sent via email highlighting top picks and "New Gems" in the market.
- **Manual Trigger**: Quick manual trigger for reports directly from the dashboard.
- **TradingView Synergy**: Integrated Pine Script for technical entry/exit confirmation.

## 🛠️ Tech Stack

- **Frontend**: Vanilla HTML5, CSS3 (Modern Glassmorphism Design), JavaScript (ES6+).
- **Backend**: Node.js, Express.
- **Automation**: `node-cron` for scheduling, `cheerio` & `axios` for web scraping.
- **Communications**: `nodemailer` for automated reports.

## 📦 Setup Instructions

1. **Clone the repository**:
   ```bash
   git clone https://github.com/manish70158/value-stocks-india.git
   cd value-stocks-india
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Create a `.env` file in the root directory and add your credentials:
   ```env
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASS=your-google-app-password
   EMAIL_RECEIVER=receiver-email@gmail.com
   PORT=3000
   ```
   *Note: For Gmail, use an [App Password](https://myaccount.google.com/apppasswords).*

4. **Start the Server**:
   ```bash
   node server.js
   ```

5. **View the Dashboard**:
   Open `index.html` in your favorite browser.

## 📊 TradingView Integration (Pine Script)

To get technical Buy/Sell signals on your charts, use the following code in the Pine Editor:

```pinescript
//@version=5
indicator("ValueInvest India - Buy/Sell Signals", overlay=true)

// Calculations
emaFast = ta.ema(close, 9)
emaSlow = ta.ema(close, 21)
rsiValue = ta.rsi(close, 14)

// Logic
buySignal = ta.crossover(emaFast, emaSlow) and rsiValue < 70
sellSignal = ta.crossunder(emaFast, emaSlow) or (ta.crossover(rsiValue, 70))

// Visuals
plotshape(buySignal, style=shape.labelup, location=location.belowbar, color=color.green, text="BUY")
plotshape(sellSignal, style=shape.labeldown, location=location.abovebar, color=color.red, text="SELL")
```

## ⚠️ Disclaimer

Investment in securities market are subject to market risks. This software is for educational purposes only and does not constitute financial advice. Always consult with a certified financial advisor before investing.

---
Built with ❤️ for Indian Investors.
