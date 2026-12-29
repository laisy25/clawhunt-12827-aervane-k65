import type { GameData, Layers, Layout, Product } from './types';
import { validateAll } from './validate';

export class DataLoadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DataLoadError';
  }
}

async function fetchJson<T>(filename: string): Promise<T> {
  const url = new URL(`data/${filename}`, document.baseURI).toString();
  let response: Response;
  try {
    response = await fetch(url, { cache: 'no-store' });
  } catch (error) {
    throw new DataLoadError(`无法读取 data/${filename}：${(error as Error).message}`);
  }
  if (!response.ok) {
    throw new DataLoadError(`无法读取 data/${filename}：HTTP ${response.status}`);
  }
  try {
    return (await response.json()) as T;
  } catch (error) {
    throw new DataLoadError(`data/${filename} 不是合法 JSON：${(error as Error).message}`);
  }
}

export async function loadData(): Promise<GameData> {
  const [product, layout, layers] = await Promise.all([
    fetchJson<Product>('product.json'),
    fetchJson<Layout>('layout.json'),
    fetchJson<Layers>('layers.json'),
  ]);
  const data: GameData = { product, layout, layers };
  try {
    validateAll(data);
  } catch (error) {
    throw new DataLoadError(`输入数据校验失败：${(error as Error).message}`);
  }
  return data;
}
