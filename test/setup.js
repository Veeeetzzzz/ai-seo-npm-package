import { Window } from 'happy-dom';

const window = new Window();

global.window = window;
global.document = window.document;
global.HTMLScriptElement = window.HTMLScriptElement;

Object.defineProperty(global, 'navigator', {
  value: window.navigator,
  writable: true
});

export function cleanupDOM() {
  document.querySelectorAll('script[data-ai-seo]').forEach(element => element.remove());
}
