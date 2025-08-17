const axios = require('axios');
const fs = require('fs');
const createCsvWriter = require('csv-writer').createObjectCsvWriter;

class CryptoDataCollector {
    constructor() {
        this.baseUrl = 'https://api.coingecko.com/api/v3';
        this.outputDir = './output';
        this.ensureOutputDir();
    }

    ensureOutputDir() {
        if (!fs.existsSync(this.outputDir)) {
            fs.mkdirSync(this.outputDir, { recursive: true });
        }
    }

    async fetchCryptoData(limit = 100) {
        try {
            console.log(`Fetching cryptocurrency data (limit: ${limit})...`);
            const response = await axios.get(`${this.baseUrl}/coins/markets`, {
                params: {
                    vs_currency: 'usd',
                    order: 'market_cap_desc',
                    per_page: limit,
                    page: 1,
                    sparkline: false,
                    price_change_percentage: '24h'
                }
            });
            
            console.log(`Successfully fetched ${response.data.length} cryptocurrencies`);
            return response.data;
        } catch (error) {
            console.error('Error fetching data:', error.message);
            throw error;
        }
    }

    filterData(data, filters = {}) {
        console.log('Applying filters...');
        let filteredData = [...data];

        if (filters.minMarketCap) {
            filteredData = filteredData.filter(coin => 
                coin.market_cap >= filters.minMarketCap
            );
        }

        if (filters.maxMarketCap) {
            filteredData = filteredData.filter(coin => 
                coin.market_cap <= filters.maxMarketCap
            );
        }

        if (filters.minPrice) {
            filteredData = filteredData.filter(coin => 
                coin.current_price >= filters.minPrice
            );
        }

        if (filters.maxPrice) {
            filteredData = filteredData.filter(coin => 
                coin.current_price <= filters.maxPrice
            );
        }

        if (filters.minVolume) {
            filteredData = filteredData.filter(coin => 
                coin.total_volume >= filters.minVolume
            );
        }

        if (filters.maxVolume) {
            filteredData = filteredData.filter(coin => 
                coin.total_volume <= filters.maxVolume
            );
        }

        console.log(`Filtered data: ${filteredData.length} coins match criteria`);
        return filteredData;
    }

    async exportToJSON(data, filename = 'crypto_data.json') {
        const filepath = `${this.outputDir}/${filename}`;
        try {
            const formattedData = data.map(coin => ({
                id: coin.id,
                name: coin.name,
                symbol: coin.symbol,
                current_price: coin.current_price,
                market_cap: coin.market_cap,
                market_cap_rank: coin.market_cap_rank,
                total_volume: coin.total_volume,
                price_change_percentage_24h: coin.price_change_percentage_24h,
                last_updated: coin.last_updated
            }));

            fs.writeFileSync(filepath, JSON.stringify(formattedData, null, 2));
            console.log(`Data exported to JSON: ${filepath}`);
            return filepath;
        } catch (error) {
            console.error('Error exporting to JSON:', error.message);
            throw error;
        }
    }

    async exportToCSV(data, filename = 'crypto_data.csv') {
        const filepath = `${this.outputDir}/${filename}`;
        try {
            const csvWriter = createCsvWriter({
                path: filepath,
                header: [
                    { id: 'id', title: 'ID' },
                    { id: 'name', title: 'Name' },
                    { id: 'symbol', title: 'Symbol' },
                    { id: 'current_price', title: 'Current Price (USD)' },
                    { id: 'market_cap', title: 'Market Cap' },
                    { id: 'market_cap_rank', title: 'Market Cap Rank' },
                    { id: 'total_volume', title: 'Total Volume' },
                    { id: 'price_change_percentage_24h', title: 'Price Change 24h (%)' },
                    { id: 'last_updated', title: 'Last Updated' }
                ]
            });

            const formattedData = data.map(coin => ({
                id: coin.id,
                name: coin.name,
                symbol: coin.symbol,
                current_price: coin.current_price,
                market_cap: coin.market_cap,
                market_cap_rank: coin.market_cap_rank,
                total_volume: coin.total_volume,
                price_change_percentage_24h: coin.price_change_percentage_24h,
                last_updated: coin.last_updated
            }));

            await csvWriter.writeRecords(formattedData);
            console.log(`Data exported to CSV: ${filepath}`);
            return filepath;
        } catch (error) {
            console.error('Error exporting to CSV:', error.message);
            throw error;
        }
    }

    async collect(options = {}) {
        try {
            const {
                limit = 50,
                filters = {},
                exportFormat = 'both',
                filename
            } = options;

            const data = await this.fetchCryptoData(limit);
            const filteredData = this.filterData(data, filters);

            if (filteredData.length === 0) {
                console.log('No data matches the specified filters');
                return;
            }

            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            
            if (exportFormat === 'json' || exportFormat === 'both') {
                const jsonFilename = filename ? `${filename}.json` : `crypto_data_${timestamp}.json`;
                await this.exportToJSON(filteredData, jsonFilename);
            }

            if (exportFormat === 'csv' || exportFormat === 'both') {
                const csvFilename = filename ? `${filename}.csv` : `crypto_data_${timestamp}.csv`;
                await this.exportToCSV(filteredData, csvFilename);
            }

            console.log(`\nCollection complete! Found ${filteredData.length} cryptocurrencies matching your criteria.`);
            return filteredData;
        } catch (error) {
            console.error('Collection failed:', error.message);
            throw error;
        }
    }
}

function parseCommandLineArgs() {
    const args = process.argv.slice(2);
    const options = {
        limit: 50,
        filters: {},
        exportFormat: 'both'
    };

    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        const nextArg = args[i + 1];

        switch (arg) {
            case '--limit':
                options.limit = parseInt(nextArg);
                i++;
                break;
            case '--min-market-cap':
                options.filters.minMarketCap = parseFloat(nextArg);
                i++;
                break;
            case '--max-market-cap':
                options.filters.maxMarketCap = parseFloat(nextArg);
                i++;
                break;
            case '--min-price':
                options.filters.minPrice = parseFloat(nextArg);
                i++;
                break;
            case '--max-price':
                options.filters.maxPrice = parseFloat(nextArg);
                i++;
                break;
            case '--min-volume':
                options.filters.minVolume = parseFloat(nextArg);
                i++;
                break;
            case '--max-volume':
                options.filters.maxVolume = parseFloat(nextArg);
                i++;
                break;
            case '--format':
                if (['json', 'csv', 'both'].includes(nextArg)) {
                    options.exportFormat = nextArg;
                }
                i++;
                break;
            case '--filename':
                options.filename = nextArg;
                i++;
                break;
            case '--help':
                console.log(`
Crypto Data Collector - CoinGecko API Integration

Usage: node index.js [options]

Options:
  --limit <number>           Number of cryptocurrencies to fetch (default: 50)
  --min-market-cap <number>  Minimum market cap filter
  --max-market-cap <number>  Maximum market cap filter
  --min-price <number>       Minimum price filter (USD)
  --max-price <number>       Maximum price filter (USD)
  --min-volume <number>      Minimum 24h volume filter
  --max-volume <number>      Maximum 24h volume filter
  --format <json|csv|both>   Export format (default: both)
  --filename <string>        Custom filename (without extension)
  --help                     Show this help message

Examples:
  node index.js --limit 100 --format json
  node index.js --min-market-cap 1000000000 --max-price 100
  node index.js --min-volume 10000000 --filename top_cryptos
                `);
                process.exit(0);
        }
    }

    return options;
}

async function main() {
    try {
        const options = parseCommandLineArgs();
        const collector = new CryptoDataCollector();
        
        console.log('🚀 Starting Crypto Data Collection...\n');
        console.log('Configuration:', JSON.stringify(options, null, 2));
        console.log('\n' + '='.repeat(50) + '\n');
        
        await collector.collect(options);
        
        console.log('\n' + '='.repeat(50));
        console.log('✅ Data collection completed successfully!');
    } catch (error) {
        console.error('❌ Application failed:', error.message);
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}

module.exports = CryptoDataCollector;