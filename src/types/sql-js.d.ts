declare module "sql.js/dist/sql-wasm-browser.js" {
  export type SqlValue = string | number | Uint8Array | null;

  export interface SqlQueryResult {
    columns: string[];
    values: SqlValue[][];
  }

  export interface SqlJsDatabase {
    run(sql: string, params?: SqlValue[]): SqlJsDatabase;
    exec(sql: string, params?: SqlValue[]): SqlQueryResult[];
    export(): Uint8Array;
    close(): void;
  }

  export interface SqlJsStatic {
    Database: new (data?: ArrayLike<number> | null) => SqlJsDatabase;
  }

  export default function initSqlJs(config?: {
    locateFile?: (file: string, scriptDirectory: string) => string;
  }): Promise<SqlJsStatic>;
}
