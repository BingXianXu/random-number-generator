export type GeneratorType = 'range' | 'dice' | 'coin' | 'list';

export interface RangeConfig {
  min: number;
  max: number;
  count: number;
  allowDuplicates: boolean;
  sortOrder: 'none' | 'asc' | 'desc';
  isDecimal: boolean;
  decimalPlaces: number;
}

export type DiceType = 'd4' | 'd6' | 'd8' | 'd10' | 'd12' | 'd20' | 'd100';

export interface DiceConfig {
  type: DiceType;
  count: number;
}

export interface CoinConfig {
  count: number;
}

export interface ListConfig {
  items: string[];
  countToDraw: number;
  allowDuplicates: boolean;
}

export interface HistoryItem {
  id: string;
  timestamp: string;
  type: GeneratorType;
  summary: string;
  results: (number | string)[];
  metadata?: {
    min?: number;
    max?: number;
    diceType?: DiceType;
    listTitle?: string;
  };
}
