/**
 * Standalone daily report script for GitHub Actions
 * Scrapes Screener.in and sends a consolidated email report
 */
const axios = require('axios');
const { load } = require('cheerio');
const nodemailer = require('nodemailer');

const EMAIL_USER = process.env.EMAIL_USER;
const EMAIL_PASS = process.env.EMAIL_PASS;
const EMAIL_RECEIVER = process.env.EMAIL_RECEIVER;

async function scrapeScreener() {
    console.log('--- Fetching latest data from Screener.in ---');
    try {
        const url = 'https://www.screener.in/screens/3/highest-dividend-yield-shares/';
        const { data } = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.5'
            },
            timeout: 30000
        });

        const $ = load(data);
        const stocks = [];

        // Get column headers dynamically
        const headers = [];
        $('table.data-table thead th').each((i, el) => {
            headers.push($(el).text().trim());
        });
        console.log('Columns found:', headers.join(', '));

        $('table.data-table tbody tr').each((i, el) => {
            if (i < 20) {
                const cols = $(el).find('td');
                const stock = {
                    sno: $(cols[0]).text().trim(),
                    name: $(cols[1]).text().trim(),
                    cmp: $(cols[2]).text().trim(),
                    pe: $(cols[3]).text().trim(),
                    mCap: $(cols[4]).text().trim(),
                    divYield: $(cols[5]).text().trim(),
                    npQtr: $(cols[6]).text().trim(),
                    qtrProfitVar: $(cols[7]).text().trim(),
                    roce: $(cols[8]).text().trim(),
                    profitVar3Yrs: $(cols[9]).text().trim()
                };
                if (stock.name) stocks.push(stock);
            }
        });

        console.log(`Found ${stocks.length} stocks`);
        return stocks;
    } catch (error) {
        console.error('Error scraping Screener:', error.message);
        return [];
    }
}

function generateEmailHtml(stocks) {
    const today = new Date().toLocaleDateString('en-IN', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
        timeZone: 'Asia/Kolkata'
    });

    const stockRows = stocks.map((s, i) => {
        const pe = parseFloat(s.pe);
        const peColor = pe < 10 ? '#10b981' : pe < 15 ? '#f59e0b' : '#94a3b8';
        const valuationLabel = pe < 10 ? '🟢 Highly Undervalued' : pe < 15 ? '🟡 Undervalued' : '⚪ Fair';

        return `
        <tr style="border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 12px 10px; font-weight: 600;">${s.name}</td>
            <td style="padding: 12px 10px;">₹${s.cmp}</td>
            <td style="padding: 12px 10px; color: ${peColor}; font-weight: 600;">${s.pe}</td>
            <td style="padding: 12px 10px; color: #10b981; font-weight: 600;">${s.divYield}%</td>
            <td style="padding: 12px 10px;">${s.mCap} Cr</td>
            <td style="padding: 12px 10px;">${s.roce}%</td>
            <td style="padding: 12px 10px;">${s.profitVar3Yrs}%</td>
            <td style="padding: 12px 10px;">${valuationLabel}</td>
        </tr>`;
    }).join('');

    // Top picks summary (PE < 12 and Div Yield > 4%)
    const topPicks = stocks.filter(s => parseFloat(s.pe) < 12 && parseFloat(s.divYield) > 4);
    const topPicksSummary = topPicks.length > 0
        ? topPicks.map(s => `<li style="margin-bottom: 6px;"><b>${s.name}</b> — P/E: ${s.pe}, Div Yield: ${s.divYield}%, ROCE: ${s.roce}%</li>`).join('')
        : '<li>No strong picks today matching strict criteria.</li>';

    return `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 900px; margin: auto; background: #ffffff;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%); padding: 30px; border-radius: 12px 12px 0 0;">
            <h1 style="color: #ffffff; margin: 0; font-size: 24px;">📈 ValueInvest India</h1>
            <p style="color: #93c5fd; margin: 8px 0 0 0; font-size: 14px;">Consolidated Daily Report — ${today}</p>
        </div>

        <!-- Top Picks Section -->
        <div style="background: #f0fdf4; border-left: 4px solid #10b981; padding: 20px; margin: 20px;">
            <h3 style="color: #065f46; margin: 0 0 10px 0;">🎯 Top Value Picks Today</h3>
            <p style="color: #374151; font-size: 13px; margin: 0 0 10px 0;">Stocks with P/E &lt; 12 and Dividend Yield &gt; 4%:</p>
            <ul style="color: #374151; font-size: 14px; padding-left: 20px; margin: 0;">
                ${topPicksSummary}
            </ul>
        </div>

        <!-- Full Table -->
        <div style="padding: 0 20px;">
            <h3 style="color: #1e293b; margin: 20px 0 15px 0;">📊 Full Screener Data (Top 20)</h3>
            <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                <thead>
                    <tr style="background: #f1f5f9; text-align: left;">
                        <th style="padding: 12px 10px; color: #475569;">Company</th>
                        <th style="padding: 12px 10px; color: #475569;">CMP</th>
                        <th style="padding: 12px 10px; color: #475569;">P/E</th>
                        <th style="padding: 12px 10px; color: #475569;">Div Yield</th>
                        <th style="padding: 12px 10px; color: #475569;">Market Cap</th>
                        <th style="padding: 12px 10px; color: #475569;">ROCE</th>
                        <th style="padding: 12px 10px; color: #475569;">3Y Profit Var</th>
                        <th style="padding: 12px 10px; color: #475569;">Verdict</th>
                    </tr>
                </thead>
                <tbody>
                    ${stockRows}
                </tbody>
            </table>
        </div>

        <!-- Legend -->
        <div style="padding: 20px; margin-top: 10px;">
            <p style="font-size: 12px; color: #6b7280; margin: 0;">
                🟢 Highly Undervalued (P/E &lt; 10) &nbsp;&nbsp; 🟡 Undervalued (P/E 10-15) &nbsp;&nbsp; ⚪ Fair Value (P/E &gt; 15)
            </p>
        </div>

        <!-- Footer -->
        <div style="background: #f8fafc; padding: 20px; border-radius: 0 0 12px 12px; border-top: 1px solid #e2e8f0;">
            <p style="font-size: 11px; color: #94a3b8; margin: 0;">
                Data Source: <a href="https://www.screener.in/screens/3/highest-dividend-yield-shares/" style="color: #3b82f6;">Screener.in</a> |
                Generated automatically by GitHub Actions.<br>
                ⚠️ Disclaimer: This is for educational purposes only. Not financial advice. Always do your own research.
            </p>
        </div>
    </div>`;
}

async function sendEmail(stocks) {
    if (!EMAIL_USER || !EMAIL_PASS || !EMAIL_RECEIVER) {
        console.error('ERROR: Email credentials not configured. Set EMAIL_USER, EMAIL_PASS, EMAIL_RECEIVER.');
        process.exit(1);
    }

    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: EMAIL_USER, pass: EMAIL_PASS }
    });

    const topPicks = stocks.filter(s => parseFloat(s.pe) < 12 && parseFloat(s.divYield) > 4);
    const subject = topPicks.length > 0
        ? `📈 ${topPicks.length} Undervalued Picks Today | ValueInvest India Daily`
        : `📊 ValueInvest India — Daily Consolidated Report`;

    const mailOptions = {
        from: `"ValueInvest India" <${EMAIL_USER}>`,
        to: EMAIL_RECEIVER,
        subject: subject,
        html: generateEmailHtml(stocks)
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('✅ Email sent successfully!', info.messageId);
    } catch (error) {
        console.error('❌ Failed to send email:', error.message);
        process.exit(1);
    }
}

// Main Execution
(async () => {
    console.log('=== ValueInvest India Daily Report ===');
    console.log(`Date: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`);

    const stocks = await scrapeScreener();

    if (stocks.length === 0) {
        console.error('No stocks found. Screener might be down or structure changed.');
        process.exit(1);
    }

    console.log('\nTop 5 Picks:');
    stocks.slice(0, 5).forEach(s => {
        console.log(`  ${s.name} | ₹${s.cmp} | P/E: ${s.pe} | Div: ${s.divYield}%`);
    });

    await sendEmail(stocks);
    console.log('\n=== Report Complete ===');
})();
