declare module "react" {
  export type ReactNode = string | number | null | undefined | JSX.Element;
  export function useState<T>(initial: T): [T, (next: T) => void];
  export function useMemo<T>(factory: () => T, deps: unknown[]): T;
}
declare namespace JSX {
  interface Element {}
  interface IntrinsicAttributes {
    key?: string | number;
  }
  interface IntrinsicElements {
    [name: string]: any;
  }
}
