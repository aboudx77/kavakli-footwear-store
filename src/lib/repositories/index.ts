import { LocalCatalogRepository } from './local/catalog';
import { LocalOrderRepository } from './local/order';
import { SupabaseCatalogRepository } from './supabase/catalog';
import { SupabaseOrderRepository } from './supabase/order';
import type { ICatalogRepository, IOrderRepository } from './types';

export type DataProvider = 'local' | 'supabase';

export function getDataProvider(): DataProvider {
  return process.env.DATA_PROVIDER === 'supabase' ? 'supabase' : 'local';
}

export function getCatalogRepository(): ICatalogRepository {
  return getDataProvider() === 'supabase'
    ? new SupabaseCatalogRepository()
    : new LocalCatalogRepository();
}

export function getOrderRepository(): IOrderRepository {
  return getDataProvider() === 'supabase'
    ? new SupabaseOrderRepository()
    : new LocalOrderRepository();
}

export type {
  ICatalogRepository,
  IOrderRepository,
  UpsertProductPayload,
} from './types';
