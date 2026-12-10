import { getSovanaWasmEngine } from 'sovana-geo-time';
import 'sovana-geo-time/data';

export function vanmenhWasm<T>(op: string, payload: unknown): T {
  return JSON.parse(
    getSovanaWasmEngine().vanmenhDispatch(op, JSON.stringify(payload)),
  ) as T;
}
