const express = require('express');
const axios = require('axios');
const { load } = require('cheerio');
const cron = require('node-cron');
const nodemailer = require('nodemailer');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
const PORT = process.env.PORT || 3000;

// Storage for known stocks to track "new" ones
let cachedStocks = [];

// Transporter for daily emails
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

/**
 * Scrapes Screener.in for the highest dividend yield (undervalued) stocks
 */
async function scrapeScreener() {
    console.log('--- Fetching latest data from Screener.in ---');
    try {
        const url = 'https://www.screener.in/screens/3/highest-dividend-yield-shares/';
        const { data } = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
        });

        const $ = load(data);
        const stocks = [];

        $('.data-table tbody tr').each((i, el) => {
            if (i < 15) { // Get top 15
                const cols = $(el).find('td');
                stocks.push({
                    name: $(cols[1]).text().trim(),
                    price: $(cols[2]).text().trim(),
                    pe: $(cols[3]).text().trim(),
                    divYield: $(cols[5]).text().trim(),
                    mCap: $(cols[4]).text().trim(),
                    epsGrowth: $(cols[9]).text().trim(), // Profit Var 3Yrs %
                    roe: $(cols[8]).text().trim()
                });
            }
        });

        return stocks;
    } catch (error) {
        console.error('Error scraping Screener:', error.message);
        return [];
    }
}

/**
 * Sends a daily email with the latest stock picks
 */
async function sendDailyEmail(stocks) {
    if (stocks.length === 0) return;

    // Check for NEW stocks that weren't in the cache yesterday
    const newStocks = stocks.filter(s => !cachedStocks.some(c => c.name === s.name));

    const stockListHtml = stocks.map(s => `
        <tr style="border-bottom: 1px solid #eee;">
            <td style="padding: 10px;"><b>${s.name}</b></td>
            <td style="padding: 10px;">₹${s.price}</td>
            <td style="padding: 10px;">${s.pe}</td>
            <td style="padding: 10px; color: #10b981;">${s.divYield}</td>
            <td style="padding: 10px;">${s.roe}%</td>
            <td style="padding: 10px;">${s.epsGrowth}%</td>
        </tr>
    `).join('');

    const newLabel = newStocks.length > 0 ? `🔥 ${newStocks.length} New Value Picks Identified!` : 'Daily Market Snapshot';

    const mailOptions = {
        from: `"ValueInvest India" <${process.env.EMAIL_USER}>`,
        to: process.env.EMAIL_RECEIVER,
        subject: `Consolidated Value Stock Report: ${newLabel}`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 800px; margin: auto; border: 1px solid #ddd; padding: 20px;">
                <h2 style="color: #3b82f6;">ValueInvest India Consolidated Report</h2>
                <p>Detailed fundamental analysis for top undervalued Indian stocks identified on Screener.in.</p>
                <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                        <tr style="background: #f8fafc; text-align: left;">
                            <th style="padding: 10px;">Company</th>
                            <th style="padding: 10px;">Price</th>
                            <th style="padding: 10px;">P/E</th>
                            <th style="padding: 10px;">Div Yield</th>
                            <th style="padding: 10px;">ROE</th>
                            <th style="padding: 10px;">3Y Profit Var</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${stockListHtml}
                    </tbody>
                </table>
                <p style="margin-top: 20px; font-size: 12px; color: #777;">
                    This is an automated report. View full analysis at: <a href="http://localhost:3000">Dashboard</a>
                </p>
            </div>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log('Daily email sent successfully!');
    } catch (error) {
        console.log('Error sending email:', error.message);
        console.log('Note: To send emails, you must provide valid SMTP credentials in .env');
    }

    // Update cache
    cachedStocks = stocks;
}

// Routes
app.get('/api/stocks', async (req, res) => {
    const stocks = await scrapeScreener();
    res.json(stocks);
});

app.get('/api/send-consolidated-report', async (req, res) => {
    const stocks = await scrapeScreener();
    if (stocks.length > 0) {
        await sendDailyEmail(stocks);
        res.json({ success: true, message: 'Consolidated report sent to ' + process.env.EMAIL_RECEIVER });
    } else {
        res.status(500).json({ success: false, message: 'Failed to scrape data' });
    }
});

// Daily Cron Job: Runs at 09:00 AM every day
cron.schedule('0 9 * * *', async () => {
    console.log('Running daily task...');
    const stocks = await scrapeScreener();
    await sendDailyEmail(stocks);
});

// Initial load and first check
app.listen(PORT, async () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log('Checking for initial data load...');
    const initialStocks = await scrapeScreener();
    cachedStocks = initialStocks;
});
