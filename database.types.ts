export interface Profile {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string;
  is_premium: boolean;
  plan_type: string;
  plan_expires_at: string | null;
  is_admin: boolean;
  created_at: string;
  updated_at: string;
}

export interface Asset {
  id: string;
  user_id: string;
  name: string;
  type: 'cash' | 'bank' | 'stocks' | 'crypto' | 'gold' | 'real_estate';
  value: number;
  quantity: number;
  purchase_price: number;
  symbol: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface Expense {
  id: string;
  user_id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
  notes: string;
  created_at: string;
}

export interface IncomeEntry {
  id: string;
  user_id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
  notes: string;
  created_at: string;
}

export interface Goal {
  id: string;
  user_id: string;
  title: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null;
  category: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  plan_type: string;
  amount: number;
  currency: string;
  status: string;
  payment_gateway: string;
  payment_id: string;
  invoice_number: string;
  created_at: string;
}

export interface AiAdvice {
  id: string;
  user_id: string;
  question: string;
  response: string;
  created_at: string;
}

type Row<T> = T;
type Insert<T> = Partial<T>;
type Update<T> = Partial<T>;

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Row<Profile>;
        Insert: Insert<Profile>;
        Update: Update<Profile>;
      };
      assets: {
        Row: Row<Asset>;
        Insert: Insert<Asset>;
        Update: Update<Asset>;
      };
      expenses: {
        Row: Row<Expense>;
        Insert: Insert<Expense>;
        Update: Update<Expense>;
      };
      income_entries: {
        Row: Row<IncomeEntry>;
        Insert: Insert<IncomeEntry>;
        Update: Update<IncomeEntry>;
      };
      goals: {
        Row: Row<Goal>;
        Insert: Insert<Goal>;
        Update: Update<Goal>;
      };
      transactions: {
        Row: Row<Transaction>;
        Insert: Insert<Transaction>;
        Update: Update<Transaction>;
      };
      ai_advice: {
        Row: Row<AiAdvice>;
        Insert: Insert<AiAdvice>;
        Update: Update<AiAdvice>;
      };
    };
  };
};
