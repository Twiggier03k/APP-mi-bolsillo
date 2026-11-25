import { TabPath } from '@/components/pager-context';

let selectTab: ((path: TabPath) => void) | undefined;

export function registerTabNavigation(handler: (path: TabPath) => void) {
  selectTab = handler;
  return () => {
    if (selectTab === handler) selectTab = undefined;
  };
}

export function requestTabNavigation(path: TabPath) {
  if (!selectTab) return false;
  selectTab(path);
  return true;
}
