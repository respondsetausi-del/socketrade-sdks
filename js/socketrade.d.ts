/** Type definitions for the Socketrade JavaScript client. */

export interface SocketradeOptions {
  /** Defaults to https://api.socketrade.com */
  base?: string;
  /** Milliseconds; defaults to 30000 */
  timeout?: number;
}

export interface Usage {
  client_id: string;
  seats: number;
  seatsUsed: number;
  monitorSeats: number;
  monitorUsed: number;
  execSeats: number;
  execUsed: number;
}

export interface Account {
  id: string;
  name: string;
  status: string;
  accountNumber: string;
  accountServerHost: string;
  balance: number | null;
  equity: number | null;
  currency: string | null;
}

export interface AccountStatus {
  status: "starting" | "ready" | "down" | "wrong_account" | string;
  statusMessage?: string;
  account?: {
    login?: number;
    balance?: number;
    equity?: number;
    currency?: string;
    tradeAllowed?: boolean;
  };
}

export interface Position {
  ticket: number;
  symbol: string;
  type: "buy" | "sell";
  volume: number;
  price_open: number;
  price_current: number;
  profit: number;
  sl?: number;
  tp?: number;
  comment?: string;
  time?: number;
}

export interface Deal {
  ticket: number;
  order: number;
  position: number;
  symbol: string;
  /** 0 buy, 1 sell */
  type: number;
  /** 0 in, 1 out */
  entry: number;
  volume: number;
  price: number;
  profit: number;
  time: number;
  comment?: string;
}

export interface TradeResult {
  done: boolean;
  ticket: number;
  deal: number;
  retcode: number;
  retcode_comment: string;
  volume: number;
  price: number;
}

export interface OrderInput {
  symbol: string;
  volume: number;
  type: "buy" | "sell";
  sl?: number;
  tp?: number;
  deviation?: number;
  magic?: number;
  comment?: string;
}

export declare class SocketradeError extends Error {
  status: number;
  body: unknown;
  constructor(status: number, body: unknown);
}

export declare class Socketrade {
  constructor(apiKey: string, options?: SocketradeOptions);
  usage(): Promise<Usage>;
  addAccount(input: {
    number: string | number;
    password: string;
    server: string;
    name?: string;
  }): Promise<Account>;
  connect(accountId: string): Promise<unknown>;
  status(accountId: string): Promise<AccountStatus>;
  positions(accountId: string): Promise<{ positions: Position[] }>;
  history(
    accountId: string,
    params?: { limit?: number; from?: number; to?: number },
  ): Promise<{ deals: Deal[] }>;
  orderSend(accountId: string, order: OrderInput): Promise<TradeResult>;
  positionClose(accountId: string, ticket: number): Promise<TradeResult>;
}
