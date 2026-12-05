/**
 * Minimale Typdeklarationen für die genutzten WebExtension-APIs
 * (bewusst ohne @types-Abhängigkeit).
 */
declare namespace browser {
  namespace runtime {
    interface MessageSender {
      tab?: tabs.Tab;
      frameId?: number;
      url?: string;
    }
    function sendMessage<T = unknown>(message: unknown): Promise<T>;
    function getURL(path: string): string;
    const onMessage: {
      addListener(
        cb: (message: any, sender: MessageSender) => Promise<unknown> | undefined | void,
      ): void;
    };
  }

  namespace storage {
    type Changes = Record<string, { oldValue?: unknown; newValue?: unknown }>;
    interface Area {
      get(keys?: string | string[] | null): Promise<Record<string, unknown>>;
      set(items: Record<string, unknown>): Promise<void>;
      remove(keys: string | string[]): Promise<void>;
    }
    const local: Area;
    const session: Area | undefined;
    const onChanged: {
      addListener(cb: (changes: Changes, areaName: string) => void): void;
    };
  }

  namespace tabs {
    interface Tab {
      id?: number;
      url?: string;
      active?: boolean;
    }
    function query(q: { active?: boolean; currentWindow?: boolean }): Promise<Tab[]>;
    function update(tabId: number, props: { url?: string }): Promise<Tab>;
    function sendMessage<T = unknown>(tabId: number, message: unknown): Promise<T>;
    const onRemoved: { addListener(cb: (tabId: number) => void): void };
  }

  namespace scripting {
    interface CSSInjection {
      target: { tabId: number; frameIds?: number[] };
      css?: string;
      files?: string[];
      origin?: 'AUTHOR' | 'USER';
    }
    function insertCSS(injection: CSSInjection): Promise<void>;
    function removeCSS(injection: CSSInjection): Promise<void>;
  }
}

/** Navigation API (Safari ≥ 26.2). Optional, daher nur grob typisiert. */
interface Window {
  navigation?: EventTarget & {
    currentEntry?: { url: string | null } | null;
  };
}
