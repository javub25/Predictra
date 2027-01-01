export type CryptocurrencyModel =
  | 'bitcoin'
  | 'ethereum';

export type CryptoMarketModel = {
  type: 'crypto-market';
};

export type ForecastMonthModel =
  | 'January'
  | 'February'
  | 'March'
  | 'April'
  | 'May'
  | 'June'
  | 'July'
  | 'August'
  | 'September'
  | 'October'
  | 'November'
  | 'December';

export type ForecastDateModel = {
  day?: number;
  month?: ForecastMonthModel;
  year?: number;
};

export type PriceForecastModel = ForecastDateModel & {
  type: 'price-forecast';
  targetPrice?: number;
  cryptocurrency: CryptocurrencyModel;
};

export type BitcoinPriceModel = Omit<PriceForecastModel, 'cryptocurrency'> & {
  cryptocurrency: 'bitcoin';
};

export type EthereumPriceModel = Omit<PriceForecastModel, 'cryptocurrency'> & {
  cryptocurrency: 'ethereum';
};

export type CryptoPricePrediction =
  | BitcoinPriceModel
  | EthereumPriceModel;

export type CryptoProbability =
  | CryptoMarketModel
  | CryptoPricePrediction;
